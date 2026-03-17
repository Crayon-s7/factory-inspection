from __future__ import annotations

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles

from app.api.router import api_router
from app.core.config import Settings, get_settings
from app.core.database import create_session_factory, init_database
from app.core.errors import AppError
from app.services.file_storage import ensure_storage_dirs
from app.services.llm_client import DashScopeLlmClient


def create_app(settings: Settings | None = None, llm_client: object | None = None) -> FastAPI:
    resolved_settings = settings or get_settings()
    ensure_storage_dirs(resolved_settings)
    session_factory, engine = create_session_factory(resolved_settings.database_url)
    init_database(engine)

    app = FastAPI(
        title=resolved_settings.app_name,
        version="0.1.0",
        description="基于百炼平台的工厂质检系统后端",
    )
    app.state.settings = resolved_settings
    app.state.session_factory = session_factory
    app.state.engine = engine
    app.state.llm_client = llm_client or DashScopeLlmClient(
        api_key=resolved_settings.dashscope_api_key,
        base_url=resolved_settings.dashscope_base_url,
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=resolved_settings.backend_cors_origins,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    @app.exception_handler(AppError)
    async def handle_app_error(_: Request, exc: AppError) -> JSONResponse:
        return JSONResponse(status_code=exc.status_code, content={"detail": exc.detail})

    @app.get("/healthz", tags=["health"])
    async def healthcheck() -> dict[str, str]:
        return {"status": "ok"}

    app.include_router(api_router, prefix=resolved_settings.api_v1_prefix)
    app.mount(
        resolved_settings.media_url_prefix,
        StaticFiles(directory=str(resolved_settings.media_dir)),
        name="media",
    )
    return app


app = create_app()
