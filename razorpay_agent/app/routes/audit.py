from typing import List, Optional

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import AuditLog
from app.schemas import AuditLogOut

router = APIRouter(prefix="/audit-log", tags=["audit"])


@router.get("", response_model=List[AuditLogOut])
def list_audit_log(
    limit: int = 100,
    event_type: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    db: Session = Depends(get_db),
):
    q = db.query(AuditLog)
    if event_type:
        q = q.filter(AuditLog.event_type == event_type)
    if status:
        q = q.filter(AuditLog.status == status)
    entries = q.order_by(AuditLog.timestamp.desc()).limit(limit).all()
    return entries
