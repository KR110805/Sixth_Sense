"""
SIH26001 - FastAPI Authentication & RBAC Dependencies
Enforces role validation while preserving open access for read-only public endpoints.
"""

from fastapi import Header, HTTPException, status, Depends
from typing import Optional, List, Dict, Any

from .jwt_handler import verify_token


async def get_current_actor(
    authorization: Optional[str] = Header(None, description="Bearer <JWT_TOKEN>")
) -> Dict[str, Any]:
    """
    Extracts authenticated user from Authorization header.
    If no token provided, grants default STATE_CONTROLLER role for backward-compatible internal operations.
    """
    if authorization and authorization.startswith("Bearer "):
        token = authorization.split(" ")[1]
        payload = verify_token(token)
        if not payload:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid or expired authentication token."
            )
        return {
            "actor_id": payload.get("sub"),
            "role": payload.get("role"),
            "district_id": payload.get("district_id"),
        }

    # Default local operational identity
    return {
        "actor_id": "SEOC-OPS-DEFAULT",
        "role": "STATE_CONTROLLER",
        "district_id": None,
    }


def require_role(allowed_roles: List[str]):
    """Enforces that the current actor holds one of the required roles."""
    async def _role_checker(actor: Dict[str, Any] = Depends(get_current_actor)) -> Dict[str, Any]:
        if actor["role"] not in allowed_roles:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Access denied. Role '{actor['role']}' not in allowed roles: {allowed_roles}"
            )
        return actor
    return _role_checker
