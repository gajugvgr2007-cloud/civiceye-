from datetime import datetime, timezone
from typing import Optional

from sqlalchemy import Column, DateTime, Float, ForeignKey, Integer, String
from sqlalchemy.orm import relationship

from .database import Base


def utcnow():
    return datetime.now(timezone.utc)


class Issue(Base):
    """One real-world hazard. Many duplicate reports within 25 m belong to one Issue."""

    __tablename__ = "issues"

    id = Column(Integer, primary_key=True, index=True)
    hazard_type = Column(String, nullable=False, index=True)
    latitude = Column(Float, nullable=False)    # running average of all its reports
    longitude = Column(Float, nullable=False)
    report_count = Column(Integer, default=1, nullable=False)
    max_confidence = Column(Float, default=0.0, nullable=False)
    max_area_ratio = Column(Float, default=0.0, nullable=False)
    severity_score = Column(Float, default=0.0, nullable=False)
    priority = Column(String, default="Low", nullable=False, index=True)
    status = Column(String, default="Reported", nullable=False, index=True)
    created_at = Column(DateTime(timezone=True), default=utcnow)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow)

    reports = relationship("Report", back_populates="issue", cascade="all, delete-orphan")

    @property
    def latest_image(self) -> Optional[str]:
        if not self.reports:
            return None
        return max(self.reports, key=lambda r: r.id or 0).image_file


class Report(Base):
    """One photo uploaded by one citizen."""

    __tablename__ = "reports"

    id = Column(Integer, primary_key=True, index=True)
    issue_id = Column(Integer, ForeignKey("issues.id"), nullable=False, index=True)
    image_file = Column(String, nullable=False)
    latitude = Column(Float, nullable=False)
    longitude = Column(Float, nullable=False)
    confidence = Column(Float, nullable=False)
    area_ratio = Column(Float, nullable=False)
    description = Column(String, default="")
    created_at = Column(DateTime(timezone=True), default=utcnow)

    issue = relationship("Issue", back_populates="reports")
