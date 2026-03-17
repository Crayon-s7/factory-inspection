from __future__ import annotations

from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from app.core.config import Settings
from app.main import create_app
from app.schemas import InspectionResult


TINY_PNG = (
    b"\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR\x00\x00\x00\x01\x00\x00\x00\x01"
    b"\x08\x06\x00\x00\x00\x1f\x15\xc4\x89\x00\x00\x00\rIDATx\x9cc`\x00"
    b"\x00\x00\x02\x00\x01\xe2!\xbc3\x00\x00\x00\x00IEND\xaeB`\x82"
)


class FakeLlmClient:
    def __init__(self) -> None:
        self.calls: list[dict] = []

    def inspect(self, *, model_id: str, messages: list[dict]):
        self.calls.append({"model_id": model_id, "messages": messages})
        return type(
            "FakeResponse",
            (),
            {
                "result": InspectionResult(
                    verdict="pass",
                    confidence=0.91,
                    defect_type=None,
                    severity="none",
                    reason="图像符合规则要求",
                    evidence=["表面平整", "无明显裂痕"],
                ),
                "raw_response": {"id": "fake-response", "choices": []},
                "provider_request_id": "fake-response",
            },
        )()


@pytest.fixture
def app(tmp_path: Path):
    settings = Settings(
        dashscope_api_key="test-key",
        database_url=f"sqlite:///{(tmp_path / 'test.db').resolve()}",
        media_dir=tmp_path / "uploads",
        backend_cors_origins=["http://127.0.0.1:3000"],
    )
    fake_client = FakeLlmClient()
    application = create_app(settings=settings, llm_client=fake_client)
    application.state.fake_llm_client = fake_client
    return application


@pytest.fixture
def client(app):
    return TestClient(app)


@pytest.fixture
def tiny_png_file():
    return ("tiny.png", TINY_PNG, "image/png")
