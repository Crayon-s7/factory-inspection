from __future__ import annotations

from pathlib import Path

from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, Response, UploadFile, status
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, selectinload

from app.api.deps import get_app_settings
from app.core.config import Settings
from app.core.database import get_db
from app.core.errors import NotFoundError
from app.models import QualityRule, RuleExample, RuleStatus, Severity, Verdict
from app.schemas import QualityRuleRead, RuleCreate, RuleUpdate
from app.services.file_storage import delete_relative_file, save_upload_file
from app.services.serializers import serialize_rule


router = APIRouter(prefix="/rules", tags=["rules"])


def fetch_rule(db: Session, rule_id: int) -> QualityRule:
    statement = (
        select(QualityRule)
        .where(QualityRule.id == rule_id)
        .options(selectinload(QualityRule.examples))
    )
    rule = db.scalar(statement)
    if rule is None:
        raise NotFoundError("质检规则不存在")
    return rule


@router.get("", response_model=list[QualityRuleRead], operation_id="list_rules")
def list_rules(
    status_filter: RuleStatus | None = Query(default=None, alias="status"),
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_app_settings),
) -> list[QualityRuleRead]:
    statement = select(QualityRule).options(selectinload(QualityRule.examples)).order_by(QualityRule.updated_at.desc())
    if status_filter is not None:
        statement = statement.where(QualityRule.status == status_filter.value)
    rules = db.scalars(statement).all()
    return [serialize_rule(rule, settings) for rule in rules]


@router.post(
    "",
    response_model=QualityRuleRead,
    status_code=status.HTTP_201_CREATED,
    operation_id="create_rule",
)
def create_rule(
    payload: RuleCreate,
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_app_settings),
) -> QualityRuleRead:
    rule = QualityRule(**payload.model_dump(mode="python"))
    db.add(rule)
    try:
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(status_code=409, detail="规则编码已存在") from exc
    db.refresh(rule)
    return serialize_rule(rule, settings)


@router.patch("/{rule_id}", response_model=QualityRuleRead, operation_id="update_rule")
def update_rule(
    rule_id: int,
    payload: RuleUpdate,
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_app_settings),
) -> QualityRuleRead:
    rule = fetch_rule(db, rule_id)
    changes = payload.model_dump(exclude_unset=True, exclude_none=True)
    for key, value in changes.items():
        setattr(rule, key, value)
    try:
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(status_code=409, detail="规则编码已存在") from exc
    db.refresh(rule)
    return serialize_rule(rule, settings)


@router.post(
    "/{rule_id}/examples",
    response_model=QualityRuleRead,
    status_code=status.HTTP_201_CREATED,
    operation_id="create_rule_example",
)
async def create_rule_example(
    rule_id: int,
    image: UploadFile = File(...),
    sort_order: int = Form(0),
    enabled: bool = Form(True),
    expected_verdict: Verdict = Form(...),
    expected_defect_type: str | None = Form(default=None),
    expected_severity: Severity = Form(Severity.none),
    expected_reason: str = Form(...),
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_app_settings),
) -> QualityRuleRead:
    rule = fetch_rule(db, rule_id)
    if not expected_reason.strip():
        raise HTTPException(status_code=400, detail="示例结论原因不能为空")
    stored_file = await save_upload_file(settings, image, Path("rules") / str(rule.id))
    example = RuleExample(
        rule_id=rule.id,
        image_path=stored_file.relative_path,
        sort_order=sort_order,
        enabled=enabled,
        expected_verdict=expected_verdict,
        expected_defect_type=(expected_defect_type or None),
        expected_severity=expected_severity,
        expected_reason=expected_reason.strip(),
    )
    db.add(example)
    db.commit()
    db.refresh(rule)
    return serialize_rule(rule, settings)


@router.patch(
    "/{rule_id}/examples/{example_id}",
    response_model=QualityRuleRead,
    operation_id="update_rule_example",
)
async def update_rule_example(
    rule_id: int,
    example_id: int,
    image: UploadFile | None = File(default=None),
    sort_order: int | None = Form(default=None),
    enabled: bool | None = Form(default=None),
    expected_verdict: Verdict | None = Form(default=None),
    expected_defect_type: str | None = Form(default=None),
    expected_severity: Severity | None = Form(default=None),
    expected_reason: str | None = Form(default=None),
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_app_settings),
) -> QualityRuleRead:
    rule = fetch_rule(db, rule_id)
    example = next((item for item in rule.examples if item.id == example_id), None)
    if example is None:
        raise HTTPException(status_code=404, detail="规则示例不存在")

    if image is not None:
        delete_relative_file(settings, example.image_path)
        stored_file = await save_upload_file(settings, image, Path("rules") / str(rule.id))
        example.image_path = stored_file.relative_path
    if sort_order is not None:
        example.sort_order = sort_order
    if enabled is not None:
        example.enabled = enabled
    if expected_verdict is not None:
        example.expected_verdict = expected_verdict
    if expected_severity is not None:
        example.expected_severity = expected_severity
    if expected_reason is not None:
        if not expected_reason.strip():
            raise HTTPException(status_code=400, detail="示例结论原因不能为空")
        example.expected_reason = expected_reason.strip()
    if expected_defect_type is not None:
        example.expected_defect_type = expected_defect_type or None

    db.commit()
    db.refresh(rule)
    return serialize_rule(rule, settings)


@router.delete(
    "/{rule_id}/examples/{example_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    operation_id="delete_rule_example",
)
def delete_rule_example(
    rule_id: int,
    example_id: int,
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_app_settings),
) -> Response:
    rule = fetch_rule(db, rule_id)
    example = next((item for item in rule.examples if item.id == example_id), None)
    if example is None:
        raise HTTPException(status_code=404, detail="规则示例不存在")
    delete_relative_file(settings, example.image_path)
    db.delete(example)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
