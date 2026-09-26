"""
SIH26001 - Disaster Operations Center Authentication & RBAC Engine
Implements lightweight JWT token verification and role assignments:
- STATE_CONTROLLER: Full executive command across all 36 districts
- DISTRICT_COLLECTOR: District-bound incident verification and emergency orders
- FIELD_RESPONDER: Ground-truth report submission and sensor inspections
- PUBLIC_VIEWER: Read-only access to published bulletins
"""

import os
import jwt
from datetime import datetime, timezone, timedelta
from typing import Dict, Any, Optional

SECRET_KEY = os.getenv("JWT_SECRET_KEY", "sih2026-sixth-sense-maharashtra-seoc-secret-key-32b")
ALGORITHM = "HS256"
TOKEN_EXPIRE_HOURS = 24


def create_access_token(
    user_id: str,
    role: str,
    district_id: Optional[str] = None,
    expires_delta: Optional[timedelta] = None
) -> str:
    """Generates standard signed JWT token containing actor role and district scope."""
    now = datetime.now(timezone.utc)
    expire = now + (expires_delta or timedelta(hours=TOKEN_EXPIRE_HOURS))
    payload = {
        "sub": user_id,
        "role": role,
        "district_id": district_id,
        "iat": int(now.timestamp()),
        "exp": int(expire.timestamp()),
        "iss": "sih26001-maharashtra-seoc",
    }
    return jwt.encode(payload, SECRET_KEY, algorithm=ALGORITHM)


def verify_token(token: str) -> Optional[Dict[str, Any]]:
    """Decodes and validates JWT token."""
    try:
        payload = jwt.decode(
            token,
            SECRET_KEY,
            algorithms=[ALGORITHM],
            issuer="sih26001-maharashtra-seoc",
        )
        return payload
    except Exception:
        return None
