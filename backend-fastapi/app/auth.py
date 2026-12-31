import uuid
from collections.abc import Callable
from datetime import UTC, datetime, timedelta
from typing import Annotated

import jwt
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from pwdlib import PasswordHash
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from .config import settings
from .database import Database
from .models import User, UserRole

ALGORITHM = "HS256"

password_hash = PasswordHash.recommended()
bearer = HTTPBearer(auto_error=False)

# Checked when the email is unknown, so both failures take the same time.
UNKNOWN_USER_HASH = password_hash.hash(uuid.uuid4().hex)


def authenticate(db: Session, email: str, password: str) -> User | None:
    user = db.scalar(select(User).where(func.lower(User.email) == email.lower()))
    is_valid = password_hash.verify(password, user.password_hash if user else UNKNOWN_USER_HASH)
    return user if user and is_valid and user.is_active else None


def create_access_token(user: User) -> str:
    expires = datetime.now(UTC) + timedelta(minutes=settings.access_token_minutes)
    return jwt.encode({"sub": str(user.id), "exp": expires}, settings.secret_key, ALGORITHM)


def get_current_user(
    credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(bearer)], db: Database
) -> User:
    unauthorized = HTTPException(
        status.HTTP_401_UNAUTHORIZED,
        "Invalid or expired token",
        headers={"WWW-Authenticate": "Bearer"},
    )
    if credentials is None:
        raise unauthorized
    try:
        claims = jwt.decode(
            credentials.credentials,
            settings.secret_key,
            algorithms=[ALGORITHM],
            options={"require": ["sub", "exp"]},
        )
        user = db.get(User, uuid.UUID(claims["sub"]))
    except (jwt.InvalidTokenError, ValueError) as error:
        raise unauthorized from error
    if user is None or not user.is_active:
        raise unauthorized
    return user


CurrentUser = Annotated[User, Depends(get_current_user)]


def require_role(*roles: UserRole) -> Callable[[User], User]:
    def check(user: CurrentUser) -> User:
        if user.role not in roles:
            raise HTTPException(status.HTTP_403_FORBIDDEN, "Your role does not allow this")
        return user

    return check


Admin = Annotated[User, Depends(require_role(UserRole.ADMIN))]
PondManager = Annotated[User, Depends(require_role(UserRole.ADMIN, UserRole.FARMER))]
Recorder = Annotated[
    User, Depends(require_role(UserRole.ADMIN, UserRole.TECHNICIAN, UserRole.FARMER))
]
