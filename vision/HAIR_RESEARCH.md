# Hair-condition research dataset preparation

This workflow prepares **experimental research data**, not a validated scalp analyzer. The source is [Hair Diseases v1 by Sundar Annamalai](https://www.kaggle.com/datasets/sundarannamalai/hair-diseases), which Kaggle lists under **CC BY-NC-SA 4.0**. The terms restrict commercial use and require attribution and share-alike; review the license and original image rights before any sharing or use. The source does not document all original image provenance, consent, or patient identities.

The dataset's ten folder labels are `alopecia_areata`, `contact_dermatitis`, `folliculitis`, `head_lice`, `lichen_planus`, `male_pattern_baldness`, `psoriasis`, `seborrheic_dermatitis`, `telogen_effluvium`, and `tinea_capitis`. These are source dataset labels, not confirmed diagnoses. There is **no healthy, dandruff, flaking, oiliness, or hair-density label**. A negative for one folder label represents other labeled conditions, not a healthy control. The dataset cannot support claims about those missing targets or clinical use.

The [ScalpTrack audit and strict-v2 split](https://github.com/RiddhiGopalani/ScalpTrack) identified substantial augmented-image leakage across the source split and contradictory labels for some photos. The adapter uses its [published strict-v2 manifest](https://raw.githubusercontent.com/RiddhiGopalani/ScalpTrack/main/data/manifests/kaggle_hair_diseases_splits_v2.csv), discards any whole photo group with conflicting labels or excluded rows, verifies that groups do not cross the audit splits, and selects the lexically first image path in each remaining group. Python verifies each selected ZIP member's CRC as it reads it.

**Photo groups are estimated duplicate images, not patients.** Different groups may contain the same person, so this is an image-disjoint research split, not a patient-disjoint evaluation. There are very few held-out photo groups for several classes; results have substantial uncertainty and should be evaluated further on independently collected, patient-disjoint photographs before product use.

## Prepare locally

Obtain the original Kaggle Hair Diseases v1 ZIP and the ScalpTrack strict-v2 CSV at the links above, preserving each source and its license. Then run from the repository root:

```sh
python vision/prepare_hair.py --archive /path/to/hair-diseases.zip \
  --audit /path/to/kaggle_hair_diseases_splits_v2.csv \
  --output /path/to/new-hair-research-data
```

The output directory must not exist. It contains `images/`, `training-manifest.csv`, and `provenance.json` with source URLs, SHA-256 hashes, selection method, and split counts. The manifest columns are `image_path,split,level,patient_id,photo_group_id`; `patient_id` is intentionally blank because patient identity is unknown. The `level` column holds a **categorical source class**, not an ordinal severity level.

## Reproduce the training run

Install the dependencies in `vision/requirements.txt` with a PyTorch build suitable for the machine. The run starts from the official [torchvision ResNet-18 weights](https://download.pytorch.org/models/resnet18-f37072fd.pth) (SHA-256 `f37072fd47e89c5e827621c5baffa7500819f7896bbacec160b1a16c560e07ec`); download them separately and verify their provenance and hash. From the repository root, substitute the prepared data directory, local weights file, and a new output directory:

```sh
python vision/train_severity.py \
  --manifest /path/to/new-hair-research-data/training-manifest.csv \
  --images-dir /path/to/new-hair-research-data \
  --output /path/to/new-hair-run \
  --analysis-type hair --image-disjoint-only \
  --initial-weights /path/to/resnet18-f37072fd.pth \
  --epochs 5 --batch-size 8 --image-size 128 \
  --classes alopecia_areata contact_dermatitis folliculitis head_lice lichen_planus male_pattern_baldness psoriasis seborrheic_dermatitis telogen_effluvium tinea_capitis \
  --output-labels alopecia_areata contact_dermatitis folliculitis head_lice lichen_planus male_pattern_baldness psoriasis seborrheic_dermatitis telogen_effluvium tinea_capitis
```

The trainer uses seed 42 and learning rate 0.0001 by default, selects the epoch with the lowest validation loss, and writes the selected `model.pt` plus `metrics.json`. The metrics include validation history, held-out test accuracy and macro-F1, class counts, and a confusion matrix. This split is photo-grouped based on the external audit, but the trainer's `--image-disjoint-only` option explicitly reflects the absence of patient IDs; the results do not establish patient-level generalization. Hardware and software versions can affect reproducibility.

In the initial run, the 918 selected images were split into 646 training, 146 validation, and 126 test photos. Epoch 3 was selected by validation loss. On that held-out test split, accuracy was 87.3% and macro-F1 was 0.790. Several classes had only 5–10 test photos, and one class accounted for 55 of the 126 test photos. These figures describe this small research split and do not establish clinical accuracy or patient-level generalization.

Store the archive, images, manifests, checkpoints, and private user images outside the Git repository. Do not enable a model in the app merely because training completes; assess the dataset's license, independent evaluation, intended population, privacy, and model behavior first.
