from fastapi import APIRouter

from api.analytics import router as analytics_router
from api.chat import router as chat_router
from api.health import router as health_router

router = APIRouter()
router.include_router(health_router)
router.include_router(chat_router)
router.include_router(analytics_router)
