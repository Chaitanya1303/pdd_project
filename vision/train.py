"""Train an image-only multi-label model from explicitly annotated examples."""

import argparse
import csv
import hashlib
import json
import math
import random
import re
from datetime import datetime, timezone
from pathlib import Path

import numpy as np
import torch
from PIL import Image, ImageOps
from sklearn.metrics import roc_auc_score
from torch import nn
from torch.utils.data import DataLoader, Dataset
from torchvision import models, transforms

MEAN = [0.485, 0.456, 0.406]
STD = [0.229, 0.224, 0.225]
SPLITS = ("train", "val", "test")


def digest(path):
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(1024 * 1024), b""):
            h.update(chunk)
    return h.hexdigest()


def read_manifest(manifest, images_dir, labels):
    rows = []
    patients = {}
    images = {}
    image_hashes = {}
    with open(manifest, newline="", encoding="utf-8-sig") as f:
        reader = csv.DictReader(f)
        required = {"image_path", "patient_id", "split", *labels}
        if not reader.fieldnames or not required.issubset(reader.fieldnames):
            raise ValueError(f"Missing required manifest columns: {sorted(required - set(reader.fieldnames or []))}")
        if len(reader.fieldnames) != len(set(reader.fieldnames)):
            raise ValueError("Manifest contains duplicate column names")
        for line, row in enumerate(reader, 2):
            split = (row["split"] or "").strip().lower()
            patient = (row["patient_id"] or "").strip()
            image = (row["image_path"] or "").strip()
            if split not in SPLITS or not patient or not image:
                raise ValueError(f"Row {line}: split, patient_id and image_path are required")
            if patient in patients and patients[patient] != split:
                raise ValueError(f"Row {line}: patient {patient!r} occurs in multiple splits")
            patients[patient] = split
            path = (images_dir / image).resolve()
            if not path.is_file():
                raise ValueError(f"Row {line}: image does not exist: {path}")
            if path in images:
                raise ValueError(f"Row {line}: duplicate image path: {path}")
            images[path] = split
            image_hash = digest(path)
            if image_hash in image_hashes and image_hashes[image_hash] != split:
                raise ValueError(f"Row {line}: identical image bytes appear in multiple splits")
            image_hashes[image_hash] = split
            values = []
            for label in labels:
                value = (row[label] or "").strip()
                if value not in ("", "0", "1"):
                    raise ValueError(f"Row {line}: {label} must be 0, 1, or blank")
                values.append(float(value) if value else float("nan"))
            if not any(not np.isnan(value) for value in values):
                raise ValueError(f"Row {line}: at least one label must be present")
            rows.append((path, split, values))
    for split in SPLITS:
        if not any(row[1] == split for row in rows):
            raise ValueError(f"Split {split!r} has no images")
    for index, label in enumerate(labels):
        observed = {row[2][index] for row in rows if row[1] == "train" and not np.isnan(row[2][index])}
        if observed != {0.0, 1.0}:
            raise ValueError(f"Training label {label!r} requires both 0 and 1 examples")
        if not any(not np.isnan(row[2][index]) for row in rows if row[1] == "val"):
            raise ValueError(f"Validation label {label!r} has no observed values")
    return rows


class Images(Dataset):
    def __init__(self, rows, split, image_size, augment):
        self.rows = [r for r in rows if r[1] == split]
        steps = [transforms.Resize((image_size, image_size))]
        if augment:
            steps.append(transforms.RandomHorizontalFlip())
        self.transform = transforms.Compose(steps + [transforms.ToTensor(), transforms.Normalize(MEAN, STD)])

    def __len__(self):
        return len(self.rows)

    def __getitem__(self, idx):
        path, _, labels = self.rows[idx]
        with Image.open(path) as image:
            image = ImageOps.exif_transpose(image).convert("RGB")
            return self.transform(image), torch.tensor(labels, dtype=torch.float32)


def masked_loss(logits, targets):
    mask = ~torch.isnan(targets)
    loss = nn.functional.binary_cross_entropy_with_logits(logits, torch.nan_to_num(targets), reduction="none")
    return (loss * mask).sum(), mask.sum()


