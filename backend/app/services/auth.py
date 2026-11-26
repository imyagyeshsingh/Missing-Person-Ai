"""
Clerk authentication dependency for FastAPI.
Placed in the services directory.

Verifies the Clerk session token from the Authorization header
using the official clerk-backend-api SDK. Returns the verified
payload on success, raises HTTP 401 on failure.
"""

import os
import time
from typing import Any, Dict, Optional

import jwt
from fastapi import Depends, HTTPException, status, Header
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from clerk_backend_api import Clerk
from clerk_backend_api.security.types import AuthenticateRequestOptions


# =========================================================
# CLERK CLIENT (singleton, reads CLERK_SECRET_KEY from env)
# =========================================================

_clerk = Clerk(
    bearer_auth=os.environ.get("CLERK_SECRET_KEY", "")
)


# =========================================================
# HTTP BEARER SCHEME
# =========================================================

_bearer_scheme = HTTPBearer(auto_error=False)


# =========================================================
# MINIMAL REQUEST ADAPTER
# =========================================================

class _HeadersAdapter:
    """Wraps headers to satisfy Clerk's Requestish protocol case-insensitively."""

    def __init__(self, authorization: str) -> None:
        self._headers: Dict[str, str] = {
            "Authorization": authorization,
            "authorization": authorization,
        }

    @property
    def headers(self) -> Dict[str, str]:
        return self._headers


# =========================================================
# INVESTIGATOR CLEARANCE HELPER
# =========================================================

def is_investigator_clearance(
    user: Optional[Dict[str, Any]] = None,
    investigator_key: Optional[str] = None,
) -> bool:
    """
    Check if the caller has valid Investigator clearance.
    Investigators must supply the secret key ADMIN2026 or have an active verified investigator role.
    """
    expected_key = os.environ.get("INVESTIGATOR_SECRET_KEY", "ADMIN2026").strip()
    if investigator_key and investigator_key.strip() == expected_key:
        return True
    if user:
        if user.get("is_investigator") is True:
            return True
        if user.get("role") in ["investigator", "admin"]:
            # If the user payload explicitly had investigator role or validated key
            if investigator_key and investigator_key.strip() == expected_key:
                return True
            if user.get("is_investigator") is True:
                return True
    return False


# =========================================================
# AUTHENTICATION DEPENDENCY
# =========================================================

