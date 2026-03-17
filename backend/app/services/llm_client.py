from __future__ import annotations

import json
from dataclasses import dataclass
from typing import Any, Protocol

from openai import APIError, OpenAI
from pydantic import ValidationError

from app.core.errors import InvalidModelOutputError, UpstreamServiceError
from app.schemas import InspectionResult
from app.services.prompt_builder import build_response_format


@dataclass
class LlmInspectionResponse:
    result: InspectionResult
    raw_response: dict[str, Any]
    provider_request_id: str | None


class LlmClient(Protocol):
    def inspect(self, *, model_id: str, messages: list[dict[str, Any]]) -> LlmInspectionResponse:
        ...


class DashScopeLlmClient:
    def __init__(
        self,
        *,
        api_key: str | None,
        base_url: str,
        openai_client: OpenAI | None = None,
    ) -> None:
        self.api_key = api_key
        self.base_url = base_url
        self._client = openai_client or (
            OpenAI(api_key=api_key, base_url=base_url) if api_key else None
        )

    def inspect(self, *, model_id: str, messages: list[dict[str, Any]]) -> LlmInspectionResponse:
        if self._client is None:
            raise UpstreamServiceError("未配置 DASHSCOPE_API_KEY，无法调用百炼平台")

        last_error: Exception | None = None
        response_format = build_response_format()
        for _ in range(2):
            try:
                completion = self._client.chat.completions.create(
                    model=model_id,
                    messages=messages,
                    response_format=response_format,
                )
                content = self._extract_content(completion.choices[0].message.content)
                parsed = InspectionResult.model_validate_json(content)
                raw = completion.model_dump(mode="json")
                provider_request_id = raw.get("id")
                return LlmInspectionResponse(
                    result=parsed,
                    raw_response=raw,
                    provider_request_id=provider_request_id,
                )
            except (ValidationError, json.JSONDecodeError, TypeError) as exc:
                last_error = exc
            except APIError as exc:
                raise UpstreamServiceError(f"百炼平台调用失败: {exc.message}") from exc
            except Exception as exc:  # pragma: no cover - defensive guard
                raise UpstreamServiceError(f"百炼平台调用失败: {exc}") from exc

        raise InvalidModelOutputError(f"模型输出不符合预期格式: {last_error}")

    @staticmethod
    def _extract_content(content: Any) -> str:
        if isinstance(content, str):
            return content
        if isinstance(content, list):
            text_parts: list[str] = []
            for item in content:
                if isinstance(item, dict) and item.get("type") == "text":
                    text_parts.append(item.get("text", ""))
                elif hasattr(item, "type") and getattr(item, "type") == "text":
                    text_parts.append(getattr(item, "text", ""))
            return "".join(text_parts)
        raise TypeError("百炼返回的 content 类型无法解析")
