from __future__ import annotations

import base64
import mimetypes
from dataclasses import dataclass
from pathlib import Path
from uuid import uuid4

from fastapi import UploadFile

from app.core.config import Settings
from app.core.errors import AppError


ALLOWED_IMAGE_TYPES = {"image/jpeg": ".jpg", "image/png": ".png", "image/webp": ".webp"}


@dataclass
class StoredFile:
    absolute_path: Path
    relative_path: str
    content_type: str


def ensure_storage_dirs(settings: Settings) -> None:
    settings.media_dir.mkdir(parents=True, exist_ok=True)


async def save_upload_file(
    settings: Settings,
    upload: UploadFile,
    destination: Path,
) -> StoredFile:
    content_type = upload.content_type or ""
    if content_type not in ALLOWED_IMAGE_TYPES:
        raise AppError("仅支持 jpg、png、webp 图片")

    data = await upload.read()
    if not data:
        raise AppError("上传图片不能为空")
    if len(data) > settings.max_upload_bytes:
        raise AppError("图片大小不能超过 10 MB")

    suffix = ALLOWED_IMAGE_TYPES[content_type]
    directory = settings.media_dir / destination
    directory.mkdir(parents=True, exist_ok=True)
    filename = f"{uuid4().hex}{suffix}"
    absolute_path = directory / filename
    absolute_path.write_bytes(data)
    relative_path = absolute_path.relative_to(settings.media_dir).as_posix()

    return StoredFile(absolute_path=absolute_path, relative_path=relative_path, content_type=content_type)


def delete_relative_file(settings: Settings, relative_path: str) -> None:
    absolute_path = settings.media_dir / relative_path
    if absolute_path.exists():
        absolute_path.unlink()


def build_media_url(settings: Settings, relative_path: str) -> str:
    return f"{settings.media_url_prefix}/{relative_path}"


def file_to_data_url(path: Path, content_type: str | None = None) -> str:
    if content_type is None:
        content_type = mimetypes.guess_type(path.name)[0] or "image/jpeg"
    encoded = base64.b64encode(path.read_bytes()).decode("utf-8")
    return f"data:{content_type};base64,{encoded}"
