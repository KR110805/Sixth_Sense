"""
SIH26001 - Auth Package
Exports JWT handlers, RBAC dependencies, and audit logging.
"""

from .jwt_handler import create_access_token, verify_token
from .audit import log_audit_event, get_audit_logs
from .dependencies import get_current_actor, require_role

__all__ = [
    "create_access_token",
    "verify_token",
    "log_audit_event",
    "get_audit_logs",
    "get_current_actor",
    "require_role",
]
