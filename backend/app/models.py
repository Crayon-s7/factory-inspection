from __future__ import annotations

from datetime import datetime, timezone
from enum import Enum
from typing import Any

from sqlalchemy import JSON, Boolean, DateTime, ForeignKey, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


class RuleStatus(str, Enum):
    draft = "draft"
    active = "active"
    archived = "archived"


class Verdict(str, Enum):
    pass_ = "pass"
    fail = "fail"


class Severity(str, Enum):
    none = "none"
    low = "low"
    medium = "medium"
    high = "high"


class QualityRule(Base):
    __tablename__ = "quality_rules"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    name: Mapped[str] = mapped_column(String(120), nullable=False)
    code: Mapped[str] = mapped_column(String(60), unique=True, index=True, nullable=False)
    description: Mapped[str] = mapped_column(Text, default="", nullable=False)
    inspection_prompt: Mapped[str] = mapped_column(Text, default="", nullable=False)
    status: Mapped[RuleStatus] = mapped_column(String(20), default=RuleStatus.draft.value, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False
    )

    examples: Mapped[list["RuleExample"]] = relationship(
        back_populates="rule", cascade="all, delete-orphan", order_by="RuleExample.sort_order"
    )
    inspections: Mapped[list["InspectionRun"]] = relationship(back_populates="rule")


class RuleExample(Base):
    __tablename__ = "rule_examples"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    rule_id: Mapped[int] = mapped_column(ForeignKey("quality_rules.id", ondelete="CASCADE"), nullable=False)
    image_path: Mapped[str] = mapped_column(String(255), nullable=False)
    sort_order: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    enabled: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    expected_verdict: Mapped[Verdict] = mapped_column(String(10), nullable=False)
    expected_defect_type: Mapped[str | None] = mapped_column(String(120), nullable=True)
    expected_severity: Mapped[Severity] = mapped_column(String(20), default=Severity.none.value, nullable=False)
    expected_reason: Mapped[str] = mapped_column(Text, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False
    )

    rule: Mapped[QualityRule] = relationship(back_populates="examples")


class InspectionRun(Base):
    __tablename__ = "inspection_runs"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    rule_id: Mapped[int] = mapped_column(ForeignKey("quality_rules.id"), nullable=False, index=True)
    model_id: Mapped[str] = mapped_column(String(80), nullable=False)
    image_path: Mapped[str] = mapped_column(String(255), nullable=False)
    result_json: Mapped[dict[str, Any]] = mapped_column(JSON, nullable=False)
    raw_response_json: Mapped[dict[str, Any]] = mapped_column(JSON, nullable=False)
    provider_request_id: Mapped[str | None] = mapped_column(String(120), nullable=True)
    duration_ms: Mapped[int] = mapped_column(Integer, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)

    rule: Mapped[QualityRule] = relationship(back_populates="inspections")
