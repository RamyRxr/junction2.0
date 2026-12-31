from datetime import UTC, datetime, timedelta

import jwt
import pytest
from sqlalchemy import select

from app.config import settings
from app.models import User

from .conftest import PASSWORD

LOGIN = "/api/v1/auth/login"
ME = "/api/v1/auth/me"


def test_login_gives_a_token_that_identifies_the_user(client, sign_in):
    response = client.get(ME, headers=sign_in("farmer"))
    assert response.status_code == 200
    assert response.json()["email"] == "farmer@example.com"
    assert "password" not in response.text


def test_email_is_not_case_sensitive(client):
    response = client.post(LOGIN, json={"email": "Admin@Example.com", "password": PASSWORD})
    assert response.status_code == 200


@pytest.mark.parametrize("email", ["admin@example.com", "nobody@example.com"])
def test_wrong_password_and_unknown_email_look_the_same(client, email):
    response = client.post(LOGIN, json={"email": email, "password": "wrong"})
    assert response.status_code == 401
    assert response.json() == {"detail": "Incorrect email or password"}


def test_requests_without_a_token_are_refused(client):
    for path in ("auth/me", "farms", "ponds", "sensor-data", "alerts"):
        assert client.get(f"/api/v1/{path}").status_code == 401


def forged(subject: str, key: str, lifetime: timedelta) -> dict[str, str]:
    token = jwt.encode({"sub": subject, "exp": datetime.now(UTC) + lifetime}, key, "HS256")
    return {"Authorization": f"Bearer {token}"}


def test_expired_forged_and_malformed_tokens_are_refused(client, db):
    user_id = str(db.scalar(select(User.id)))
    hour = timedelta(hours=1)
    bad_headers = [
        forged(user_id, settings.secret_key, -hour),
        forged(user_id, "another-secret-" + "y" * 32, hour),
        forged("not-a-uuid", settings.secret_key, hour),
        {"Authorization": "Bearer nonsense"},
    ]
    assert [client.get(ME, headers=h).status_code for h in bad_headers] == [401] * 4


def test_a_disabled_account_loses_access_at_once(client, db, sign_in):
    headers = sign_in("tech")
    db.scalar(select(User).where(User.email == "tech@example.com")).is_active = False
    db.commit()
    assert client.get(ME, headers=headers).status_code == 401
    response = client.post(LOGIN, json={"email": "tech@example.com", "password": PASSWORD})
    assert response.status_code == 401


def test_preferences_are_saved(client, sign_in):
    headers = sign_in("farmer")
    wanted = {"email_notifications": False, "sms_notifications": True}
    client.put(f"{ME}/preferences", json=wanted, headers=headers)
    assert client.get(f"{ME}/preferences", headers=headers).json() == wanted


def test_an_account_stored_with_capitals_can_sign_in(client, db):
    db.scalar(select(User).where(User.email == "tech@example.com")).email = "Tech@Example.com"
    db.commit()
    response = client.post(LOGIN, json={"email": "tech@example.com", "password": PASSWORD})
    assert response.status_code == 200


@pytest.mark.parametrize("password", ["1e999", '"\\ud800"', "NaN"])
def test_unreadable_input_is_refused_without_echoing_it(client, password):
    body = f'{{"email": "admin@example.com", "password": {password}}}'
    response = client.post(LOGIN, content=body, headers={"Content-Type": "application/json"})
    assert response.status_code == 422
    assert "input" not in response.json()["detail"][0]
