class ServiceError(Exception):
    """A problem the user can be told about. The API turns it into an HTTP response."""


class DatabaseUnavailableError(ServiceError):
    def __init__(self) -> None:
        super().__init__("The database is not available. Try again in a moment.")


class NotSignedInError(ServiceError):
    def __init__(self) -> None:
        super().__init__("Sign in to continue.")


class WrongCredentialsError(ServiceError):
    def __init__(self) -> None:
        super().__init__("The username or password is not correct.")


class NotFoundError(ServiceError):
    pass


class ConflictError(ServiceError):
    """The request does not fit the state the race is in now."""


class InvalidRequestError(ServiceError):
    """The request can never be accepted as it is, whatever state the race is in."""


class NotAllowedError(ServiceError):
    def __init__(self, message: str = "Your role does not allow this.") -> None:
        super().__init__(message)
