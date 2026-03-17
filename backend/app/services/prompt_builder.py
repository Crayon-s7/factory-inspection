from __future__ import annotations

import json
from pathlib import Path
from typing import Any

from app.models import QualityRule, RuleExample, Severity
from app.schemas import InspectionResult
from app.services.file_storage import file_to_data_url


SYSTEM_PROMPT = """你是工厂质检员。你会根据质检规则、few-shot 图文示例和待检图片输出固定 JSON。
不要输出 Markdown，不要补充额外解释，不要省略字段。"""


def build_response_format() -> dict[str, Any]:
    schema = InspectionResult.model_json_schema()
    schema["title"] = "InspectionResult"
    return {
        "type": "json_schema",
        "json_schema": {
            "name": "inspection_result",
            "schema": schema,
        },
    }


def example_result(example: RuleExample) -> InspectionResult:
    return InspectionResult(
        verdict=example.expected_verdict,
        confidence=1.0,
        defect_type=example.expected_defect_type,
        severity=example.expected_severity,
        reason=example.expected_reason,
        evidence=[example.expected_reason] if example.expected_reason else [],
    )


def build_messages(
    rule: QualityRule,
    examples: list[tuple[RuleExample, Path]],
    inspection_image_path: Path,
    inspection_content_type: str | None,
) -> list[dict[str, Any]]:
    messages: list[dict[str, Any]] = [
        {
            "role": "system",
            "content": SYSTEM_PROMPT,
        }
    ]

    base_instruction = (
        f"规则名称: {rule.name}\n"
        f"规则编码: {rule.code}\n"
        f"规则说明: {rule.description or '无'}\n"
        f"质检要求: {rule.inspection_prompt or '请根据图像判断是否合格，并说明原因。'}"
    )

    for index, (example, example_path) in enumerate(examples, start=1):
        messages.append(
            {
                "role": "user",
                "content": [
                    {
                        "type": "text",
                        "text": (
                            f"{base_instruction}\n"
                            f"下面是参考样例 {index}。请理解这张图在此规则下的结论，并记住输出结构。"
                        ),
                    },
                    {
                        "type": "image_url",
                        "image_url": {"url": file_to_data_url(example_path)},
                    },
                ],
            }
        )
        messages.append(
            {
                "role": "assistant",
                "content": json.dumps(example_result(example).model_dump(mode="json"), ensure_ascii=False),
            }
        )

    messages.append(
        {
            "role": "user",
            "content": [
                {
                    "type": "text",
                    "text": (
                        f"{base_instruction}\n"
                        "现在请对待检图片做质检，并严格按相同 JSON Schema 输出。"
                        "如果没有缺陷，请将 severity 设为 none，defect_type 设为 null。"
                    ),
                },
                {
                    "type": "image_url",
                    "image_url": {"url": file_to_data_url(inspection_image_path, inspection_content_type)},
                },
            ],
        }
    )

    return messages
