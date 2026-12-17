"""Train a multiclass image classifier from a labeled, pre-split CSV manifest."""
import argparse
import csv
import hashlib
import json
import random
import re
from datetime import datetime, timezone
from pathlib import Path

import numpy as np
import torch
from PIL import Image, ImageOps
from sklearn.metrics import accuracy_score, confusion_matrix, f1_score
from torch import nn
from torch.utils.data import DataLoader, Dataset
from torchvision import models, transforms

MEAN = [0.485, 0.456, 0.406]
STD = [0.229, 0.224, 0.225]
SPLITS = ("train", "val", "test")


def sha256(path):
    digest = hashlib.sha256()
    with path.open("rb") as src:
        for chunk in iter(lambda: src.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()


def read_manifest(manifest, image_dir, classes, label_column, image_disjoint_only):
    rows, seen_paths, contents, patients = [], set(), {}, {}
    with manifest.open(newline="", encoding="utf-8-sig") as src:
        reader = csv.DictReader(src)
        fields = reader.fieldnames or []
        if len(fields) != len(set(fields)) or not {"image_path", "split", label_column}.issubset(fields):
            raise ValueError("Manifest requires unique image_path, split and label columns")
        for line, row in enumerate(reader, 2):
            path = (image_dir / (row["image_path"] or "").strip()).resolve()
            split = (row["split"] or "").strip().lower()
            label = (row[label_column] or "").strip()
            patient = (row.get("patient_id") or "").strip()
            if split not in SPLITS or label not in classes or not path.is_file():
                raise ValueError(f"Row {line}: invalid split, class, or image path")
            if not patient and not image_disjoint_only:
                raise ValueError(f"Row {line}: missing patient_id; use --image-disjoint-only only if subject IDs are unavailable")
            if patient:
                if patient in patients and patients[patient] != split:
                    raise ValueError(f"Row {line}: patient appears in multiple splits")
                patients[patient] = split
            if path in seen_paths:
                raise ValueError(f"Row {line}: repeated image path")
            seen_paths.add(path)
            image_hash = sha256(path)
            if image_hash in contents and contents[image_hash] != split:
                raise ValueError(f"Row {line}: identical image bytes across splits")
            contents[image_hash] = split
            rows.append((path, split, classes.index(label)))
    for split in SPLITS:
        if not any(row[1] == split for row in rows):
            raise ValueError(f"Split {split} is empty")
    if {row[2] for row in rows if row[1] == "train"} != set(range(len(classes))):
        raise ValueError("Training split must contain every class")
    return rows


class Images(Dataset):
    def __init__(self, rows, split, size):
        self.rows = [row for row in rows if row[1] == split]
        augment = [transforms.RandomHorizontalFlip()] if split == "train" else []
        self.transform = transforms.Compose([transforms.Resize((size, size)), *augment,
                                             transforms.ToTensor(), transforms.Normalize(MEAN, STD)])

    def __len__(self):
        return len(self.rows)

    def __getitem__(self, index):
        path, _, label = self.rows[index]
        with Image.open(path) as image:
            image = ImageOps.exif_transpose(image).convert("RGB")
            return self.transform(image), label


def evaluate(model, loader, device, classes):
    model.eval()
    loss_sum, labels, predictions = 0.0, [], []
    with torch.no_grad():
        for images, target in loader:
            images, target = images.to(device), target.to(device)
            logits = model(images)
            loss_sum += nn.functional.cross_entropy(logits, target, reduction="sum").item()
            labels.extend(target.cpu().tolist())
            predictions.extend(logits.argmax(dim=1).cpu().tolist())
    indices = list(range(len(classes)))
    return {"n": len(labels), "loss": loss_sum / len(labels),
            "accuracy": float(accuracy_score(labels, predictions)),
            "macro_f1": float(f1_score(labels, predictions, labels=indices, average="macro", zero_division=0)),
            "class_counts": {name: labels.count(i) for i, name in enumerate(classes)},
            "confusion_matrix": confusion_matrix(labels, predictions, labels=indices).tolist()}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--manifest", type=Path, required=True)
    parser.add_argument("--images-dir", type=Path, required=True)
    parser.add_argument("--output", type=Path, required=True)
    parser.add_argument("--label-column", default="level")
    parser.add_argument("--analysis-type", choices=("skin", "hair"), default="skin")
    parser.add_argument("--classes", nargs="+", default=["0", "1", "2", "3"], help="Class values in output order")
    parser.add_argument("--output-labels", nargs="+", help="Safe output identifiers in the same order as classes")
    parser.add_argument("--image-disjoint-only", action="store_true", help="Permit missing patient IDs; evaluation will not be patient-disjoint")
    initialization = parser.add_mutually_exclusive_group()
    initialization.add_argument("--initial-weights", type=Path, help="Local torchvision ResNet-18 state dict with original classifier")
    initialization.add_argument("--resume-checkpoint", type=Path, help="Compatible multiclass checkpoint to warm-start with a fresh optimizer")
    parser.add_argument("--epochs", type=int, default=10)
    parser.add_argument("--batch-size", type=int, default=8)
    parser.add_argument("--image-size", type=int, default=224)
    parser.add_argument("--learning-rate", type=float, default=0.0001)
    parser.add_argument("--seed", type=int, default=42)
    args = parser.parse_args()
    if not 2 <= len(args.classes) <= 20 or len(args.classes) != len(set(args.classes)):
        parser.error("classes must contain 2–20 unique values")
    output_labels = args.output_labels or [f"severity_{i}" for i in range(len(args.classes))]
    if (len(output_labels) != len(args.classes) or len(set(output_labels)) != len(output_labels)
            or any(not re.fullmatch(r"[a-z][a-z0-9_-]{0,47}", label) for label in output_labels)):
        parser.error("output labels must match class count and use unique lowercase IDs up to 48 characters")
    if args.epochs < 1 or args.batch_size < 1 or not 64 <= args.image_size <= 1024 or not np.isfinite(args.learning_rate) or args.learning_rate <= 0:
        parser.error("invalid training hyperparameters")
    rows = read_manifest(args.manifest, args.images_dir, args.classes, args.label_column, args.image_disjoint_only)
    if args.image_disjoint_only:
        print("WARNING: patient identities unavailable; splits are image-disjoint only and may contain the same person.", flush=True)
    random.seed(args.seed)
    np.random.seed(args.seed)
    torch.manual_seed(args.seed)
    if torch.cuda.is_available():
        torch.cuda.manual_seed_all(args.seed)
    device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
    loaders = {split: DataLoader(Images(rows, split, args.image_size), batch_size=args.batch_size,
                                 shuffle=split == "train", num_workers=0) for split in SPLITS}
    model = models.resnet18(weights=None)
    if args.initial_weights:
        model.load_state_dict(torch.load(args.initial_weights, map_location="cpu", weights_only=True), strict=True)
    model.fc = nn.Linear(model.fc.in_features, len(args.classes))
    previous = None
    if args.resume_checkpoint:
        previous = torch.load(args.resume_checkpoint, map_location="cpu", weights_only=True)
        if not isinstance(previous, dict) or not isinstance(previous.get("metadata"), dict):
            raise ValueError("Resume checkpoint lacks model metadata")
        old_metadata = previous["metadata"]
        if (previous.get("architecture") != "resnet18" or previous.get("output_mode") != "multiclass"
                or previous.get("labels") != output_labels or previous.get("image_size") != args.image_size
                or previous.get("mean") != MEAN or previous.get("std") != STD
                or old_metadata.get("analysis_type") != args.analysis_type
                or old_metadata.get("class_values") != args.classes
                or old_metadata.get("manifest_sha256") != sha256(args.manifest)):
            raise ValueError("Resume checkpoint model, task, labels, preprocessing, or manifest do not match")
        model.load_state_dict(previous["state_dict"], strict=True)
    model.to(device)
    optimizer = torch.optim.AdamW(model.parameters(), lr=args.learning_rate)
    args.output.mkdir(parents=True, exist_ok=False)
    checkpoint = args.output / "model.pt"
    metadata = {"analysis_type": args.analysis_type, "task": "multiclass_classification", "activation": "softmax", "class_values": args.classes,
                "split_unit": "image" if args.image_disjoint_only else "patient", "created_utc": datetime.now(timezone.utc).isoformat(),
                "manifest_sha256": sha256(args.manifest), "initial_weights_sha256": sha256(args.initial_weights) if args.initial_weights else None,
                "seed": args.seed, "torch_version": str(torch.__version__), "epochs_requested": args.epochs,
                "batch_size": args.batch_size, "learning_rate": args.learning_rate}
    if previous is not None:
        metadata.update({"warm_start_checkpoint_sha256": sha256(args.resume_checkpoint),
                         "warm_start_selected_epoch": previous["metadata"].get("selected_epoch"),
                         "optimizer_reset": True})
    best, history = float("inf"), []
    if previous is not None:
        val = evaluate(model, loaders["val"], device, args.classes)
        best = val["loss"]
        history.append({"epoch": 0, "validation": val})
        metadata["selected_epoch"] = 0
        torch.save({"state_dict": model.state_dict(), "architecture": "resnet18", "output_mode": "multiclass", "labels": output_labels,
                    "image_size": args.image_size, "mean": MEAN, "std": STD, "metadata": metadata}, checkpoint)
        print(f"epoch=0 validation_loss={val['loss']:.5f} macro_f1={val['macro_f1']:.3f}", flush=True)
    for epoch in range(1, args.epochs + 1):
        model.train()
        for images, target in loaders["train"]:
            images, target = images.to(device), target.to(device)
            optimizer.zero_grad(set_to_none=True)
            nn.functional.cross_entropy(model(images), target).backward()
            optimizer.step()
        val = evaluate(model, loaders["val"], device, args.classes)
        history.append({"epoch": epoch, "validation": val})
        print(f"epoch={epoch} validation_loss={val['loss']:.5f} macro_f1={val['macro_f1']:.3f}", flush=True)
        if val["loss"] < best:
            best = val["loss"]
            metadata["selected_epoch"] = epoch
            torch.save({"state_dict": model.state_dict(), "architecture": "resnet18", "output_mode": "multiclass", "labels": output_labels,
                        "image_size": args.image_size, "mean": MEAN, "std": STD, "metadata": metadata}, checkpoint)
    saved = torch.load(checkpoint, map_location=device, weights_only=True)
    model.load_state_dict(saved["state_dict"])
    result = {"selected_epoch": saved["metadata"]["selected_epoch"], "validation": evaluate(model, loaders["val"], device, args.classes),
              "test": evaluate(model, loaders["test"], device, args.classes), "history": history}
    (args.output / "metrics.json").write_text(json.dumps(result, indent=2, allow_nan=False), encoding="utf-8")
    print(f"Saved {checkpoint} and metrics.json", flush=True)


if __name__ == "__main__":
    main()
