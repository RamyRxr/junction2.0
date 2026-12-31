"""Alert emails (SMTP) and SMS (Twilio). A channel without credentials is skipped."""

import logging
import smtplib
import ssl
from dataclasses import dataclass
from email.message import EmailMessage

from sqlalchemy import select
from sqlalchemy.orm import Session
from twilio.base.exceptions import TwilioException
from twilio.http.http_client import TwilioHttpClient
from twilio.rest import Client

from ..config import settings
from ..models import Alert, AlertSeverity, FarmMember, User

logger = logging.getLogger(__name__)

TIMEOUT_SECONDS = 15
COUNTRY_CODE = "+213"
SEVERITY_LABELS = {
    AlertSeverity.LOW: "faible",
    AlertSeverity.MEDIUM: "moyenne",
    AlertSeverity.HIGH: "élevée",
    AlertSeverity.CRITICAL: "critique",
}


@dataclass(frozen=True)
class Notification:
    subject: str
    body: str
    emails: tuple[str, ...]
    phones: tuple[str, ...]


def to_international(phone: str) -> str:
    digits = phone.replace(" ", "")
    if digits.startswith("00"):
        return "+" + digits.removeprefix("00")
    return digits if digits.startswith("+") else COUNTRY_CODE + digits.removeprefix("0")


def prepare_notifications(db: Session, alert: Alert) -> Notification:
    members = db.scalars(
        select(User)
        .join(FarmMember, FarmMember.user_id == User.id)
        .where(FarmMember.farm_id == alert.pond.farm_id, User.is_active)
    ).all()
    pond = alert.pond
    lines = [
        alert.message,
        "",
        f"Bassin : {pond.name}",
        f"Ferme : {pond.farm.name}",
        f"Gravité : {SEVERITY_LABELS[alert.severity]}",
    ]
    if alert.current_value is not None:
        lines.append(f"Valeur mesurée : {alert.current_value:g}")
    if alert.threshold_value is not None:
        lines.append(f"Seuil : {alert.threshold_value:g}")
    return Notification(
        # A line break in a header would let an alert title add headers of its own.
        subject=" ".join(f"Alerte : {alert.title}".split()),
        body="\n".join([*lines, "", f"{settings.frontend_url}/alerts"]),
        emails=tuple(user.email for user in members if user.email_notifications),
        phones=tuple(
            to_international(user.phone) for user in members if user.sms_notifications and user.phone
        ),
    )


def deliver(notification: Notification) -> None:
    send_emails(notification)
    send_texts(notification)


def send_emails(notification: Notification) -> None:
    username, password = settings.smtp_username, settings.smtp_password
    if not (notification.emails and settings.smtp_host and username and password):
        return
    try:
        with smtplib.SMTP(
            settings.smtp_host, settings.smtp_port, timeout=TIMEOUT_SECONDS
        ) as server:
            server.starttls(context=ssl.create_default_context())
            server.login(username, password)
            for address in notification.emails:
                send_email(server, username, address, notification)
    except (OSError, smtplib.SMTPException):
        logger.exception("Alert email could not be sent")


def send_email(
    server: smtplib.SMTP, sender: str, address: str, notification: Notification
) -> None:
    message = EmailMessage()
    message["From"] = sender
    message["To"] = address
    message["Subject"] = notification.subject
    message.set_content(notification.body)
    try:
        server.send_message(message)
    except (smtplib.SMTPRecipientsRefused, smtplib.SMTPNotSupportedError):
        # One bad address must not stop the others from being warned.
        logger.exception("Alert email refused for one recipient")


def send_texts(notification: Notification) -> None:
    sid, token = settings.twilio_account_sid, settings.twilio_auth_token
    if not (notification.phones and sid and token and settings.twilio_phone_number):
        return
    client = Client(sid, token, http_client=TwilioHttpClient(timeout=TIMEOUT_SECONDS))
    for phone in notification.phones:
        try:
            client.messages.create(
                body=notification.subject, from_=settings.twilio_phone_number, to=phone
            )
        except (OSError, TwilioException):
            logger.exception("Alert SMS could not be sent")
