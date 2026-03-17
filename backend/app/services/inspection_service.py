from __future__ import annotations

from datetime import date
from pathlib import Path
from time import perf_counter

from fastapi import UploadFile
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.core.config import Settings
from app.core.errors import AppError, NotFoundError
from app.models import InspectionRun, QualityRule, RuleStatus, RuleExample
from app.services.catalog import MODEL_IDS
from app.services.file_storage import save_upload_file
from app.services.llm_client import LlmClient
from app.services.prompt_builder import build_messages


def get_rule_or_404(db: Session, rule_id: int) -> QualityRule:
    statement = (
        select(QualityRule)
        .where(QualityRule.id == rule_id)
        .options(selectinload(QualityRule.examples))
    )
    rule = db.scalar(statement)
    if rule is None:
        raise NotFoundError("质检规则不存在")
    return rule


def top_enabled_examples(rule: QualityRule) -> list[RuleExample]:
    enabled_examples = [example for example in rule.examples if example.enabled]
    enabled_examples.sort(key=lambda item: (item.sort_order, item.id))
    return enabled_examples[:3]


async def execute_inspection(
    *,
    db: Session,
    settings: Settings,
    llm_client: LlmClient,
    rule_id: int,
    model_id: str,
    image: UploadFile,
) -> InspectionRun:
    if model_id not in MODEL_IDS:
        raise AppError("模型不在允许列表中")

    rule = get_rule_or_404(db, rule_id)
    if rule.status != RuleStatus.active:
        raise AppError("只有启用中的规则可以执行质检")

    stored_file = await save_upload_file(
        settings,
        image,
        Path("inspections") / date.today().isoformat(),
    )

    reference_examples = [
        (example, settings.media_dir / example.image_path) for example in top_enabled_examples(rule)
    ]

    try:
        started = perf_counter()
        messages = build_messages(
            rule=rule,
            examples=reference_examples,
            inspection_image_path=stored_file.absolute_path,
            inspection_content_type=stored_file.content_type,
        )
        response = llm_client.inspect(model_id=model_id, messages=messages)
        duration_ms = int((perf_counter() - started) * 1000)
    except Exception:
        stored_file.absolute_path.unlink(missing_ok=True)
        raise

    inspection = InspectionRun(
        rule_id=rule.id,
        model_id=model_id,
        image_path=stored_file.relative_path,
        result_json=response.result.model_dump(mode="json"),
        raw_response_json=response.raw_response,
        provider_request_id=response.provider_request_id,
        duration_ms=duration_ms,
    )
    db.add(inspection)
    db.commit()
    db.refresh(inspection)
    db.refresh(rule)
    inspection.rule = rule
    return inspection
