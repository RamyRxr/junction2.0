import os

# Set before the app is imported, and stronger than .env: tests never touch a real database.
os.environ |= {"DATABASE_URL": "sqlite://", "SECRET_KEY": "test-only-secret-" + "x" * 32}
for name in ("SMTP_HOST", "TWILIO_ACCOUNT_SID"):
    os.environ[name] = ""

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, event
from sqlalchemy.orm import Session, sessionmaker
from sqlalchemy.pool import StaticPool

from app.database import Base, get_db
from app.main import app
from app.seed import seed

PASSWORD = "test-password"


@pytest.fixture
def db():
    engine = create_engine(
        "sqlite://", poolclass=StaticPool, connect_args={"check_same_thread": False}
    )
    event.listen(engine, "connect", lambda c, _: c.execute("PRAGMA foreign_keys=ON"))
    Base.metadata.create_all(engine)
    with sessionmaker(bind=engine, autoflush=False)() as session:
        seed(session, PASSWORD)
        yield session
    engine.dispose()


@pytest.fixture
def client(db: Session):
    app.dependency_overrides[get_db] = lambda: db
    yield TestClient(app)
    app.dependency_overrides.clear()


@pytest.fixture
def sign_in(client: TestClient):
    def headers(role: str) -> dict[str, str]:
        response = client.post(
            "/api/v1/auth/login", json={"email": f"{role}@example.com", "password": PASSWORD}
        )
        return {"Authorization": f"Bearer {response.json()['access_token']}"}

    return headers
