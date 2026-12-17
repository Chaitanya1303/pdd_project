# Optional vision model connection

The `analyze` function uses Gemini as before unless a separately hosted vision model is explicitly enabled. To configure the optional connection, set these Supabase Edge Function secrets:

- `VISION_MODEL_ENABLED=true`
- `VISION_MODEL_URL`: HTTPS URL of the model's `/predict` endpoint.
- `VISION_MODEL_TOKEN`: shared bearer token used by the endpoint.
- `VISION_MODEL_TASK`: `skin` or `hair`, matching the model artifact.
- `VISION_MODEL_LABELS`: comma-separated list of the artifact's labels. Labels must start with a lowercase ASCII letter and contain only lowercase ASCII letters, digits, underscores or hyphens, with 1–20 unique labels total and at most 48 characters per label.

When enabled, eligible requests send the user's photo and requested analysis type to the configured service, in addition to the existing Gemini processing. Configure an endpoint only when this additional image transfer is appropriate for your application's privacy notice and user consent. Blood reports never go to the vision service. The Edge Function does not log images or vision service errors.

To enable separate services for both tasks, set `VISION_SKIN_URL`, `VISION_SKIN_TOKEN`, `VISION_SKIN_LABELS` and `VISION_HAIR_URL`, `VISION_HAIR_TOKEN`, `VISION_HAIR_LABELS`, alongside `VISION_MODEL_ENABLED=true`. Each URL must be HTTPS and each label list must match that task's checkpoint. These per-task settings take precedence over the legacy `VISION_MODEL_*` single-task settings.

The endpoint receives `POST` JSON `{ "image": "data:image/...;base64,...", "analysisType": "skin" }` with the bearer token and returns `{ "analysis_type": "skin", "output_mode": "multilabel", "scores": { "label_a": 0.2, "label_b": 0.7 } }`. The task and complete label set must match the configured model. `multilabel` scores are independent; `multiclass` scores sum to one. Both are uncalibrated scores from 0 to 1, not diagnoses. The function constrains image and response size, disallows redirects, and times out after 8 seconds. Any configuration, transport, or validation failure falls back to the existing Gemini path without model scores.

Only enable a model after evaluating it for the intended photo type, population and labels. Predictions cannot establish features for which the model has no labels; a skin model does not establish hair or scalp findings.

Run the focused integration tests from the repository root with `node --experimental-strip-types --test supabase/functions/_shared/vision.test.ts` (a Node version supporting type stripping is required).
