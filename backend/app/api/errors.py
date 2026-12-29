from http import HTTPStatus

from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse
from sqlalchemy.exc import DataError, OperationalError
from sqlalchemy.orm.exc import StaleDataError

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


def handle_impossible_value(request: Request, _error: DataError) -> JSONResponse:
    """The database cannot hold the value at all, for example a text with a NUL character."""
    message = "This text or number cannot be saved. Change it and try again."
    return handle_service_error(request, InvalidRequestError(message))


def handle_lost_change(request: Request, _error: StaleDataError) -> JSONResponse:
    """The rows were changed or replaced after they were read, for example by a reset."""
    message = "Someone else has just changed this. Check it and try again."
    return handle_service_error(request, ConflictError(message))


def register_error_handlers(app: FastAPI) -> None:
    app.add_exception_handler(ServiceError, handle_service_error)
    app.add_exception_handler(OperationalError, handle_database_outage)
    app.add_exception_handler(DataError, handle_impossible_value)
    app.add_exception_handler(StaleDataError, handle_lost_change)
