"""Creates the tables and a small demo farm: `python -m app.seed`. Safe to run twice."""

from sqlalchemy import select
from sqlalchemy.orm import Session

from .auth import password_hash
from .config import settings
from .database import Base, SessionLocal, engine
from .models import Farm, FarmMember, Pond, PondType, SensorReading, User, UserRole

DEMO_USERS = (
    ("admin@example.com", "Admin", "Demo", UserRole.ADMIN),
    ("tech@example.com", "Technicien", "Demo", UserRole.TECHNICIAN),
    ("farmer@example.com", "Pisciculteur", "Demo", UserRole.FARMER),
    ("viewer@example.com", "Observateur", "Demo", UserRole.VIEWER),
)


def seed(db: Session, password: str) -> bool:
    """Returns False, changing nothing, when there are already users."""
    if db.scalar(select(User).limit(1)) is not None:
        return False
    hashed = password_hash.hash(password)
    users = [
        User(email=email, first_name=first, last_name=last, role=role, password_hash=hashed)
        for email, first, last, role in DEMO_USERS
    ]
    db.add_all(users)
    db.flush()
    pond = Pond(
        name="Bassin G1",
        type=PondType.FRESHWATER,
        volume=420,
        fish_species="Tilapia du Nil",
        fish_count=4000,
        readings=[SensorReading(temperature=24.6, ph_level=7.4, dissolved_oxygen=6.9)],
    )
    db.add(
        Farm(
            name="Guemar",
            location="El Oued",
            members=[FarmMember(user_id=user.id) for user in users if user.role != UserRole.ADMIN],
            ponds=[pond],
        )
    )
    db.commit()
    return True


def main() -> None:
    if settings.seed_password is None:
        raise SystemExit("Set SEED_PASSWORD in .env first: it becomes the demo accounts' password.")
    Base.metadata.create_all(engine)
    with SessionLocal() as db:
        created = seed(db, settings.seed_password)
    print("Demo data created." if created else "Users already exist, nothing changed.")


if __name__ == "__main__":
    main()
