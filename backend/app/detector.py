"""Wraps YOLOv8n inference via Ultralytics (.pt), ONNX Runtime (.onnx), or mock mode."""
import importlib.util
import os
from dataclasses import dataclass
from pathlib import Path
from typing import List

_RAW_MODE = os.getenv("DETECTOR_MODE", "yolo").lower()
_HAS_ULTRALYTICS = importlib.util.find_spec("ultralytics") is not None
MODE = "onnx" if (_RAW_MODE == "yolo" and not _HAS_ULTRALYTICS) else _RAW_MODE

CONF_THRESHOLD = float(os.getenv("CONF_THRESHOLD", "0.30"))
IOU_THRESHOLD = 0.45
INPUT_SIZE = 640
CLASS_NAMES = {0: "pothole"}

WEIGHTS_DIR = Path(__file__).resolve().parents[2] / "ml" / "weights"
MODEL_PATH = Path(os.getenv("MODEL_PATH", WEIGHTS_DIR / "best.pt"))
ONNX_MODEL_PATH = Path(
    os.getenv(
        "ONNX_MODEL_PATH",
        MODEL_PATH if MODEL_PATH.suffix.lower() == ".onnx" else WEIGHTS_DIR / "best.onnx",
    )
)

_model = None
_onnx_session = None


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
        from ultralytics import YOLO  # imported late so mock/onnx modes need no ultralytics

        _model = YOLO(str(MODEL_PATH))
    return _model


def _load_onnx_session():
    global _onnx_session
    if _onnx_session is None:
        if not ONNX_MODEL_PATH.exists():
            raise RuntimeError(
                f"ONNX model file not found: {ONNX_MODEL_PATH}. Export best.pt to best.onnx "
                "or set DETECTOR_MODE=mock in backend/.env."
            )
        import onnxruntime as ort

        _onnx_session = ort.InferenceSession(
            str(ONNX_MODEL_PATH), providers=["CPUExecutionProvider"]
        )
    return _onnx_session


def _preprocess_onnx(image_path: str):
    import numpy as np
    from PIL import Image, ImageOps

    with Image.open(image_path) as raw_img:
        img = ImageOps.exif_transpose(raw_img).convert("RGB")

    orig_w, orig_h = img.size
    scale = min(INPUT_SIZE / orig_w, INPUT_SIZE / orig_h)
    new_w = int(round(orig_w * scale))
    new_h = int(round(orig_h * scale))

    resized = img.resize((new_w, new_h), Image.Resampling.BILINEAR)
    left = int(round((INPUT_SIZE - new_w) / 2.0 - 0.1))
    top = int(round((INPUT_SIZE - new_h) / 2.0 - 0.1))

    canvas = Image.new("RGB", (INPUT_SIZE, INPUT_SIZE), (114, 114, 114))
    canvas.paste(resized, (left, top))

    arr = np.asarray(canvas, dtype=np.float32) / 255.0
    blob = np.transpose(arr, (2, 0, 1))[np.newaxis, ...]
    return blob, orig_w, orig_h, scale, left, top


def _nms_numpy(boxes, scores, iou_threshold: float) -> List[int]:
    import numpy as np

    if len(boxes) == 0:
        return []
    x1, y1, x2, y2 = boxes[:, 0], boxes[:, 1], boxes[:, 2], boxes[:, 3]
    areas = np.maximum(0.0, x2 - x1) * np.maximum(0.0, y2 - y1)
    order = scores.argsort()[::-1]

    keep: List[int] = []
    while order.size > 0:
        i = int(order[0])
        keep.append(i)
        if order.size == 1:
            break
        rest = order[1:]
        xx1 = np.maximum(x1[i], x1[rest])
        yy1 = np.maximum(y1[i], y1[rest])
        xx2 = np.minimum(x2[i], x2[rest])
        yy2 = np.minimum(y2[i], y2[rest])

        inter = np.maximum(0.0, xx2 - xx1) * np.maximum(0.0, yy2 - yy1)
        union = areas[i] + areas[rest] - inter
        iou = np.where(union > 0.0, inter / union, 0.0)
        order = rest[iou <= iou_threshold]
    return keep


def _postprocess_onnx(
    raw_output, orig_w: int, orig_h: int, scale: float, left: int, top: int
) -> List[Detection]:
    import numpy as np

    preds = np.squeeze(raw_output, axis=0)
    if preds.ndim == 2 and preds.shape[0] < preds.shape[1]:
        preds = preds.T  # (8400, 4 + num_classes)

    boxes_cxcywh = preds[:, :4]
    class_scores = preds[:, 4:]
    cls_ids = np.argmax(class_scores, axis=1)
    confs = class_scores[np.arange(len(preds)), cls_ids]

    mask = confs >= CONF_THRESHOLD
    if not np.any(mask):
        return []

    boxes_cxcywh = boxes_cxcywh[mask]
    confs = confs[mask]
    cls_ids = cls_ids[mask]

    cx, cy, w, h = (
        boxes_cxcywh[:, 0],
        boxes_cxcywh[:, 1],
        boxes_cxcywh[:, 2],
        boxes_cxcywh[:, 3],
    )
    boxes_xyxy = np.stack([cx - w / 2.0, cy - h / 2.0, cx + w / 2.0, cy + h / 2.0], axis=1)

    keep_indices: List[int] = []
    for cls_id in np.unique(cls_ids):
        cls_mask = np.where(cls_ids == cls_id)[0]
        kept = _nms_numpy(boxes_xyxy[cls_mask], confs[cls_mask], IOU_THRESHOLD)
        keep_indices.extend(int(cls_mask[k]) for k in kept)
    keep_indices.sort(key=lambda idx: float(confs[idx]), reverse=True)

    detections: List[Detection] = []
    img_area = float(orig_w * orig_h)
    for idx in keep_indices:
        bx1, by1, bx2, by2 = boxes_xyxy[idx]
        x1 = float(np.clip((bx1 - left) / scale, 0.0, orig_w))
        y1 = float(np.clip((by1 - top) / scale, 0.0, orig_h))
        x2 = float(np.clip((bx2 - left) / scale, 0.0, orig_w))
        y2 = float(np.clip((by2 - top) / scale, 0.0, orig_h))
        if x2 <= x1 or y2 <= y1 or img_area <= 0.0:
            continue
        area_ratio = ((x2 - x1) * (y2 - y1)) / img_area
        cls_id = int(cls_ids[idx])
        label = CLASS_NAMES.get(cls_id, f"class_{cls_id}")
        detections.append(Detection(label, float(confs[idx]), float(area_ratio), [x1, y1, x2, y2]))
    return detections


def _detect_onnx(image_path: str) -> List[Detection]:
    session = _load_onnx_session()
    blob, orig_w, orig_h, scale, left, top = _preprocess_onnx(image_path)
    input_name = session.get_inputs()[0].name
    raw_output = session.run(None, {input_name: blob})[0]
    return _postprocess_onnx(raw_output, orig_w, orig_h, scale, left, top)


def detect(image_path: str) -> List[Detection]:
    if MODE == "mock":
        return [Detection("pothole", 0.85, 0.12, [100.0, 100.0, 300.0, 250.0])]
    if MODE == "onnx":
        return _detect_onnx(image_path)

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
