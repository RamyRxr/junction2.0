from collections.abc import Iterator
from typing import Annotated

from fastapi import Depends
from sqlalchemy import create_engine, event
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker

from .config import settings

engine = create_engine(settings.database_url, pool_pre_ping=True)
SessionLocal = sessionmaker(bind=engine, autoflush=False)


class Base(DeclarativeBase):
    pass


if engine.dialect.name == "sqlite":

    @event.listens_for(engine, "connect")
    def enforce_foreign_keys(connection, _record) -> None:
        """SQLite ignores foreign keys unless asked, unlike PostgreSQL."""
        connection.execute("PRAGMA foreign_keys=ON")


def get_db() -> Iterator[Session]:
    with SessionLocal() as db:
        yield db


# "function" scope closes the session before the response is sent and before background
# tasks run, so a slow mail server never holds a database connection.
Database = Annotated[Session, Depends(get_db, scope="function")]
