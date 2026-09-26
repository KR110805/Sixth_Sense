"""
SIH26001 - Disaster Operations Audit & Lineage Engine
Records all operational interventions, stage transitions, and command orders.
"""

from typing import Dict, Any, List, Optional
from datetime import datetime, timezone
from pydantic import BaseModel, Field

_AUDIT_LOG_STORE: List[Dict[str, Any]] = [
    {
        "id": 1,
        "actor_id": "SEOC-DIR-01",
        "actor_role": "STATE_CONTROLLER",
        "action": "SYSTEM_INITIALIZED",
        "resource_type": "SYSTEM",
        "resource_id": "MH-SEOC-GATEWAY",
        "details": {"note": "Maharashtra State Disaster Intelligence Center baseline established"},
        "ip_address": "127.0.0.1",
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }
]


def log_audit_event(
    actor_id: str,
    actor_role: str,
    action: str,
    resource_type: str,
    resource_id: Optional[str] = None,
    details: Optional[Dict[str, Any]] = None,
    ip_address: Optional[str] = None,
) -> Dict[str, Any]:
    """Records an immutable audit event."""
    now = datetime.now(timezone.utc)
    entry = {
        "id": len(_AUDIT_LOG_STORE) + 1,
        "actor_id": actor_id,
        "actor_role": actor_role,
        "action": action,
        "resource_type": resource_type,
        "resource_id": resource_id,
        "details": details or {},
        "ip_address": ip_address or "127.0.0.1",
        "timestamp": now.isoformat(),
    }
    _AUDIT_LOG_STORE.append(entry)
    return entry


def get_audit_logs(limit: int = 50) -> List[Dict[str, Any]]:
    """Retrieves recent operational audit logs."""
    return list(reversed(_AUDIT_LOG_STORE[-limit:]))
