"""Prepare a research-only, photo-grouped sample of the Kaggle Hair Diseases dataset."""

import argparse
import csv
import hashlib
import json
import re
from collections import Counter, defaultdict
from pathlib import Path
from zipfile import ZipFile


LABELS = {
    "alopecia_areata", "contact_dermatitis", "folliculitis", "head_lice",
    "lichen_planus", "male_pattern_baldness", "psoriasis",
    "seborrheic_dermatitis", "telogen_effluvium", "tinea_capitis",
}
SPLITS = {"train": "train", "validation": "val", "test": "test"}
GROUP = re.compile(r"^g[0-9]+$")


def sha256(path):
    digest = hashlib.sha256()
    with path.open("rb") as src:
        for chunk in iter(lambda: src.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()


def prepare(archive, audit, output):
    groups = defaultdict(list)
    with audit.open(encoding="utf-8-sig", newline="") as source:
        reader = csv.DictReader(source)
        required = {"relative_path", "canonical_label", "copy_group_v2", "split_v2"}
        if not reader.fieldnames or not required.issubset(reader.fieldnames):
            raise ValueError("Audit CSV missing required strict-v2 columns")
        for row in reader:
            group, split, label = row["copy_group_v2"], row["split_v2"], row["canonical_label"]
            if not GROUP.fullmatch(group) or label not in LABELS or split not in (*SPLITS, "excluded"):
                raise ValueError("Unexpected photo group, label, or split in audit CSV")
            groups[group].append(row)

    selected = []
    excluded = 0
    for group, rows in sorted(groups.items()):
        # Exclude the whole group when labels disagree or any row was excluded.
        if len({r["canonical_label"] for r in rows}) != 1 or any(r["split_v2"] == "excluded" for r in rows):
            excluded += 1
            continue
        if len({r["split_v2"] for r in rows}) != 1:
            raise ValueError(f"Photo group {group} crosses audit splits")
        # Lexical order makes selection independent of CSV row order.
        row = min(rows, key=lambda r: r["relative_path"])
        selected.append((group, row))
    if not selected:
        raise ValueError("No usable groups found")

    # Never extract archive-supplied paths: write only validated synthetic group names.
    with ZipFile(archive) as zf:
        if len(zf.namelist()) != len(set(zf.namelist())):
            raise ValueError("Archive contains duplicate member names")
        for _, row in selected:
            info = zf.getinfo(row["relative_path"])
            folder = Path(row["relative_path"]).parent.name.lower().replace(" ", "_")
            if folder != row["canonical_label"] or info.is_dir():
                raise ValueError("Archive member does not match audit class label")
        output.mkdir(parents=True, exist_ok=False)
        images = output / "images"
        images.mkdir()
        with (output / "training-manifest.csv").open("w", newline="", encoding="utf-8") as target:
            fields = ["image_path", "split", "level", "patient_id", "photo_group_id"]
            writer = csv.DictWriter(target, fieldnames=fields)
            writer.writeheader()
            for group, row in selected:
                # ZipFile.read checks CRC for each selected member.
                image = zf.read(row["relative_path"])
                (images / f"{group}.jpg").write_bytes(image)
                writer.writerow({"image_path": f"images/{group}.jpg", "split": SPLITS[row["split_v2"]],
                                 "level": row["canonical_label"], "patient_id": "", "photo_group_id": group})

    metadata = {
        "dataset": "Kaggle Hair Diseases v1", "dataset_url": "https://www.kaggle.com/datasets/sundarannamalai/hair-diseases",
        "dataset_license": "CC BY-NC-SA 4.0", "audit_url": "https://github.com/RiddhiGopalani/ScalpTrack/blob/main/data/manifests/kaggle_hair_diseases_splits_v2.csv",
        "audit_sha256": sha256(audit), "archive_sha256": sha256(archive),
        "sample_selection": "Lexically first archive path in each non-conflicting strict-v2 photo group",
        "groups_excluded": excluded, "split_counts": dict(Counter(SPLITS[r["split_v2"]] for _, r in selected)),
        "patient_independence_verified": False,
    }
    (output / "provenance.json").write_text(json.dumps(metadata, indent=2) + "\n", encoding="utf-8")
    print(f"Prepared {len(selected)} images; excluded {excluded} groups. See {output / 'provenance.json'}.")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--archive", type=Path, required=True, help="Kaggle Hair Diseases v1 ZIP")
    parser.add_argument("--audit", type=Path, required=True, help="ScalpTrack strict-v2 split CSV")
    parser.add_argument("--output", type=Path, required=True, help="New output directory (must not exist)")
    args = parser.parse_args()
    prepare(args.archive, args.audit, args.output)


if __name__ == "__main__":
    main()
