import os
from fastapi import APIRouter, HTTPException, Header, status
from pydantic import BaseModel
from typing import Optional

router = APIRouter(
    prefix="/api/auth",
    tags=["Authentication & RBAC"],
)


class KeyVerificationRequest(BaseModel):
    key: str


@router.post("/verify-investigator-key")
def verify_investigator_key(payload: KeyVerificationRequest):
    """
    Verify the Investigator Secret Key.
    Grants Level 2 Investigator clearance when valid.
    Only ADMIN2026 is authorized.
    """
    expected_key = os.environ.get("INVESTIGATOR_SECRET_KEY", "ADMIN2026").strip()

    if not payload.key or payload.key.strip() != expected_key:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid Investigator Secret Key. Access denied.",
        )

    return {
        "success": True,
        "message": "Investigator clearance verified and granted.",
        "role": "investigator",
        "clearance_level": "LEVEL 2 - INVESTIGATOR",
    }


@router.get("/clearance-status")
def get_clearance_status(
    x_investigator_key: Optional[str] = Header(None, alias="X-Investigator-Key"),
):
    """
    Check current clearance status based on the provided investigator secret key.
    """
    expected_key = os.environ.get("INVESTIGATOR_SECRET_KEY", "ADMIN2026").strip()
    is_authorized = bool(x_investigator_key and x_investigator_key.strip() == expected_key)

    return {
        "is_authorized": is_authorized,
        "role": "investigator" if is_authorized else "viewer",
        "clearance_level": "LEVEL 2 - INVESTIGATOR" if is_authorized else "LEVEL 0 - PUBLIC VIEWER",
    }
