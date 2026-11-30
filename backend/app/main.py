from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from config import get_settings
from controllers.alert_controller import router as alert_router
from controllers.analyze_controller import router as analyze_router
from controllers.guardian_controller import router as guardian_router
from controllers.health_controller import router as health_router
from controllers.pilot_controller import router as pilot_router
from controllers.token_controller import router as token_router
from controllers.user_controller import router as user_router


def create_app() -> FastAPI:
    """Create and configure the FastAPI application."""
    settings = get_settings()
    application = FastAPI(title=settings.app_name)
    origins = [o.strip() for o in settings.cors_origins.split(",") if o.strip()]
    application.add_middleware(
        CORSMiddleware,
        allow_origins=origins,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )
    application.include_router(health_router)
    application.include_router(analyze_router)
    application.include_router(user_router)
    application.include_router(guardian_router)
    application.include_router(alert_router)
    application.include_router(pilot_router)
    application.include_router(token_router)
    return application


app = create_app()
