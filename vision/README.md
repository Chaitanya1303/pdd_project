# Vision model training

This trains a ResNet-18 multi-label image classifier using **your own labeled images**. It does not include datasets, trained weights, or a trained model. It does not download images or weights. Separate skin and hair models need separate datasets and training runs. Outputs are sigmoid scores for the exact binary labels you provide; these are not automatically calibrated probabilities or clinical diagnoses.

## Data and permissions

Provide images and labels you are authorized to use for the intended product, with a documented annotation protocol and consent where applicable. Do not commit images, manifests containing personal information, or model artifacts to a public repository. Verify the applicable dataset, original image, and weight licenses independently. Fitzpatrick17k is described by its [maintainers](https://github.com/mattgroh/fitzpatrick17k) as CC BY-NC-SA; [ISIC licenses vary per image](https://www.isic-archive.com/blank-1). Dataset condition names do not constitute annotations for oiliness, redness, congestion, hair density, or any other feature; train each output only where its own annotation exists.

Create a CSV with `image_path`, `patient_id`, `split`, and one column per label. `split` must be `train`, `val`, or `test`. Image paths are relative to `--images-dir` (absolute paths also work). All images of one patient must use the same split. Put 1 or 0 for an observed positive or negative label, and leave an unknown label blank. Each row needs at least one observed label. Each train label must contain both classes and each validation label must contain at least one observed value. Each image path must be unique. Use de-identified patient IDs; do not use the same patient in multiple splits. The trainer rejects identical image files across splits by hashing their bytes, but cannot detect re-encoded or altered duplicates, or inconsistent patient IDs. Identify these across source datasets before splitting.

Example **schema only**, not actual data:

```csv
image_path,patient_id,split,redness_visible,flaking_visible
train/a.jpg,p001,train,1,
train/b.jpg,p002,train,0,1
train/c.jpg,p003,train,,0
val/d.jpg,p004,val,1,1
test/e.jpg,p005,test,0,0
```

Define exactly what each column means in a JSON file. Include annotation method and thresholds in the definitions or accompanying dataset documentation. Provide 1–20 labels. Keys must match the CSV columns and the pattern `[a-z][a-z0-9_-]{0,47}`; their order determines the output order:

```json
{
  "redness_visible": "Visible redness per the dataset's documented annotation protocol",
  "flaking_visible": "Visible flaking per the dataset's documented annotation protocol"
}
```

Use features appropriate to the chosen `skin` or `hair` analysis; this example only illustrates CSV syntax. Split patients before fitting, preferably by source and time where feasible, and reserve test data for final evaluation. Document image source, consent, annotation provenance, patient-grouped split procedure, and per-group representation separately. Never infer labels from skin tone or unrelated disease diagnoses.

## Run

Install Python 3.10 or later, an appropriate PyTorch build for your machine, then `pip install -r requirements.txt`. The default model is randomly initialized. Optionally supply `--initial-weights PATH` for a local torchvision ResNet-18 state dictionary with its original classifier; verify its license and provenance first. No pretrained weights are downloaded.

```sh
python train.py --manifest /data/manifest.csv --images-dir /data/images \
  --label-definitions /data/labels.json --analysis-type skin --output /data/run-001 \
  --epochs 10 --batch-size 8
```

The output directory must not already exist. `model.pt` holds the selected weights, ordered labels and definitions, preprocessing parameters, the analysis type, and run metadata including manifest and initial-weight SHA-256 hashes. `metrics.json` includes validation history and final held-out test metrics. The best epoch is selected by validation loss only; test scores do not select the model. Accuracy, sensitivity, and specificity use a fixed 0.5 threshold; AUROC is null if a split lacks a positive or negative example for a label. Sensitivity or specificity is null when the corresponding class is absent. Missing annotations are excluded from the loss and metrics, not treated as negatives. Record the software environment and source dataset versions alongside the run for reproducibility; a seed alone does not guarantee identical GPU results.

Scores require independent validation, calibration, and evaluation across relevant skin tones, devices, and populations before product use. This pipeline provides no such validation by itself. Review performance per label and group with sufficient sample sizes. `torch.load` artifacts should only be accepted from trusted sources.
