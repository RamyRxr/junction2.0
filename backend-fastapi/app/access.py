"""Which farms, ponds, readings and alerts a user can reach.

Administrators see everything. Everyone else sees the farms they are a member of.
A record outside that scope answers 404, so its existence is not revealed.
"""

import uuid
from typing import Annotated, Any, TypeVar

from fastapi import Depends, HTTPException, Query, status
from sqlalchemy import Select, select
from sqlalchemy.orm import Session

from .models import Alert, Farm, FarmMember, Pond, SensorReading, User, UserRole

MAX_PAGE_SIZE = 500
MAX_SKIP = 1_000_000
Item = TypeVar("Item", Farm, Pond, SensorReading, Alert)


def visible(model: type[Item], user: User) -> Select[tuple[Item]]:
    query = select(model)
    if user.role is UserRole.ADMIN:
        return query
    farm_ids = select(FarmMember.farm_id).where(FarmMember.user_id == user.id)
    if model is Farm:
        return query.where(Farm.id.in_(farm_ids))
    if model is Pond:
        return query.where(Pond.farm_id.in_(farm_ids))
    return query.where(model.pond_id.in_(select(Pond.id).where(Pond.farm_id.in_(farm_ids))))


def get_visible(db: Session, model: type[Item], item_id: uuid.UUID, user: User) -> Item:
    item = db.scalar(visible(model, user).where(model.id == item_id))
    if item is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, f"{model.__name__} not found")
    return item


def save(db: Session, item: Item, changes: dict[str, Any] | None = None) -> Item:
    for name, value in (changes or {}).items():
        setattr(item, name, value)
    db.add(item)
    db.commit()
    db.refresh(item)
    return item


class Page:
    def __init__(
        self,
        skip: Annotated[int, Query(ge=0, le=MAX_SKIP)] = 0,
        limit: Annotated[int, Query(ge=1, le=MAX_PAGE_SIZE)] = 100,
    ) -> None:
        self.skip = skip
        self.limit = limit

    def of(self, query: Select[tuple[Item]]) -> Select[tuple[Item]]:
        return query.offset(self.skip).limit(self.limit)


Paging = Annotated[Page, Depends()]
