from pathlib import Path

from app.models import QualityRule, RuleExample
from app.services.prompt_builder import build_messages, build_response_format


def test_build_response_format_uses_json_schema():
    payload = build_response_format()
    assert payload["type"] == "json_schema"
    assert payload["json_schema"]["name"] == "inspection_result"
    assert payload["json_schema"]["schema"]["title"] == "InspectionResult"


def test_build_messages_orders_examples_and_includes_final_image(tmp_path: Path):
    example_image = tmp_path / "example.png"
    example_image.write_bytes(b"example")
    target_image = tmp_path / "target.png"
    target_image.write_bytes(b"target")

    rule = QualityRule(
        id=1,
        name="焊点检测",
        code="WELD_001",
        description="检查焊点是否饱满",
        inspection_prompt="发现虚焊或漏焊则判定不合格",
        status="active",
    )
    example = RuleExample(
        id=2,
        rule_id=1,
        image_path=str(example_image),
        sort_order=0,
        enabled=True,
        expected_verdict="fail",
        expected_defect_type="虚焊",
        expected_severity="high",
        expected_reason="焊点缺失",
    )

    messages = build_messages(rule, [(example, example_image)], target_image, "image/png")

    assert messages[0]["role"] == "system"
    assert messages[1]["role"] == "user"
    assert "参考样例 1" in messages[1]["content"][0]["text"]
    assert messages[2]["role"] == "assistant"
    assert '"verdict": "fail"' in messages[2]["content"]
    assert messages[3]["content"][1]["image_url"]["url"].startswith("data:image/png;base64,")
