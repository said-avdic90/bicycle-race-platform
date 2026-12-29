from fastapi import FastAPI

from app.api import (
    corrections,
    decisions,
    demo_data,
    demo_users,
    editions,
    favourites,
    health,
    home,
    live_events,
    my_panel,
    profiles,
    race_setup,
    sign_in,
    stages,
    start_lists,
)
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
    for router in (
        health.router,
        home.router,
        demo_users.router,
        demo_data.router,
        sign_in.router,
        editions.router,
        race_setup.router,
        start_lists.router,
        stages.router,
        live_events.router,
        decisions.router,
        corrections.router,
        profiles.router,
        my_panel.router,
        favourites.router,
    ):
        app.include_router(router, prefix=API_PREFIX)
    return app


def create_app_from_environment() -> FastAPI:
    return create_app(database_url())
