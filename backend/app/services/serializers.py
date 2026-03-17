from __future__ import annotations

from app.core.config import Settings
from app.models import InspectionRun, QualityRule, RuleExample
from app.schemas import InspectionRunRead, QualityRuleRead, RuleExampleRead, RuleSummary
from app.services.file_storage import build_media_url


def serialize_example(example: RuleExample, settings: Settings) -> RuleExampleRead:
    return RuleExampleRead.model_validate(
        {
            "id": example.id,
            "rule_id": example.rule_id,
            "image_path": example.image_path,
            "image_url": build_media_url(settings, example.image_path),
            "sort_order": example.sort_order,
            "enabled": example.enabled,
            "expected_verdict": example.expected_verdict,
            "expected_defect_type": example.expected_defect_type,
            "expected_severity": example.expected_severity,
            "expected_reason": example.expected_reason,
            "created_at": example.created_at,
            "updated_at": example.updated_at,
        }
    )


def serialize_rule(rule: QualityRule, settings: Settings) -> QualityRuleRead:
    examples = sorted(rule.examples, key=lambda item: (item.sort_order, item.id))
    return QualityRuleRead.model_validate(
        {
            "id": rule.id,
            "name": rule.name,
            "code": rule.code,
            "description": rule.description,
            "inspection_prompt": rule.inspection_prompt,
            "status": rule.status,
            "created_at": rule.created_at,
            "updated_at": rule.updated_at,
            "examples": [serialize_example(example, settings).model_dump(mode="json") for example in examples],
        }
    )


def serialize_inspection_run(run: InspectionRun, settings: Settings) -> InspectionRunRead:
    return InspectionRunRead.model_validate(
        {
            "run_id": run.id,
            "rule": RuleSummary(
                id=run.rule.id,
                name=run.rule.name,
                code=run.rule.code,
                status=run.rule.status,
            ).model_dump(mode="json"),
            "model_id": run.model_id,
            "image_url": build_media_url(settings, run.image_path),
            "result": run.result_json,
            "raw_response": run.raw_response_json,
            "provider_request_id": run.provider_request_id,
            "duration_ms": run.duration_ms,
            "created_at": run.created_at,
        }
    )
