import pytest
from sqlalchemy import select

from app.models import Alert, AlertSeverity, AlertType, Pond, User
from app.services import notifications
from app.services.notifications import prepare_notifications, to_international


@pytest.mark.parametrize(
    ("phone", "expected"),
    [("0550 12 34 56", "+213550123456"), ("00213550123456", "+213550123456"), ("+33612345678", "+33612345678")],
)
def test_phone_numbers_are_international(phone, expected):
    assert to_international(phone) == expected


@pytest.fixture
def alert(db):
    pond = db.scalar(select(Pond))
    alert = Alert(
        pond_id=pond.id, type=AlertType.OXYGEN_LOW, severity=AlertSeverity.CRITICAL,
        title="Oxygène bas\r\nBcc: intrus@example.com", message="Aérez.", current_value=0.0,
    )
    db.add(alert)
    db.commit()
    return alert


def test_only_members_who_asked_are_notified(db, alert):
    farmer = db.scalar(select(User).where(User.email == "farmer@example.com"))
    farmer.phone, farmer.sms_notifications, farmer.email_notifications = "0550123456", True, False
    db.commit()
    prepared = prepare_notifications(db, alert)
    assert set(prepared.emails) == {"tech@example.com", "viewer@example.com"}
    assert prepared.phones == ("+213550123456",)


def test_message_is_complete_and_cannot_inject_headers(db, alert):
    prepared = prepare_notifications(db, alert)
    assert "\n" not in prepared.subject and "\r" not in prepared.subject
    assert "Valeur mesurée : 0" in prepared.body


def test_nothing_is_sent_without_credentials(db, alert, monkeypatch):
    def fail(*_args, **_kwargs):
        raise AssertionError("tried to send")

    monkeypatch.setattr(notifications.smtplib, "SMTP", fail)
    monkeypatch.setattr(notifications, "Client", fail)
    notifications.deliver(prepare_notifications(db, alert))


def test_one_refused_address_does_not_stop_the_others(db, alert, monkeypatch):
    sent, contexts = [], []

    class FakeServer:
        def __init__(self, *_args, **_kwargs): ...
        def __enter__(self): return self
        def __exit__(self, *_args): ...
        def login(self, *_args): ...
        def starttls(self, context): contexts.append(context)

        def send_message(self, message):
            if not sent:
                sent.append(None)
                raise notifications.smtplib.SMTPRecipientsRefused({})
            sent.append(message["To"])

    monkeypatch.setattr(notifications.smtplib, "SMTP", FakeServer)
    for name in ("smtp_host", "smtp_username", "smtp_password"):
        monkeypatch.setattr(notifications.settings, name, "x@example.com")
    prepared = prepare_notifications(db, alert)
    notifications.deliver(prepared)
    assert sent == [None, *prepared.emails[1:]]
    assert contexts[0].check_hostname
