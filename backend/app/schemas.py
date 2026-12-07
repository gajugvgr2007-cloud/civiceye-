from datetime import datetime
from typing import List, Optional

from pydantic import BaseModel, ConfigDict


class ReportOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    image_file: str
    latitude: float
    longitude: float
    confidence: float
    area_ratio: float
    description: str
    created_at: datetime


class IssueOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    hazard_type: str
    latitude: float
    longitude: float
    report_count: int
    max_confidence: float
    max_area_ratio: float
    severity_score: float
    priority: str
    status: str
    latest_image: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class IssueDetail(IssueOut):
    reports: List[ReportOut] = []


class StatusUpdate(BaseModel):
    status: str


class ReportResult(BaseModel):
    issue_id: int
    is_duplicate: bool
    distance_to_issue_m: float
    hazard_type: str
    confidence: float
    report_count: int
    severity_score: float
    priority: str
    status: str
    image_file: str
    message: str
