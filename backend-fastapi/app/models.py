import enum
import uuid
from datetime import UTC, datetime

from sqlalchemy import DateTime, Enum, ForeignKey, Index, String, Text, UniqueConstraint, text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from .database import Base


class UserRole(str, enum.Enum):
    ADMIN = "ADMIN"
    TECHNICIAN = "TECHNICIAN"
    FARMER = "FARMER"
    VIEWER = "VIEWER"


class PondType(str, enum.Enum):
    FRESHWATER = "FRESHWATER"
    SALTWATER = "SALTWATER"
    BRACKISH = "BRACKISH"


class PondStatus(str, enum.Enum):
    ACTIVE = "ACTIVE"
    INACTIVE = "INACTIVE"
    MAINTENANCE = "MAINTENANCE"
    CLOSED = "CLOSED"


class AlertType(str, enum.Enum):
    TEMPERATURE_HIGH = "TEMPERATURE_HIGH"
    TEMPERATURE_LOW = "TEMPERATURE_LOW"
    PH_HIGH = "PH_HIGH"
    PH_LOW = "PH_LOW"
    OXYGEN_LOW = "OXYGEN_LOW"
    OXYGEN_HIGH = "OXYGEN_HIGH"
    TURBIDITY_HIGH = "TURBIDITY_HIGH"
    SYSTEM_ERROR = "SYSTEM_ERROR"
    SENSOR_OFFLINE = "SENSOR_OFFLINE"
    MAINTENANCE_DUE = "MAINTENANCE_DUE"
    FEEDING_REMINDER = "FEEDING_REMINDER"
    WATER_CHANGE = "WATER_CHANGE"


class AlertSeverity(str, enum.Enum):
    LOW = "LOW"
    MEDIUM = "MEDIUM"
    HIGH = "HIGH"
    CRITICAL = "CRITICAL"


def utc_now() -> datetime:
    return datetime.now(UTC)


class Record(Base):
    """Columns shared by every table."""

    __abstract__ = True

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utc_now, onupdate=utc_now
    )


class User(Record):
    __tablename__ = "users"
    # Unique whatever the capitals: sign-in ignores them too.
    __table_args__ = (Index("uq_users_email_lower", text("lower(email)"), unique=True),)

    email: Mapped[str] = mapped_column(String(255))
    password_hash: Mapped[str] = mapped_column(String(255))
    first_name: Mapped[str] = mapped_column(String(100))
    last_name: Mapped[str] = mapped_column(String(100))
    phone: Mapped[str | None] = mapped_column(String(20))
    role: Mapped[UserRole] = mapped_column(Enum(UserRole), default=UserRole.VIEWER)
    is_active: Mapped[bool] = mapped_column(default=True)
    email_notifications: Mapped[bool] = mapped_column(default=True)
    sms_notifications: Mapped[bool] = mapped_column(default=False)


class Farm(Record):
    __tablename__ = "farms"

    name: Mapped[str] = mapped_column(String(255))
    description: Mapped[str | None] = mapped_column(Text)
    location: Mapped[str | None] = mapped_column(String(500))
    latitude: Mapped[float | None]
    longitude: Mapped[float | None]
    contact_email: Mapped[str | None] = mapped_column(String(255))
    contact_phone: Mapped[str | None] = mapped_column(String(20))

    members: Mapped[list["FarmMember"]] = relationship(cascade="all, delete-orphan")
    ponds: Mapped[list["Pond"]] = relationship(back_populates="farm", cascade="all, delete-orphan")


class FarmMember(Record):
    """Gives a user who is not an administrator access to one farm."""

    __tablename__ = "farm_members"
    __table_args__ = (UniqueConstraint("farm_id", "user_id"),)

    farm_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("farms.id", ondelete="CASCADE"))
    user_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), index=True
    )


class Pond(Record):
    __tablename__ = "ponds"

    farm_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("farms.id", ondelete="CASCADE"), index=True
    )
    name: Mapped[str] = mapped_column(String(255))
    description: Mapped[str | None] = mapped_column(Text)
    type: Mapped[PondType] = mapped_column(Enum(PondType), default=PondType.FRESHWATER)
    status: Mapped[PondStatus] = mapped_column(Enum(PondStatus), default=PondStatus.ACTIVE)
    volume: Mapped[float | None]  # m³
    fish_species: Mapped[str | None] = mapped_column(String(255))
    fish_count: Mapped[int] = mapped_column(default=0)

    farm: Mapped[Farm] = relationship(back_populates="ponds")
    readings: Mapped[list["SensorReading"]] = relationship(
        cascade="all, delete-orphan", passive_deletes=True
    )
    alerts: Mapped[list["Alert"]] = relationship(
        back_populates="pond", cascade="all, delete-orphan", passive_deletes=True
    )


class SensorReading(Record):
    __tablename__ = "sensor_readings"
    __table_args__ = (Index("ix_sensor_readings_pond_created", "pond_id", "created_at"),)

    pond_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("ponds.id", ondelete="CASCADE"))
    recorded_by: Mapped[uuid.UUID | None] = mapped_column(
        ForeignKey("users.id", ondelete="SET NULL")
    )
    device_id: Mapped[str | None] = mapped_column(String(50))
    temperature: Mapped[float | None]  # °C
    ph_level: Mapped[float | None]
    dissolved_oxygen: Mapped[float | None]  # mg/L
    salinity: Mapped[float | None]  # g/L
    turbidity: Mapped[float | None]  # NTU
    ammonia_level: Mapped[float | None]  # mg/L
    nitrite_level: Mapped[float | None]  # mg/L
    nitrate_level: Mapped[float | None]  # mg/L
    water_level: Mapped[float | None]  # m


class Alert(Record):
    __tablename__ = "alerts"

    pond_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("ponds.id", ondelete="CASCADE"), index=True
    )
    type: Mapped[AlertType] = mapped_column(Enum(AlertType))
    severity: Mapped[AlertSeverity] = mapped_column(Enum(AlertSeverity), default=AlertSeverity.LOW)
    title: Mapped[str] = mapped_column(String(255))
    message: Mapped[str] = mapped_column(Text)
    parameter: Mapped[str | None] = mapped_column(String(50))
    current_value: Mapped[float | None]
    threshold_value: Mapped[float | None]
    is_read: Mapped[bool] = mapped_column(default=False)
    is_resolved: Mapped[bool] = mapped_column(default=False)
    resolved_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    resolved_by: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("users.id", ondelete="SET NULL"))

    pond: Mapped[Pond] = relationship(back_populates="alerts")
