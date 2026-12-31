from fastapi import APIRouter, HTTPException, status

from ..access import save
from ..auth import CurrentUser, authenticate, create_access_token
from ..database import Database
from ..models import User
from ..schemas import LoginRequest, Preferences, Token, UserResponse

router = APIRouter(prefix="/auth", tags=["auth"])


@router.post("/login")
def login(credentials: LoginRequest, db: Database) -> Token:
    user = authenticate(db, credentials.email, credentials.password)
    if user is None:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Incorrect email or password")
    return Token(access_token=create_access_token(user))


@router.get("/me", response_model=UserResponse)
def read_me(user: CurrentUser) -> User:
    return user


@router.get("/me/preferences", response_model=Preferences)
def read_preferences(user: CurrentUser) -> User:
    return user


@router.put("/me/preferences", response_model=Preferences)
def update_preferences(preferences: Preferences, user: CurrentUser, db: Database) -> User:
    return save(db, user, preferences.model_dump())
