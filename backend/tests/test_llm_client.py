import pytest

from app.core.errors import InvalidModelOutputError
from app.services.llm_client import DashScopeLlmClient


class FakeCompletion:
    def __init__(self, content: str):
        self.choices = [type("Choice", (), {"message": type("Message", (), {"content": content})()})()]

    def model_dump(self, mode: str = "json"):
        return {"id": "completion-id", "choices": [{"message": {"content": "{}"}}]}


class FakeOpenAIClient:
    def __init__(self, responses):
        self.responses = responses
        self.chat = type(
            "Chat",
            (),
            {
                "completions": type(
                    "Completions",
                    (),
                    {"create": self.create},
                )()
            },
        )()

    def create(self, **kwargs):
        response = self.responses.pop(0)
        if isinstance(response, Exception):
            raise response
        return response


def test_llm_client_retries_invalid_json_once():
    client = DashScopeLlmClient(
        api_key="test",
        base_url="http://example.com",
        openai_client=FakeOpenAIClient(
            [
                FakeCompletion("not-json"),
                FakeCompletion(
                    '{"verdict":"pass","confidence":0.99,"defect_type":null,"severity":"none","reason":"ok","evidence":["ok"]}'
                ),
            ]
        ),
    )

    result = client.inspect(model_id="qwen3-vl-plus", messages=[])

    assert result.result.verdict == "pass"


def test_llm_client_raises_after_second_invalid_response():
    client = DashScopeLlmClient(
        api_key="test",
        base_url="http://example.com",
        openai_client=FakeOpenAIClient([FakeCompletion("bad"), FakeCompletion("still-bad")]),
    )

    with pytest.raises(InvalidModelOutputError):
        client.inspect(model_id="qwen3-vl-plus", messages=[])
