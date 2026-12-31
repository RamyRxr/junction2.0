import uuid
from collections.abc import Sequence

from fastapi import APIRouter, status

from ..access import Paging, get_visible, save, visible
from ..auth import CurrentUser, PondManager
from ..database import Database
from ..models import Farm, Pond
from ..schemas import PondCreate, PondResponse, PondUpdate

router = APIRouter(prefix="/ponds", tags=["ponds"])


@router.get("", response_model=list[PondResponse])
def list_ponds(
    user: CurrentUser, db: Database, page: Paging, farm_id: uuid.UUID | None = None
) -> Sequence[Pond]:
    query = visible(Pond, user).order_by(Pond.name, Pond.id)
    if farm_id is not None:
        query = query.where(Pond.farm_id == farm_id)
    return db.scalars(page.of(query)).all()


@router.post("", response_model=PondResponse, status_code=status.HTTP_201_CREATED)
def create_pond(pond: PondCreate, user: PondManager, db: Database) -> Pond:
    get_visible(db, Farm, pond.farm_id, user)
    return save(db, Pond(**pond.model_dump()))


@router.get("/{pond_id}", response_model=PondResponse)
def read_pond(pond_id: uuid.UUID, user: CurrentUser, db: Database) -> Pond:
    return get_visible(db, Pond, pond_id, user)


@router.put("/{pond_id}", response_model=PondResponse)
def update_pond(pond_id: uuid.UUID, changes: PondUpdate, user: PondManager, db: Database) -> Pond:
    return save(db, get_visible(db, Pond, pond_id, user), changes.model_dump(exclude_unset=True))


@router.delete("/{pond_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_pond(pond_id: uuid.UUID, user: PondManager, db: Database) -> None:
    db.delete(get_visible(db, Pond, pond_id, user))
    db.commit()
