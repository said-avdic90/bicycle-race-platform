from http import HTTPStatus

from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse
from sqlalchemy.exc import OperationalError

from app.services.errors import (
    ConflictError,
    DatabaseUnavailableError,
    InvalidRequestError,
    NotAllowedError,
    NotFoundError,
    NotSignedInError,
    ServiceError,
    WrongCredentialsError,
)

STATUS_BY_ERROR: dict[type[ServiceError], HTTPStatus] = {
    ConflictError: HTTPStatus.CONFLICT,
    DatabaseUnavailableError: HTTPStatus.SERVICE_UNAVAILABLE,
    InvalidRequestError: HTTPStatus.UNPROCESSABLE_CONTENT,
    NotAllowedError: HTTPStatus.FORBIDDEN,
    NotFoundError: HTTPStatus.NOT_FOUND,
    NotSignedInError: HTTPStatus.UNAUTHORIZED,
    WrongCredentialsError: HTTPStatus.UNAUTHORIZED,
}


def handle_service_error(_request: Request, error: ServiceError) -> JSONResponse:
    return JSONResponse(status_code=STATUS_BY_ERROR[type(error)], content={"detail": str(error)})


def handle_database_outage(request: Request, _error: OperationalError) -> JSONResponse:
    return handle_service_error(request, DatabaseUnavailableError())


def register_error_handlers(app: FastAPI) -> None:
    app.add_exception_handler(ServiceError, handle_service_error)
    app.add_exception_handler(OperationalError, handle_database_outage)
