import uuid
from collections.abc import Sequence

from fastapi import APIRouter, BackgroundTasks, status

from ..access import Paging, get_visible, save, visible
from ..auth import CurrentUser, Recorder
from ..database import Database
from ..models import Alert, AlertSeverity, Pond, utc_now
from ..schemas import AlertCreate, AlertResponse, AlertUpdate
from ..services.notifications import deliver, prepare_notifications

router = APIRouter(prefix="/alerts", tags=["alerts"])


@router.get("", response_model=list[AlertResponse])
def list_alerts(
    user: CurrentUser,
    db: Database,
    page: Paging,
    pond_id: uuid.UUID | None = None,
    severity: AlertSeverity | None = None,
    is_resolved: bool | None = None,
) -> Sequence[Alert]:
    query = visible(Alert, user).order_by(Alert.created_at.desc(), Alert.id)
    if pond_id is not None:
        query = query.where(Alert.pond_id == pond_id)
    if severity is not None:
        query = query.where(Alert.severity == severity)
    if is_resolved is not None:
        query = query.where(Alert.is_resolved == is_resolved)
    return db.scalars(page.of(query)).all()


@router.post("", response_model=AlertResponse, status_code=status.HTTP_201_CREATED)
def create_alert(
    alert: AlertCreate, user: Recorder, db: Database, background: BackgroundTasks
) -> Alert:
    get_visible(db, Pond, alert.pond_id, user)
    created = save(db, Alert(**alert.model_dump()))
    # Built now: the database session is closed before background tasks run.
    background.add_task(deliver, prepare_notifications(db, created))
    return created


@router.get("/{alert_id}", response_model=AlertResponse)
def read_alert(alert_id: uuid.UUID, user: CurrentUser, db: Database) -> Alert:
    return get_visible(db, Alert, alert_id, user)


@router.put("/{alert_id}", response_model=AlertResponse)
def update_alert(alert_id: uuid.UUID, changes: AlertUpdate, user: Recorder, db: Database) -> Alert:
    alert = get_visible(db, Alert, alert_id, user)
    values = changes.model_dump(exclude_unset=True)
    is_resolved = values.get("is_resolved", alert.is_resolved)
    if is_resolved != alert.is_resolved:
        values |= {
            "resolved_at": utc_now() if is_resolved else None,
            "resolved_by": user.id if is_resolved else None,
        }
    return save(db, alert, values)


@router.delete("/{alert_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_alert(alert_id: uuid.UUID, user: Recorder, db: Database) -> None:
    db.delete(get_visible(db, Alert, alert_id, user))
    db.commit()
