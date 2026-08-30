"""Single helper so every part of the codebase writes audit log entries
the same way. Nothing agent-related should ever change state without
calling this."""
from typing import Optional

from sqlalchemy.orm import Session

from app.models import AuditLog


def log_event(
    db: Session,
    event_type: str,
    details: str,
    actor: str = "agent",
    status: str = "info",
    offer_id: Optional[int] = None,
) -> AuditLog:
    entry = AuditLog(
        event_type=event_type,
        actor=actor,
        status=status,
        offer_id=offer_id,
        details=details,
    )
    db.add(entry)
    db.commit()
    db.refresh(entry)
    return entry
