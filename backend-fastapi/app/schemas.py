"""What the API accepts and returns.

In the *Update schemas a field may be left out, but not set to null when its column
is required: the default is not validated, an explicit null is.
"""

import uuid
from datetime import datetime
from typing import Annotated

from pydantic import AfterValidator, BaseModel, ConfigDict, EmailStr, Field, StringConstraints, model_validator

from .models import AlertSeverity, AlertType, PondStatus, PondType, UserRole

def without_nul(value: str) -> str:
    """PostgreSQL cannot store NUL characters in text."""
    if "\0" in value:
        raise ValueError("NUL characters are not allowed")
    return value


NoNul = AfterValidator(without_nul)
SafeText = Annotated[str, NoNul]
Name = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=255), NoNul]
LongText = Annotated[str, StringConstraints(strip_whitespace=True, max_length=5000), NoNul]
Phone = Annotated[str, StringConstraints(strip_whitespace=True, pattern=r"^\+?[0-9 ]{8,19}$")]


def measure(maximum: float) -> type:
    """A finite measurement between 0 and what a probe can plausibly report."""
    return Annotated[float, Field(ge=0, le=maximum, allow_inf_nan=False)]


class Response(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    created_at: datetime
    updated_at: datetime


# --- Accounts ---------------------------------------------------------------


class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(max_length=200)


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"


class UserResponse(Response):
    email: EmailStr
    first_name: str
    last_name: str
    phone: str | None
    role: UserRole


class Preferences(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    email_notifications: bool
    sms_notifications: bool


# --- Farms ------------------------------------------------------------------


class FarmDetails(BaseModel):
    description: LongText | None = None
    location: Name | None = None
    latitude: float | None = Field(default=None, ge=-90, le=90)
    longitude: float | None = Field(default=None, ge=-180, le=180)
    contact_email: EmailStr | None = None
    contact_phone: Phone | None = None


class FarmCreate(FarmDetails):
    name: Name


class FarmUpdate(FarmDetails):
    name: Name = None


class FarmResponse(Response, FarmCreate):
    pass


# --- Ponds ------------------------------------------------------------------


class PondDetails(BaseModel):
    description: LongText | None = None
    volume: float | None = Field(default=None, gt=0, allow_inf_nan=False)
    fish_species: Name | None = None


class PondCreate(PondDetails):
    farm_id: uuid.UUID
    name: Name
    type: PondType = PondType.FRESHWATER
    status: PondStatus = PondStatus.ACTIVE
    fish_count: int = Field(default=0, ge=0, le=10_000_000)


class PondUpdate(PondDetails):
    name: Name = None
    type: PondType = None
    status: PondStatus = None
    fish_count: int = Field(default=None, ge=0, le=10_000_000)


class PondResponse(Response, PondCreate):
    pass


# --- Readings ---------------------------------------------------------------


class Measurements(BaseModel):
    temperature: measure(45) | None = None
    ph_level: measure(14) | None = None
    dissolved_oxygen: measure(25) | None = None
    salinity: measure(80) | None = None
    turbidity: measure(1000) | None = None
    ammonia_level: measure(20) | None = None
    nitrite_level: measure(20) | None = None
    nitrate_level: measure(500) | None = None
    water_level: measure(20) | None = None


class ReadingCreate(Measurements):
    pond_id: uuid.UUID
    device_id: SafeText | None = Field(default=None, max_length=50)

    @model_validator(mode="after")
    def require_a_measurement(self) -> "ReadingCreate":
        if all(getattr(self, name) is None for name in Measurements.model_fields):
            raise ValueError("At least one measurement is required")
        return self


class ReadingResponse(Response, Measurements):
    pond_id: uuid.UUID
    device_id: str | None
    recorded_by: uuid.UUID | None


# --- Alerts -----------------------------------------------------------------


class AlertCreate(BaseModel):
    pond_id: uuid.UUID
    type: AlertType
    severity: AlertSeverity = AlertSeverity.LOW
    title: Name
    message: LongText
    parameter: SafeText | None = Field(default=None, max_length=50)
    current_value: float | None = Field(default=None, allow_inf_nan=False)
    threshold_value: float | None = Field(default=None, allow_inf_nan=False)


class AlertUpdate(BaseModel):
    is_read: bool = None
    is_resolved: bool = None


class AlertResponse(Response, AlertCreate):
    is_read: bool
    is_resolved: bool
    resolved_at: datetime | None
    resolved_by: uuid.UUID | None
