import uuid
from collections.abc import Sequence

from fastapi import APIRouter, status

from ..access import Paging, get_visible, save, visible
from ..auth import Admin, CurrentUser
from ..database import Database
from ..models import Farm
from ..schemas import FarmCreate, FarmResponse, FarmUpdate

router = APIRouter(prefix="/farms", tags=["farms"])


@router.get("", response_model=list[FarmResponse])
def list_farms(user: CurrentUser, db: Database, page: Paging) -> Sequence[Farm]:
    return db.scalars(page.of(visible(Farm, user).order_by(Farm.name, Farm.id))).all()


@router.post("", response_model=FarmResponse, status_code=status.HTTP_201_CREATED)
def create_farm(farm: FarmCreate, _user: Admin, db: Database) -> Farm:
    return save(db, Farm(**farm.model_dump()))


@router.get("/{farm_id}", response_model=FarmResponse)
def read_farm(farm_id: uuid.UUID, user: CurrentUser, db: Database) -> Farm:
    return get_visible(db, Farm, farm_id, user)


@router.put("/{farm_id}", response_model=FarmResponse)
def update_farm(farm_id: uuid.UUID, changes: FarmUpdate, user: Admin, db: Database) -> Farm:
    return save(db, get_visible(db, Farm, farm_id, user), changes.model_dump(exclude_unset=True))


@router.delete("/{farm_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_farm(farm_id: uuid.UUID, user: Admin, db: Database) -> None:
    db.delete(get_visible(db, Farm, farm_id, user))
    db.commit()
