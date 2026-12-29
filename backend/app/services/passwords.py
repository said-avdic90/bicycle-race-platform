"""Only a salted hash of a password is stored, so a copy of the database does not reveal it."""

from hashlib import scrypt
from hmac import compare_digest
from secrets import token_bytes

SALT_BYTES = 16


def hash_password(password: str) -> str:
    salt = token_bytes(SALT_BYTES)
    return f"{salt.hex()}:{derive_key(password, salt).hex()}"


def verify_password(password: str, password_hash: str) -> bool:
    salt, key = (bytes.fromhex(part) for part in password_hash.split(":"))
    return compare_digest(derive_key(password, salt), key)


def derive_key(password: str, salt: bytes) -> bytes:
    # Slow on purpose, so guessing many passwords takes too long. One try is not noticeable.
    return scrypt(password.encode(), salt=salt, n=2**14, r=8, p=5)
