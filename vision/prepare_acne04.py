"""Convert the research-only ACNE04 parquet mirror into a local training manifest.

Download all three parquet shards separately. This script never downloads or
commits the restricted images. Conflicting-grade duplicate images are removed;
same-grade duplicates crossing fold-0 train/test go to test only. The remaining
original train set is split by image, stratified by grade, for validation.
Patient identities are unavailable and patient-level independence is unknown.
"""
import argparse
import csv
import hashlib
import random
from collections import Counter, defaultdict
from pathlib import Path

import pyarrow.parquet as pq


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--parquet-dir", type=Path, required=True)
    parser.add_argument("--output-dir", type=Path, required=True)
    parser.add_argument("--seed", type=int, default=42)
    parser.add_argument("--validation-fraction", type=float, default=0.15)
    args = parser.parse_args()
    if not 0 < args.validation_fraction < 0.5:
        parser.error("validation fraction must be between 0 and 0.5")
    shards = sorted(args.parquet_dir.glob("*.parquet"))
    if len(shards) != 3:
        raise ValueError("Expected the three complete ACNE04 parquet shards")
    args.output_dir.mkdir(parents=True, exist_ok=False)
    images = args.output_dir / "images"
    images.mkdir()
    cases = {}
    skipped = 0
    original_count = 0
    for shard in shards:
        parquet = pq.ParquetFile(shard)
        for batch in parquet.iter_batches(batch_size=16, columns=["image", "file_name", "level", "severity", "split", "fold_0_split"]):
            for item in batch.to_pylist():
                original_count += 1
                blob = item["image"]["bytes"]
                level = item["level"]
                split = item["split"]
                grades = ("mild", "moderate", "severe", "very_severe")
                if not isinstance(blob, bytes) or level not in (0, 1, 2, 3) or item["severity"] != grades[level] or split not in ("train", "test") or split != item["fold_0_split"]:
                    raise ValueError("Invalid image, class, or official fold-0 split")
                key = hashlib.sha256(blob).hexdigest()
                if key in cases:
                    prior = cases[key]
                    prior["levels"].add(level)
                    prior["official_splits"].add(split)
                    skipped += 1
                    continue
                filename = key + ".img"
                (images / filename).write_bytes(blob)
                cases[key] = {"image_path": filename, "patient_id": "", "official_splits": {split}, "levels": {level}}
    if original_count != 1457:
        raise ValueError("Expected the complete 1457-image mirror")
    rng = random.Random(args.seed)
    groups = defaultdict(list)
    ambiguous = [r for r in cases.values() if len(r["levels"]) != 1]
    rows = [r for r in cases.values() if len(r["levels"]) == 1]
    for r in ambiguous:
        (images / r["image_path"]).unlink()
    for row in rows:
        row["level"] = next(iter(row["levels"]))
        row["split"] = "test" if "test" in row["official_splits"] else "train"
        if row["split"] == "train":
            groups[row["level"]].append(row)
    for level in range(4):
        group = sorted(groups[level], key=lambda x: x["image_path"])
        if len(group) < 3:
            raise ValueError("Each grade needs at least three original training images")
        rng.shuffle(group)
        for row in group[:max(1, round(len(group) * args.validation_fraction))]:
            row["split"] = "val"
    manifest = args.output_dir / "manifest.csv"
    with manifest.open("w", encoding="utf-8", newline="") as f:
        writer = csv.DictWriter(f, fieldnames=["image_path", "patient_id", "split", "level"])
        writer.writeheader()
        writer.writerows({k: r[k] for k in writer.fieldnames} for r in rows)
    print(f"Prepared {len(rows)} unique images; excluded {skipped} duplicate rows and {len(ambiguous)} conflicting-grade image groups.")
    print("Images by split and grade:", dict(sorted(Counter((r["split"], r["level"]) for r in rows).items())))
    print("Split is image-level only: patient overlap cannot be assessed.")
    print("Research use only; do not publish the restricted images.")


if __name__ == "__main__":
    main()
