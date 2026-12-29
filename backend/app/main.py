from fastapi import FastAPI

from app.api import health
from app.api.errors import register_error_handlers
from app.database import create_database_engine, database_url

API_PREFIX = "/api/v1"


def create_app(url: str) -> FastAPI:
    app = FastAPI(
        title="Bicycle Race Platform",
        openapi_url=f"{API_PREFIX}/openapi.json",
        docs_url=f"{API_PREFIX}/docs",
        redoc_url=None,
    )
    app.state.engine = create_database_engine(url)
    register_error_handlers(app)
    app.include_router(health.router, prefix=API_PREFIX)
    return app


def create_app_from_environment() -> FastAPI:
    return create_app(database_url())
