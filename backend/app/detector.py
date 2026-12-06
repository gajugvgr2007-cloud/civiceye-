"""Wraps the YOLOv8n model. Set DETECTOR_MODE=mock in .env to test the API before training finishes."""
import os
from dataclasses import dataclass
from pathlib import Path
from typing import List

MODE = os.getenv("DETECTOR_MODE", "yolo").lower()
CONF_THRESHOLD = float(os.getenv("CONF_THRESHOLD", "0.30"))
MODEL_PATH = Path(os.getenv("MODEL_PATH", Path(__file__).resolve().parents[2] / "ml" / "weights" / "best.pt"))

_model = None


@dataclass
class Detection:
    label: str
    confidence: float
    area_ratio: float  # box area / image area
    box: List[float]   # x1, y1, x2, y2 in pixels


def _load_model():
    global _model
    if _model is None:
        if not MODEL_PATH.exists():
            raise RuntimeError(
                f"Model file not found: {MODEL_PATH}. Train in Colab and copy best.pt there, "
                "or set DETECTOR_MODE=mock in backend/.env."
            )
        from ultralytics import YOLO  # imported late so mock mode needs no ultralytics

        _model = YOLO(str(MODEL_PATH))
    return _model


def detect(image_path: str) -> List[Detection]:
    if MODE == "mock":
        return [Detection("pothole", 0.85, 0.12, [100.0, 100.0, 300.0, 250.0])]

    model = _load_model()
    result = model.predict(image_path, conf=CONF_THRESHOLD, verbose=False)[0]
    height, width = result.orig_shape
    detections = []
    for b in result.boxes:
        x1, y1, x2, y2 = b.xyxy[0].tolist()
        area_ratio = ((x2 - x1) * (y2 - y1)) / (width * height)
        detections.append(
            Detection(result.names[int(b.cls[0])], float(b.conf[0]), float(area_ratio), [x1, y1, x2, y2])
        )
    return detections
