from http import HTTPStatus

from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse

from app.services.errors import DatabaseUnavailableError, ServiceError

STATUS_BY_ERROR: dict[type[ServiceError], HTTPStatus] = {
    DatabaseUnavailableError: HTTPStatus.SERVICE_UNAVAILABLE,
}


def handle_service_error(_request: Request, error: ServiceError) -> JSONResponse:
    return JSONResponse(status_code=STATUS_BY_ERROR[type(error)], content={"detail": str(error)})


def register_error_handlers(app: FastAPI) -> None:
    app.add_exception_handler(ServiceError, handle_service_error)