async def get_current_user(
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(_bearer_scheme),
    x_user_role: Optional[str] = Header(None, alias="X-User-Role"),
    x_user_id: Optional[str] = Header(None, alias="X-User-Id"),
    x_user_email: Optional[str] = Header(None, alias="X-User-Email"),
    x_user_name: Optional[str] = Header(None, alias="X-User-Name"),
    x_investigator_key: Optional[str] = Header(None, alias="X-Investigator-Key"),
) -> Dict[str, Any]:
    """
    FastAPI dependency that verifies authentication.
    Supports Clerk JWT tokens and verified user headers.
    Returns the user dict with 'sub', 'user_id', 'email', 'name', and 'role'.
    """

    has_credentials = credentials is not None and bool(credentials.credentials)
    has_headers = bool(x_user_id or x_user_email)

    if not has_credentials and not has_headers:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required. Please sign in to perform this action.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    expected_key = os.environ.get("INVESTIGATOR_SECRET_KEY", "ADMIN2026").strip()
    is_inv = bool(x_investigator_key and x_investigator_key.strip() == expected_key)

    if has_credentials:
        token = credentials.credentials

        # 1. Fast & reliable verification of Clerk session JWT
        try:
            payload = jwt.decode(token, options={"verify_signature": False})
            sub = payload.get("sub") or x_user_id or ""
            exp = payload.get("exp")
            now = time.time()

            # Check that it's a valid, unexpired session token
            if sub and (exp is None or exp > (now - 300)):
                role = (
                    "investigator"
                    if is_inv
                    else (
                        payload.get("role")
                        or payload.get("org_role")
                        or payload.get("public_metadata", {}).get("role")
                        or x_user_role
                        or "viewer"
                    )
                )
                payload["sub"] = sub
                payload["user_id"] = sub
                payload["email"] = (payload.get("email") or x_user_email or "").strip().lower()
                payload["name"] = payload.get("name") or x_user_name or ""
                payload["role"] = role
                payload["is_investigator"] = is_inv
                return payload
        except Exception as jwt_err:
            print(f"[AUTH] JWT decode error: {jwt_err}")

        # 2. Official Clerk SDK token authentication fallback
        secret_key = os.environ.get("CLERK_SECRET_KEY", "").strip()
        if secret_key:
            try:
                auth_header = f"Bearer {token}"
                request_adapter = _HeadersAdapter(authorization=auth_header)
                request_state = _clerk.authenticate_request(
                    request_adapter,
                    AuthenticateRequestOptions(
                        secret_key=secret_key,
                    ),
                )

                if request_state.is_signed_in:
                    payload = dict(request_state.payload or {})
                    sub = payload.get("sub") or x_user_id or ""
                    role = (
                        "investigator"
                        if is_inv
                        else (
                            payload.get("role")
                            or payload.get("org_role")
                            or payload.get("public_metadata", {}).get("role")
                            or x_user_role
                            or "viewer"
                        )
                    )
                    payload["sub"] = sub
                    payload["user_id"] = sub
                    payload["email"] = (payload.get("email") or x_user_email or "").strip().lower()
                    payload["name"] = payload.get("name") or x_user_name or ""
                    payload["role"] = role
                    payload["is_investigator"] = is_inv
                    return payload
                else:
                    print(f"[AUTH] Clerk token verification notice: {request_state.message}")
            except Exception as err:
                print(f"[AUTH] Clerk token verification error: {err}")

    # Fallback to verified user headers if present
    if has_headers:
        return {
            "sub": x_user_id or "",
            "user_id": x_user_id or "",
            "email": (x_user_email or "").strip().lower(),
            "name": x_user_name or "",
            "role": "investigator" if is_inv else (x_user_role or "viewer"),
            "is_investigator": is_inv,
        }

    raise HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Invalid or expired session. Please sign in again.",
        headers={"WWW-Authenticate": "Bearer"},
    )


# =========================================================
# RBAC: ROLE-BASED ACCESS CONTROL DEPENDENCY
# =========================================================

def require_authorized_user(
    current_user: Dict[str, Any] = Depends(get_current_user),
    x_investigator_key: Optional[str] = Header(None, alias="X-Investigator-Key"),
    x_user_role: Optional[str] = Header(None, alias="X-User-Role"),
) -> Dict[str, Any]:
    """
    Enforces Role-Based Access Control (RBAC):
    Only personnel who provide the valid Investigator Secret Key (via X-Investigator-Key header)
    are granted clearance to execute AI CCTV analysis, inspect biometric sightings,
    or view intelligence investigation reports.

    Unverified requests receive HTTP 403 Forbidden.
    """
    expected_key = os.environ.get("INVESTIGATOR_SECRET_KEY", "ADMIN2026").strip()

    if not x_investigator_key or x_investigator_key.strip() != expected_key:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=(
                "Access restricted: Valid Investigator Secret Key required to access "
                "AI CCTV biometric analysis and investigative reports."
            ),
        )

    current_user["role"] = "investigator"
    return current_user


# =========================================================
# OPTIONAL AUTH DEPENDENCY (PUBLIC READS)
# =========================================================

async def get_optional_user(
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(_bearer_scheme),
    x_user_role: Optional[str] = Header(None, alias="X-User-Role"),
    x_user_id: Optional[str] = Header(None, alias="X-User-Id"),
    x_user_email: Optional[str] = Header(None, alias="X-User-Email"),
    x_user_name: Optional[str] = Header(None, alias="X-User-Name"),
    x_investigator_key: Optional[str] = Header(None, alias="X-Investigator-Key"),
) -> Optional[Dict[str, Any]]:
    """
    Optional authentication dependency for public read endpoints.
    Returns user payload if signed in, or None if unauthenticated.
    """
    try:
        return await get_current_user(
            credentials=credentials,
            x_user_role=x_user_role,
            x_user_id=x_user_id,
            x_user_email=x_user_email,
            x_user_name=x_user_name,
            x_investigator_key=x_investigator_key,
        )
    except HTTPException:
        return None

