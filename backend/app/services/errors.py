class ServiceError(Exception):
    """A problem the user can be told about. The API turns it into an HTTP response."""


class DatabaseUnavailableError(ServiceError):
    def __init__(self) -> None:
        super().__init__("The database is not available. Try again in a moment.")
