"""Research-only inference for a locally supplied, explicitly trained checkpoint."""
import base64
import binascii
from contextlib import asynccontextmanager
import hashlib
import hmac
import io
import json
import math
import os
import re
import warnings

from fastapi import FastAPI, HTTPException, Request
from fastapi.concurrency import run_in_threadpool
from PIL import Image, ImageOps, UnidentifiedImageError
import torch
from torchvision import transforms
from torchvision.models import resnet18

MAX_IMAGE_BYTES = 5 * 1024 * 1024
MAX_BODY_BYTES = 7 * 1024 * 1024
MAX_PIXELS = 16_000_000
LABEL = re.compile(r"^[a-z][a-z0-9_-]{0,47}$")
DATA_URL = re.compile(r"^data:(image/(?:jpeg|png|webp));base64,", re.ASCII)


def load_model(path):
    # weights_only avoids executing arbitrary pickle payloads embedded in checkpoints.
    checkpoint = torch.load(path, map_location="cpu", weights_only=True)
    labels = checkpoint.get("labels")
    metadata = checkpoint.get("metadata", {})
    output_mode = checkpoint.get("output_mode", "multilabel")
    if output_mode not in ("multilabel", "multiclass"):
        raise ValueError("Unsupported checkpoint output mode")
    if checkpoint.get("architecture") != "resnet18":
        raise ValueError("Only resnet18 checkpoints are supported")
    if not isinstance(labels, list) or not 1 <= len(labels) <= 20 or any(
        not isinstance(label, str) or not LABEL.fullmatch(label) for label in labels
    ) or len(set(labels)) != len(labels):
        raise ValueError("Checkpoint must contain 1–20 unique lowercase label IDs")
    if output_mode == "multiclass" and len(labels) < 2:
        raise ValueError("A multiclass checkpoint requires at least two labels")
    if not isinstance(metadata, dict) or metadata.get("analysis_type") not in ("skin", "hair"):
        raise ValueError("Checkpoint metadata.analysis_type must be skin or hair")
    size = checkpoint.get("image_size")
    mean, std = checkpoint.get("mean"), checkpoint.get("std")
    if not isinstance(size, int) or isinstance(size, bool) or not 32 <= size <= 1024:
        raise ValueError("Invalid image_size")
    if any(not isinstance(v, (list, tuple)) or len(v) != 3 or any(
        not isinstance(x, (int, float)) or not math.isfinite(x) for x in v
    ) for v in (mean, std)) or any(x <= 0 for x in std):
        raise ValueError("Invalid normalization")
    network = resnet18(weights=None)
    network.fc = torch.nn.Linear(network.fc.in_features, len(labels))
    network.load_state_dict(checkpoint["state_dict"], strict=True)
    network.eval()
    with open(path, "rb") as f:
        digest = hashlib.file_digest(f, "sha256").hexdigest()[:16]
    transform = transforms.Compose([
        transforms.Resize((size, size)), transforms.ToTensor(),
        transforms.Normalize(mean=mean, std=std),
    ])
    return {"network": network, "labels": labels, "analysis_type": metadata["analysis_type"], "output_mode": output_mode,
            "transform": transform, "id": "resnet18-" + digest}


@asynccontextmanager
async def lifespan(app):
    token = os.environ.get("VISION_API_TOKEN", "")
    path = os.environ.get("VISION_MODEL_PATH", "")
    if len(token) < 32 or not path:
        raise RuntimeError("VISION_API_TOKEN (at least 32 characters) and VISION_MODEL_PATH are required")
    app.state.token = token
    app.state.model = load_model(path)
    yield


app = FastAPI(title="GLOWTICS research vision service", lifespan=lifespan,
              docs_url=None, redoc_url=None, openapi_url=None)


@app.get("/health")
def health():
    return {"status": "ready"}


def predict_image(image_data, model):
    match = DATA_URL.match(image_data)
    if not match:
        raise HTTPException(400, "Expected a base64 JPEG, PNG, or WebP data URL")
    try:
        raw = base64.b64decode(image_data[match.end():], validate=True)
    except (binascii.Error, ValueError):
        raise HTTPException(400, "Invalid image encoding") from None
    if len(raw) > MAX_IMAGE_BYTES:
        raise HTTPException(413, "Image exceeds size limit")
    try:
        with warnings.catch_warnings():
            warnings.simplefilter("error", Image.DecompressionBombWarning)
            with Image.open(io.BytesIO(raw), formats=["JPEG", "PNG", "WEBP"]) as image:
                if image.format != {"image/jpeg": "JPEG", "image/png": "PNG", "image/webp": "WEBP"}[match.group(1)]:
                    raise HTTPException(400, "Image format does not match MIME type")
                if image.width * image.height > MAX_PIXELS:
                    raise HTTPException(413, "Image dimensions exceed limit")
                tensor = model["transform"](ImageOps.exif_transpose(image).convert("RGB")).unsqueeze(0)
    except (UnidentifiedImageError, OSError, ValueError, Image.DecompressionBombError,
            Image.DecompressionBombWarning):
        raise HTTPException(400, "Invalid image") from None
    with torch.inference_mode():
        logits = model["network"](tensor)
        probabilities = (torch.softmax(logits, dim=1) if model.get("output_mode") == "multiclass" else torch.sigmoid(logits))[0].tolist()
    if len(probabilities) != len(model["labels"]) or not all(math.isfinite(p) and 0 <= p <= 1 for p in probabilities):
        raise HTTPException(500, "Model returned invalid scores")
    return {"analysis_type": model["analysis_type"], "output_mode": model.get("output_mode", "multilabel"),
            "model": {"id": model["id"], "architecture": "resnet18"},
            "scores": dict(zip(model["labels"], probabilities))}


@app.post("/predict")
async def predict(request: Request):
    authorization = request.headers.get("authorization", "")
    expected = "Bearer " + request.app.state.token
    if not hmac.compare_digest(authorization.encode("utf-8"), expected.encode("utf-8")):
        raise HTTPException(401, "Unauthorized")
    content_type = request.headers.get("content-type", "").split(";", 1)[0].strip().lower()
    if content_type != "application/json":
        raise HTTPException(415, "Expected application/json")
    chunks = []
    total = 0
    async for chunk in request.stream():
        total += len(chunk)
        if total > MAX_BODY_BYTES:
            raise HTTPException(413, "Request exceeds size limit")
        chunks.append(chunk)
    try:
        body = json.loads(b"".join(chunks))
    except (json.JSONDecodeError, UnicodeDecodeError, RecursionError):
        raise HTTPException(400, "Invalid JSON") from None
    if not isinstance(body, dict) or not isinstance(body.get("image"), str) or body.get("analysisType") not in ("skin", "hair"):
        raise HTTPException(400, "Expected image and analysisType")
    if body["analysisType"] != request.app.state.model["analysis_type"]:
        raise HTTPException(422, "Model does not support this analysis type")
    return await run_in_threadpool(predict_image, body["image"], request.app.state.model)
