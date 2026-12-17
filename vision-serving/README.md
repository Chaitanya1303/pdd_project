# Research vision service

This is an inference service for a separately trained checkpoint. **No model weights or training dataset are included.** A checkpoint is bound to exactly one task, `skin` or `hair`, using `metadata.analysis_type`; a request for the other task is rejected. Only the labels present in that checkpoint are returned. Sigmoid outputs are uncalibrated model scores; they are not diagnoses, established health measurements, or evidence of clinical performance. Do not expose them to product users without suitable data rights, independent validation, and an appropriate product review.

Multiclass models always score one of the training classes, even for unrelated images or an absent condition. They do not detect out-of-distribution inputs or establish that a subject has any of the classes. In particular, a model trained only on acne grades has no healthy-skin class, and a scalp condition model cannot measure dandruff or hair density unless explicitly trained and validated for those features.

## Run

The model must be a trusted, locally supplied ResNet-18 checkpoint compatible with the project's trainer, including the trained `state_dict`, `labels`, `image_size`, `mean`, `std`, and `metadata.analysis_type`. Multilabel checkpoints produce sigmoid scores; multiclass checkpoints declare `output_mode: multiclass` and produce softmax scores. Neither is necessarily calibrated. Checkpoint files use the PyTorch `weights_only` loader; do not accept files from untrusted users. Mount the model read-only and supply the environment variables below using your deployment's secrets manager. The process refuses to start without a model or a token of at least 32 characters.

```sh
docker build -t glowtics-vision ./vision-serving
docker run --rm -p 127.0.0.1:8080:8080 \
  -v /absolute/path/to/model.pt:/models/model.pt:ro \
  -e VISION_MODEL_PATH=/models/model.pt \
  -e VISION_API_TOKEN="$VISION_API_TOKEN" glowtics-vision
```

`GET /health` is an unauthenticated readiness check. `POST /predict` requires `Authorization: Bearer <VISION_API_TOKEN>` and `Content-Type: application/json`. Its body is `{"image":"data:image/jpeg;base64,...","analysisType":"skin"}`; PNG and WebP are also supported. The response contains `analysis_type`, `output_mode`, `model` (artifact-derived ID and architecture), and `scores` mapping the trained label IDs to values from 0 to 1. Image bytes are limited to 5 MiB and decoded image dimensions to 16 million pixels. The Edge Function's configured task and label allowlist must match the checkpoint; run separate instances for skin and hair.

Face and scalp images can be sensitive. Keep this endpoint private where feasible; otherwise require TLS and a strong unique token, restrict network access, and set suitable ingress and rate limits. Avoid logging request bodies, image data, or authorization headers at proxies and platform logging layers. Use a deployment policy covering consent, access, retention, and deletion; this service does not intentionally persist images. Keep model artifacts and credentials out of Git and rotate tokens when exposed.
