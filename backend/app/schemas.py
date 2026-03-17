from __future__ import annotations

from datetime import datetime
from typing import Any

from pydantic import BaseModel, ConfigDict, Field, field_validator

from app.models import RuleStatus, Severity, Verdict


class ModelOption(BaseModel):
    id: str
    label: str
    default: bool


class RuleBase(BaseModel):
    name: str = Field(min_length=1, max_length=120)
    code: str = Field(min_length=1, max_length=60)
    description: str = ""
    inspection_prompt: str = ""
    status: RuleStatus = RuleStatus.draft

    @field_validator("code")
    @classmethod
    def normalize_code(cls, value: str) -> str:
        return value.strip().upper().replace(" ", "_")

    @field_validator("name", "description", "inspection_prompt")
    @classmethod
    def trim_text(cls, value: str) -> str:
        return value.strip()


class RuleCreate(RuleBase):
    pass


class RuleUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=120)
    code: str | None = Field(default=None, min_length=1, max_length=60)
    description: str | None = None
    inspection_prompt: str | None = None
    status: RuleStatus | None = None

    @field_validator("code")
    @classmethod
    def normalize_code(cls, value: str | None) -> str | None:
        if value is None:
            return None
        return value.strip().upper().replace(" ", "_")

    @field_validator("name", "description", "inspection_prompt")
    @classmethod
    def trim_text(cls, value: str | None) -> str | None:
        if value is None:
            return None
        return value.strip()


class InspectionResult(BaseModel):
    verdict: Verdict
    confidence: float = Field(ge=0.0, le=1.0)
    defect_type: str | None = Field(default=None, max_length=120)
    severity: Severity
    reason: str = Field(min_length=1)
    evidence: list[str] = Field(default_factory=list)


class RuleExampleRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    rule_id: int
    image_path: str
    image_url: str
    sort_order: int
    enabled: bool
    expected_verdict: Verdict
    expected_defect_type: str | None
    expected_severity: Severity
    expected_reason: str
    created_at: datetime
    updated_at: datetime


class QualityRuleRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    code: str
    description: str
    inspection_prompt: str
    status: RuleStatus
    created_at: datetime
    updated_at: datetime
    examples: list[RuleExampleRead] = Field(default_factory=list)


class RuleSummary(BaseModel):
    id: int
    name: str
    code: str
    status: RuleStatus


class InspectionRunRead(BaseModel):
    run_id: int
    rule: RuleSummary
    model_id: str
    image_url: str
    result: InspectionResult
    raw_response: dict[str, Any]
    provider_request_id: str | None = None
    duration_ms: int
    created_at: datetime
