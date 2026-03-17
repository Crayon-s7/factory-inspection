from fastapi import APIRouter

from app.schemas import ModelOption
from app.services.catalog import MODEL_OPTIONS


router = APIRouter(prefix="/models", tags=["models"])


@router.get("", response_model=list[ModelOption], operation_id="list_models")
def list_models() -> list[ModelOption]:
    return MODEL_OPTIONS