def evaluate(model, loader, device, labels):
    model.eval()
    losses, counts, predictions, targets = 0.0, 0, [], []
    with torch.no_grad():
        for image, target in loader:
            image, target = image.to(device), target.to(device)
            logits = model(image)
            loss, count = masked_loss(logits, target)
            losses += loss.item()
            counts += count.item()
            predictions.append(torch.sigmoid(logits).cpu().numpy())
            targets.append(target.cpu().numpy())
    predictions, targets = np.concatenate(predictions), np.concatenate(targets)
    metrics = {}
    for i, label in enumerate(labels):
        valid = ~np.isnan(targets[:, i])
        y, p = targets[valid, i], predictions[valid, i]
        classes = np.unique(y)
        predicted = p >= 0.5
        positive, negative = y == 1, y == 0
        metrics[label] = {
            "n": int(len(y)), "positive": int(y.sum()),
            "accuracy_at_0_5": float((predicted == y).mean()) if len(y) else None,
            "sensitivity_at_0_5": float(predicted[positive].mean()) if positive.any() else None,
            "specificity_at_0_5": float((~predicted[negative]).mean()) if negative.any() else None,
            "auroc": float(roc_auc_score(y, p)) if len(classes) == 2 else None,
        }
    return {"loss_per_observed_label": losses / counts, "labels": metrics}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--manifest", type=Path, required=True)
    parser.add_argument("--images-dir", type=Path, required=True)
    parser.add_argument("--label-definitions", type=Path, required=True, help="JSON object mapping each label column to its annotation definition")
    parser.add_argument("--analysis-type", choices=("skin", "hair"), required=True)
    parser.add_argument("--output", type=Path, required=True, help="Directory to create for model.pt and metrics.json")
    parser.add_argument("--epochs", type=int, default=10)
    parser.add_argument("--batch-size", type=int, default=8)
    parser.add_argument("--image-size", type=int, default=224)
    parser.add_argument("--learning-rate", type=float, default=0.0001)
    parser.add_argument("--seed", type=int, default=42)
    parser.add_argument("--initial-weights", type=Path, help="Optional local torchvision ResNet-18 state dict; must have permission to use")
    args = parser.parse_args()
    if args.epochs < 1 or args.batch_size < 1 or not 64 <= args.image_size <= 1024 or not math.isfinite(args.learning_rate) or args.learning_rate <= 0:
        parser.error("epochs, batch size and learning rate must be positive; image size must be 64–1024")
    definitions = json.loads(args.label_definitions.read_text(encoding="utf-8"))
    reserved = {"image_path", "patient_id", "split"}
    if not isinstance(definitions, dict) or not 1 <= len(definitions) <= 20 or any(not isinstance(k, str) or not re.fullmatch(r"[a-z][a-z0-9_-]{0,47}", k) or k in reserved or not isinstance(v, str) or not v.strip() for k, v in definitions.items()):
        raise ValueError("Provide 1-20 label definitions with IDs matching [a-z][a-z0-9_-]{0,47} and nonempty descriptions")
    labels = list(definitions)
    rows = read_manifest(args.manifest, args.images_dir, labels)
    random.seed(args.seed)
    np.random.seed(args.seed)
    torch.manual_seed(args.seed)
    if torch.cuda.is_available():
        torch.cuda.manual_seed_all(args.seed)
    device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
    loaders = {split: DataLoader(Images(rows, split, args.image_size, split == "train"), batch_size=args.batch_size, shuffle=split == "train", num_workers=0) for split in SPLITS}
    model = models.resnet18(weights=None)
    if args.initial_weights:
        state = torch.load(args.initial_weights, map_location="cpu", weights_only=True)
        model.load_state_dict(state, strict=True)
    model.fc = nn.Linear(model.fc.in_features, len(labels))
    model.to(device)
    optimizer = torch.optim.AdamW(model.parameters(), lr=args.learning_rate)
    args.output.mkdir(parents=True, exist_ok=False)
    best = float("inf")
    history = []
    metadata = {"analysis_type": args.analysis_type, "created_utc": datetime.now(timezone.utc).isoformat(), "manifest_sha256": digest(args.manifest), "label_definitions_sha256": digest(args.label_definitions), "initial_weights_sha256": digest(args.initial_weights) if args.initial_weights else None, "epochs_requested": args.epochs, "batch_size": args.batch_size, "learning_rate": args.learning_rate, "seed": args.seed, "split_counts": {s: sum(row[1] == s for row in rows) for s in SPLITS}, "torch_version": str(torch.__version__)}
    checkpoint = args.output / "model.pt"
    for epoch in range(1, args.epochs + 1):
        model.train()
        for image, target in loaders["train"]:
            image, target = image.to(device), target.to(device)
            optimizer.zero_grad(set_to_none=True)
            loss, count = masked_loss(model(image), target)
            (loss / count).backward()
            optimizer.step()
        val = evaluate(model, loaders["val"], device, labels)
        history.append({"epoch": epoch, "validation": val})
        print(f"epoch={epoch} validation_loss={val['loss_per_observed_label']:.5f}", flush=True)
        if val["loss_per_observed_label"] < best:
            best = val["loss_per_observed_label"]
            metadata["selected_epoch"] = epoch
            torch.save({"state_dict": model.state_dict(), "architecture": "resnet18", "labels": labels, "label_definitions": definitions, "image_size": args.image_size, "mean": MEAN, "std": STD, "metadata": metadata}, checkpoint)
    selected = torch.load(checkpoint, map_location=device, weights_only=True)
    model.load_state_dict(selected["state_dict"])
    results = {"selected_epoch": selected["metadata"]["selected_epoch"], "validation": evaluate(model, loaders["val"], device, labels), "test": evaluate(model, loaders["test"], device, labels), "history": history}
    (args.output / "metrics.json").write_text(json.dumps(results, indent=2, allow_nan=False), encoding="utf-8")
    print(f"Saved {checkpoint} and metrics.json")


if __name__ == "__main__":
    main()
