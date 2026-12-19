import os
import secrets
import uuid
from pathlib import Path
from typing import List, Optional

from dotenv import load_dotenv
from fastapi import Depends, FastAPI, File, Form, Header, HTTPException, Query, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from sqlalchemy.orm import Session, selectinload

load_dotenv(Path(__file__).resolve().parents[1] / ".env")

from . import detector, models, schemas  # noqa: E402
from .database import Base, engine, get_db  # noqa: E402
from .geo import haversine_m, priority_from_score, severity_score  # noqa: E402

CLUSTER_RADIUS_M = float(os.getenv("CLUSTER_RADIUS_M", "25"))
ADMIN_KEY = os.getenv("ADMIN_KEY", "change-this-admin-key")
ALLOWED_STATUS = ["Reported", "In Progress", "Resolved"]
IMAGE_TYPES = {"image/jpeg": ".jpg", "image/png": ".png", "image/webp": ".webp"}
MAX_UPLOAD_BYTES = 10 * 1024 * 1024

UPLOAD_DIR = Path(__file__).resolve().parents[2] / "uploads"
UPLOAD_DIR.mkdir(exist_ok=True)

Base.metadata.create_all(bind=engine)

app = FastAPI(title="CivicEye API", version="1.0")
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])
app.mount("/uploads", StaticFiles(directory=UPLOAD_DIR), name="uploads")


def require_admin(x_admin_key: Optional[str] = Header(default=None)):
    if not x_admin_key or not secrets.compare_digest(x_admin_key, ADMIN_KEY):
        raise HTTPException(status_code=401, detail="Invalid or missing admin key (header X-Admin-Key).")


@app.get("/health")
def health():
    return {"status": "ok", "detector_mode": detector.MODE, "cluster_radius_m": CLUSTER_RADIUS_M}


@app.post("/report", response_model=schemas.ReportResult)
def create_report(
    image: UploadFile = File(...),
    latitude: float = Form(..., ge=-90, le=90),
    longitude: float = Form(..., ge=-180, le=180),
    description: str = Form(""),
    db: Session = Depends(get_db),
):
    """Citizen uploads a photo with GPS. The AI checks it, then it is merged or created as an Issue."""
    if image.content_type not in IMAGE_TYPES:
        raise HTTPException(status_code=415, detail="Upload a JPEG, PNG or WebP image.")
    data = image.file.read()
    if len(data) > MAX_UPLOAD_BYTES:
        raise HTTPException(status_code=413, detail="Image is larger than 10 MB.")

    filename = f"{uuid.uuid4().hex}{IMAGE_TYPES[image.content_type]}"
    path = UPLOAD_DIR / filename
    path.write_bytes(data)

    # 1. AI validation + classification
    try:
        detections = detector.detect(str(path))
    except RuntimeError as exc:
        path.unlink(missing_ok=True)
        raise HTTPException(status_code=503, detail=str(exc))
    if not detections:
        path.unlink(missing_ok=True)
        raise HTTPException(
            status_code=422,
            detail="No road hazard detected in the photo. Please retake a clear photo of the hazard.",
        )
    best = max(detections, key=lambda d: d.confidence)

    # 2. Duplicate check: nearest open issue of the same type within CLUSTER_RADIUS_M
    open_issues = (
        db.query(models.Issue)
        .filter(models.Issue.hazard_type == best.label, models.Issue.status != "Resolved")
        .all()
    )
    nearest, nearest_d = None, float("inf")
    for issue in open_issues:
        d = haversine_m(latitude, longitude, issue.latitude, issue.longitude)
        if d < nearest_d:
            nearest, nearest_d = issue, d

    if nearest is not None and nearest_d <= CLUSTER_RADIUS_M:
        issue, is_duplicate = nearest, True
        n = issue.report_count
        issue.latitude = (issue.latitude * n + latitude) / (n + 1)
        issue.longitude = (issue.longitude * n + longitude) / (n + 1)
        issue.report_count = n + 1
        issue.max_confidence = max(issue.max_confidence, best.confidence)
        issue.max_area_ratio = max(issue.max_area_ratio, best.area_ratio)
    else:
        issue, is_duplicate = models.Issue(
            hazard_type=best.label,
            latitude=latitude,
            longitude=longitude,
            report_count=1,
            max_confidence=best.confidence,
            max_area_ratio=best.area_ratio,
        ), False
        db.add(issue)
        nearest_d = 0.0

    # 3. Severity and priority
    new_score = severity_score(
        issue.max_confidence,
        issue.max_area_ratio,
        issue.report_count,
        best.depth_contrast,
    )
    issue.severity_score = max(issue.severity_score or 0.0, new_score) if is_duplicate else new_score
    issue.priority = priority_from_score(issue.severity_score)
    db.flush()  # gives the new issue its id

    db.add(models.Report(
        issue_id=issue.id, image_file=filename, latitude=latitude, longitude=longitude,
        confidence=best.confidence, area_ratio=best.area_ratio, description=description,
    ))
    db.commit()
    db.refresh(issue)

    return schemas.ReportResult(
        issue_id=issue.id, is_duplicate=is_duplicate, distance_to_issue_m=round(nearest_d, 1),
        hazard_type=issue.hazard_type, confidence=round(best.confidence, 3),
        report_count=issue.report_count, severity_score=issue.severity_score,
        priority=issue.priority, status=issue.status,
        image_file=filename,
        message="Merged with an existing report nearby." if is_duplicate else "New issue created.",
    )


@app.get("/issues", response_model=List[schemas.IssueOut])
def list_issues(
    status: Optional[str] = Query(None),
    priority: Optional[str] = Query(None),
    limit: int = Query(200, ge=1, le=1000),
    db: Session = Depends(get_db),
):
    q = db.query(models.Issue).options(selectinload(models.Issue.reports))
    if status:
        q = q.filter(models.Issue.status == status)
    if priority:
        q = q.filter(models.Issue.priority == priority)
    return q.order_by(models.Issue.severity_score.desc()).limit(limit).all()


@app.get("/issues/{issue_id}", response_model=schemas.IssueDetail)
def get_issue(issue_id: int, db: Session = Depends(get_db)):
    issue = db.get(models.Issue, issue_id)
    if issue is None:
        raise HTTPException(status_code=404, detail="Issue not found.")
    return issue


@app.patch("/issues/{issue_id}/status", response_model=schemas.IssueOut, dependencies=[Depends(require_admin)])
def update_status(issue_id: int, body: schemas.StatusUpdate, db: Session = Depends(get_db)):
    if body.status not in ALLOWED_STATUS:
        raise HTTPException(status_code=400, detail=f"Status must be one of {ALLOWED_STATUS}.")
    issue = db.get(models.Issue, issue_id)
    if issue is None:
        raise HTTPException(status_code=404, detail="Issue not found.")
    issue.status = body.status
    db.commit()
    db.refresh(issue)
    return issue


@app.get("/stats")
def stats(db: Session = Depends(get_db)):
    issues = db.query(models.Issue).all()
    return {
        "total_issues": len(issues),
        "total_reports": sum(i.report_count for i in issues),
        "by_status": {s: sum(1 for i in issues if i.status == s) for s in ALLOWED_STATUS},
        "by_priority": {p: sum(1 for i in issues if i.priority == p) for p in ("High", "Medium", "Low")},
    }
