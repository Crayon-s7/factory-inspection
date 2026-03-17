from __future__ import annotations

from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, UploadFile, status
from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from app.api.deps import get_app_settings, get_llm_client
from app.core.config import Settings
from app.core.database import get_db
from app.models import InspectionRun
from app.schemas import InspectionRunRead
from app.services.inspection_service import execute_inspection
from app.services.llm_client import LlmClient
from app.services.serializers import serialize_inspection_run


router = APIRouter(prefix="/inspections", tags=["inspections"])


@router.post(
    "",
    response_model=InspectionRunRead,
    status_code=status.HTTP_201_CREATED,
    operation_id="create_inspection",
)
async def create_inspection(
    rule_id: int = Form(...),
    model_id: str = Form(...),
    image: UploadFile | None = File(default=None),
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_app_settings),
    llm_client: LlmClient = Depends(get_llm_client),
) -> InspectionRunRead:
    if image is None:
        raise HTTPException(status_code=400, detail="上传图片不能为空")
    inspection = await execute_inspection(
        db=db,
        settings=settings,
        llm_client=llm_client,
        rule_id=rule_id,
        model_id=model_id,
        image=image,
    )
    return serialize_inspection_run(inspection, settings)


@router.get("", response_model=list[InspectionRunRead], operation_id="list_inspections")
def list_inspections(
    limit: int = Query(10, ge=1, le=50),
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_app_settings),
) -> list[InspectionRunRead]:
    statement = (
        select(InspectionRun)
        .options(joinedload(InspectionRun.rule))
        .order_by(InspectionRun.created_at.desc())
        .limit(limit)
    )
    inspections = db.scalars(statement).unique().all()
    return [serialize_inspection_run(item, settings) for item in inspections]
