from fastapi import APIRouter

from app.api.routes.inspections import router as inspections_router
from app.api.routes.models import router as models_router
from app.api.routes.rules import router as rules_router


api_router = APIRouter()
api_router.include_router(models_router)
api_router.include_router(rules_router)
api_router.include_router(inspections_router)
