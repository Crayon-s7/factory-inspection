from fastapi import Depends, Request

from app.core.config import Settings, get_settings
from app.services.llm_client import LlmClient


def get_app_settings(request: Request) -> Settings:
    return request.app.state.settings


def get_llm_client(request: Request) -> LlmClient:
    return request.app.state.llm_client


SettingsDep = Depends(get_app_settings)
LlmClientDep = Depends(get_llm_client)
DefaultSettings = Depends(get_settings)
