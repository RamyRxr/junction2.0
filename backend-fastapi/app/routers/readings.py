import uuid
from collections.abc import Sequence

from fastapi import APIRouter, HTTPException, status

from ..access import Paging, get_visible, save, visible
from ..auth import CurrentUser, Recorder
from ..database import Database
from ..models import Pond, SensorReading
from ..schemas import ReadingCreate, ReadingResponse

router = APIRouter(prefix="/sensor-data", tags=["sensor data"])


@router.get("", response_model=list[ReadingResponse])
def list_readings(
    user: CurrentUser, db: Database, page: Paging, pond_id: uuid.UUID | None = None
) -> Sequence[SensorReading]:
    query = visible(SensorReading, user).order_by(SensorReading.created_at.desc(), SensorReading.id)
    if pond_id is not None:
        query = query.where(SensorReading.pond_id == pond_id)
    return db.scalars(page.of(query)).all()


@router.post("", response_model=ReadingResponse, status_code=status.HTTP_201_CREATED)
def create_reading(reading: ReadingCreate, user: Recorder, db: Database) -> SensorReading:
    get_visible(db, Pond, reading.pond_id, user)
    return save(db, SensorReading(**reading.model_dump(), recorded_by=user.id))


@router.get("/pond/{pond_id}/latest", response_model=ReadingResponse)
def read_latest(pond_id: uuid.UUID, user: CurrentUser, db: Database) -> SensorReading:
    query = visible(SensorReading, user).where(SensorReading.pond_id == pond_id)
    reading = db.scalar(query.order_by(SensorReading.created_at.desc()).limit(1))
    if reading is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "No reading for this pond")
    return reading


@router.get("/{reading_id}", response_model=ReadingResponse)
def read_reading(reading_id: uuid.UUID, user: CurrentUser, db: Database) -> SensorReading:
    return get_visible(db, SensorReading, reading_id, user)
