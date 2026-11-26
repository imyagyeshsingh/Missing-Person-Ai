from pathlib import Path

from app.services.auth import (
    get_current_user,
    get_optional_user,
    require_authorized_user,
    is_investigator_clearance,
)
from datetime import datetime
from typing import Optional

import shutil

from fastapi import (
    APIRouter,
    HTTPException,
    UploadFile,
    File,
    Depends,
    Header,
)

from pydantic import BaseModel

from sqlalchemy.orm import Session
from sqlalchemy import or_, func

from app.database import get_db

from app.models.case import (
    MissingPersonCase,
    CCTVAnalysis,
)

from app.services.reference_service import (
    build_reference_profile,
    save_reference_profile,
)
from fastapi.responses import FileResponse

# =========================================================
# ROUTER
# =========================================================

router = APIRouter(
    prefix="/api/cases",
    tags=["Cases"],
)


# =========================================================
# CASE CREATE MODEL
# =========================================================

class CaseCreate(BaseModel):

    name: str

    age: Optional[int] = None

    gender: Optional[str] = None

    last_seen_location: Optional[str] = None

    last_seen_date: Optional[str] = None

    description: Optional[str] = None

    created_by_user_id: Optional[str] = None

    created_by_email: Optional[str] = None

    created_by_name: Optional[str] = None


# =========================================================
# CREATE CASE
# =========================================================

@router.post("")
def create_case(
    case: CaseCreate,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user),
    x_user_id: Optional[str] = Header(None, alias="X-User-Id"),
    x_user_email: Optional[str] = Header(None, alias="X-User-Email"),
    x_user_name: Optional[str] = Header(None, alias="X-User-Name"),
):
    """
    Create a missing-person case in SQLite database.
    Binds the case to the creator for public user privacy and investigator RBAC.
    """

    user_id = (
        current_user.get("sub")
        or current_user.get("user_id")
        or case.created_by_user_id
        or x_user_id
        or ""
    ).strip()

    user_email = (
        current_user.get("email")
        or case.created_by_email
        or x_user_email
        or ""
    ).strip().lower()

    user_name = (
        current_user.get("name")
        or case.created_by_name
        or x_user_name
        or ""
    ).strip()

    db_case = MissingPersonCase(
        name=case.name,
        age=case.age,
        gender=case.gender,
        last_seen_location=case.last_seen_location,
        last_seen_date=case.last_seen_date,
        description=case.description,
        created_by_user_id=user_id or None,
        created_by_email=user_email or None,
        created_by_name=user_name or None,
    )

    db.add(db_case)
    db.commit()
    db.refresh(db_case)

    return {
        "success": True,
        "case": {
            "id": db_case.id,
            "name": db_case.name,
            "age": db_case.age,
            "gender": db_case.gender,
            "last_seen_location": db_case.last_seen_location,
            "last_seen_date": db_case.last_seen_date,
            "description": db_case.description,
            "created_at": db_case.created_at,
            "created_by_user_id": db_case.created_by_user_id,
            "created_by_email": db_case.created_by_email,
            "created_by_name": db_case.created_by_name,
            "status": "created",
            "reference_images": [],
            "reference_profile": None,
        },
    }


# =========================================================
# GET ALL CASES (PUBLIC USER PRIVACY VS INVESTIGATOR ACCESS)
# =========================================================

@router.get("")
def get_cases(
    db: Session = Depends(get_db),
    current_user: Optional[dict] = Depends(get_optional_user),
    x_investigator_key: Optional[str] = Header(None, alias="X-Investigator-Key"),
    x_user_id: Optional[str] = Header(None, alias="X-User-Id"),
    x_user_email: Optional[str] = Header(None, alias="X-User-Email"),
):
    """
    Return missing-person cases with RBAC privacy:
    - Investigators (ADMIN2026 key) can view ALL cases.
    - Public users can only see cases created by their own account.
    """
    is_investigator = is_investigator_clearance(current_user, x_investigator_key)

    if is_investigator:
        # Full platform clearance: view all cases
        db_cases = (
            db.query(MissingPersonCase)
            .order_by(MissingPersonCase.created_at.desc())
            .all()
        )
        viewer_mode = "investigator"
    else:
        # Public viewer mode: filter to creator's cases only
        user_id = (
            current_user.get("sub")
            or current_user.get("user_id")
            or x_user_id
            or ""
        ).strip() if current_user else (x_user_id or "").strip()

        user_email = (
            current_user.get("email")
            or x_user_email
            or ""
        ).strip().lower() if current_user else (x_user_email or "").strip().lower()

        conditions = []
        if user_id:
            conditions.append(MissingPersonCase.created_by_user_id == user_id)
        if user_email:
            conditions.append(func.lower(MissingPersonCase.created_by_email) == user_email)

        if conditions:
            db_cases = (
                db.query(MissingPersonCase)
                .filter(or_(*conditions))
                .order_by(MissingPersonCase.created_at.desc())
                .all()
            )
        else:
            db_cases = []

        viewer_mode = "public_owner_only"

    cases = []
    for case in db_cases:
        reference_directory = (
            Path("data")
            / "missing_persons"
            / str(case.id)
            / "references"
        )
        profile_path = reference_directory / "reference_profile.npz"

        reference_images = []
        if reference_directory.exists():
            reference_images = [
                str(path)
                for path in sorted(reference_directory.iterdir())
                if path.is_file() and path.suffix.lower() in {".jpg", ".jpeg", ".png", ".webp"}
            ]

        cases.append({
            "id": case.id,
            "name": case.name,
            "age": case.age,
            "gender": case.gender,
            "last_seen_location": case.last_seen_location,
            "last_seen_date": case.last_seen_date,
            "description": case.description,
            "created_at": case.created_at,
            "created_by_user_id": case.created_by_user_id,
            "created_by_email": case.created_by_email,
            "created_by_name": case.created_by_name,
            "status": "ready" if profile_path.exists() else "created",
            "reference_images": reference_images,
            "reference_profile": str(profile_path) if profile_path.exists() else None,
        })

    return {
        "success": True,
        "cases": cases,
        "viewer_mode": viewer_mode,
        "is_investigator": is_investigator,
        "total_count": len(cases),
    }


# =========================================================
# GET SINGLE CASE
# =========================================================

@router.get("/{case_id}")
def get_case(
    case_id: int,
    db: Session = Depends(get_db),
    current_user: Optional[dict] = Depends(get_optional_user),
    x_investigator_key: Optional[str] = Header(None, alias="X-Investigator-Key"),
    x_user_id: Optional[str] = Header(None, alias="X-User-Id"),
    x_user_email: Optional[str] = Header(None, alias="X-User-Email"),
):
    """
    Return one case from SQLite with access control:
    - Investigators can view any case.
    - Public users can only view cases created by their account.
    """
    case = db.query(MissingPersonCase).filter(MissingPersonCase.id == case_id).first()
    if case is None:
        raise HTTPException(status_code=404, detail="Case not found")

    is_investigator = is_investigator_clearance(current_user, x_investigator_key)
    if not is_investigator:
        user_id = (
            current_user.get("sub")
            or current_user.get("user_id")
            or x_user_id
            or ""
        ).strip() if current_user else (x_user_id or "").strip()

        user_email = (
            current_user.get("email")
            or x_user_email
            or ""
        ).strip().lower() if current_user else (x_user_email or "").strip().lower()

        is_owner = (
            (user_id and case.created_by_user_id == user_id) or
            (user_email and case.created_by_email and case.created_by_email.lower() == user_email)
        )
        if not is_owner:
            raise HTTPException(
                status_code=403,
                detail=(
                    "Access restricted: Public users can only view cases created by their account. "
                    "Valid Investigator Secret Key required to access all cases."
                ),
            )

    reference_directory = Path("data") / "missing_persons" / str(case.id) / "references"
    profile_path = reference_directory / "reference_profile.npz"

    reference_images = []
    if reference_directory.exists():
        reference_images = [
            str(path)
            for path in sorted(reference_directory.iterdir())
            if path.is_file() and path.suffix.lower() in {".jpg", ".jpeg", ".png", ".webp"}
        ]

    return {
        "success": True,
        "case": {
            "id": case.id,
            "name": case.name,
            "age": case.age,
            "gender": case.gender,
            "last_seen_location": case.last_seen_location,
            "last_seen_date": case.last_seen_date,
            "description": case.description,
            "created_at": case.created_at,
            "created_by_user_id": case.created_by_user_id,
            "created_by_email": case.created_by_email,
            "created_by_name": case.created_by_name,
            "status": "ready" if profile_path.exists() else "created",
            "reference_images": reference_images,
            "reference_profile": str(profile_path) if profile_path.exists() else None,
        },
    }

# =========================================================
# GET REFERENCE IMAGE
# =========================================================

@router.get(
    "/{case_id}/references/{filename}"
)
def get_reference_image(
    case_id: int,
    filename: str,
    db: Session = Depends(get_db),
    current_user: Optional[dict] = Depends(get_optional_user),
    x_investigator_key: Optional[str] = Header(None, alias="X-Investigator-Key"),
    x_user_id: Optional[str] = Header(None, alias="X-User-Id"),
    x_user_email: Optional[str] = Header(None, alias="X-User-Email"),
):
    """
    Return an actual reference image belonging
    to a specific missing-person case.
    RBAC: Only case owner or investigator can access.
    """

    # =====================================================
    # 1. CHECK CASE
    # =====================================================

    case = (
        db.query(
            MissingPersonCase
        )
        .filter(
            MissingPersonCase.id == case_id
        )
        .first()
    )

    if case is None:

        raise HTTPException(
            status_code=404,
            detail="Case not found",
        )

    is_investigator = is_investigator_clearance(current_user, x_investigator_key)
    if not is_investigator:
        user_id = (
            current_user.get("sub")
            or current_user.get("user_id")
            or x_user_id
            or ""
        ).strip() if current_user else (x_user_id or "").strip()

        user_email = (
            current_user.get("email")
            or x_user_email
            or ""
        ).strip().lower() if current_user else (x_user_email or "").strip().lower()

        is_owner = (
            (user_id and case.created_by_user_id == user_id) or
            (user_email and case.created_by_email and case.created_by_email.lower() == user_email)
        )
        if not is_owner:
            raise HTTPException(
                status_code=403,
                detail="Access restricted: Public users can only view reference images for cases created by their account.",
            )

    # =====================================================
    # 2. SANITIZE FILENAME
    # =====================================================

    safe_filename = Path(
        filename
    ).name

    # =====================================================
    # 3. REFERENCE DIRECTORY
    # =====================================================

    reference_directory = (
        Path("data")
        / "missing_persons"
        / str(case_id)
        / "references"
    )

    image_path = (
        reference_directory
        / safe_filename
    )

    # =====================================================
    # 4. SECURITY CHECK
    # =====================================================

    try:

        image_path.resolve().relative_to(
            reference_directory.resolve()
        )

    except ValueError:

        raise HTTPException(
            status_code=403,
            detail="Invalid file path",
        )

    # =====================================================
    # 5. CHECK FILE
    # =====================================================

    if not image_path.exists():

        raise HTTPException(
            status_code=404,
            detail="Reference image not found",
        )

    if not image_path.is_file():

        raise HTTPException(
            status_code=404,
            detail="Reference image not found",
        )

    # =====================================================
    # 6. VALIDATE IMAGE EXTENSION
    # =====================================================

    allowed_extensions = {
        ".jpg",
        ".jpeg",
        ".png",
        ".webp",
    }

    if (
        image_path.suffix.lower()
        not in allowed_extensions
    ):

        raise HTTPException(
            status_code=400,
            detail="Invalid reference image type",
        )

    # =====================================================
    # 7. RETURN IMAGE
    # =====================================================

    return FileResponse(
        path=image_path
    )











# =========================================================
# UPLOAD REFERENCE IMAGES
# =========================================================

@router.post(
    "/{case_id}/references"
)
async def upload_reference_images(

    case_id: int,

    files: list[
        UploadFile
    ] = File(
        ...,
        description=(
            "Upload one or more "
            "reference images"
        ),
    ),

    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user),
    x_investigator_key: Optional[str] = Header(None, alias="X-Investigator-Key"),
    x_user_id: Optional[str] = Header(None, alias="X-User-Id"),
    x_user_email: Optional[str] = Header(None, alias="X-User-Email"),
):
    """
    Upload reference images for a
    database-backed missing-person case.
    RBAC: Only case owner or investigator can upload.
    """

    # =====================================================
    # 1. FIND CASE
    # =====================================================

    case = (
        db.query(
            MissingPersonCase
        )
        .filter(
            MissingPersonCase.id
            == case_id
        )
        .first()
    )

    if case is None:

        raise HTTPException(
            status_code=404,
            detail="Case not found",
        )

    is_investigator = is_investigator_clearance(current_user, x_investigator_key)
    if not is_investigator:
        user_id = (
            current_user.get("sub")
            or current_user.get("user_id")
            or x_user_id
            or ""
        ).strip()
        user_email = (
            current_user.get("email")
            or x_user_email
            or ""
        ).strip().lower()

        is_owner = (
            (user_id and case.created_by_user_id == user_id) or
            (user_email and case.created_by_email and case.created_by_email.lower() == user_email)
        )
        if not is_owner:
            raise HTTPException(
                status_code=403,
                detail="Access restricted: You cannot modify or upload photos to cases created by someone else.",
            )

    # =====================================================
    # 2. VALIDATE FILES
    # =====================================================

    if not files:

        raise HTTPException(
            status_code=400,
            detail=(
                "No reference images provided"
            ),
        )

    # =====================================================
    # 3. REFERENCE DIRECTORY
    # =====================================================

    reference_directory = (
        Path("data")
        / "missing_persons"
        / str(case_id)
        / "references"
    )

    reference_directory.mkdir(
        parents=True,
        exist_ok=True,
    )

    # =====================================================
    # 4. ALLOWED TYPES
    # =====================================================

    allowed_extensions = {

        ".jpg",

        ".jpeg",

        ".png",

        ".webp",
    }

    saved_files = []

    # =====================================================
    # 5. SAVE FILES
    # =====================================================

    for file in files:

        if not file.filename:
            continue

        original_name = (
            Path(
                file.filename
            ).name
        )

        extension = (
            Path(
                original_name
            )
            .suffix
            .lower()
        )

        if extension not in allowed_extensions:

            raise HTTPException(
                status_code=400,
                detail=(
                    "Unsupported image type: "
                    f"{original_name}"
                ),
            )

        output_path = (
            reference_directory
            / original_name
        )

        # -------------------------------------------------
        # Avoid overwrite
        # -------------------------------------------------

        if output_path.exists():

            stem = output_path.stem

            suffix = output_path.suffix

            counter = 1

            while output_path.exists():

                output_path = (
                    reference_directory
                    / (
                        f"{stem}_"
                        f"{counter}"
                        f"{suffix}"
                    )
                )

                counter += 1

        # -------------------------------------------------
        # Write file
        # -------------------------------------------------

        try:

            with output_path.open(
                "wb"
            ) as buffer:

                shutil.copyfileobj(
                    file.file,
                    buffer,
                )

        finally:

            await file.close()

        saved_files.append(
            str(output_path)
        )

    # =====================================================
    # 6. MAKE SURE FILES EXIST
    # =====================================================

    if not saved_files:

        raise HTTPException(
            status_code=400,
            detail=(
                "No valid reference images "
                "were uploaded"
            ),
        )

    # =====================================================
    # 7. BUILD PROFILE
    # =====================================================

    try:

        print()
        print("=" * 60)

        print(
            "BUILDING REFERENCE PROFILE"
        )

        print("=" * 60)

        print(
            f"Case ID: {case_id}"
        )

        print(
            f"Case: {case.name}"
        )

        print(
            f"Reference directory: "
            f"{reference_directory}"
        )

        reference_profile = (
            build_reference_profile(
                reference_directory
            )
        )

        # -------------------------------------------------
        # Save profile
        # -------------------------------------------------

        profile_path = (
            reference_directory
            / "reference_profile.npz"
        )

        save_reference_profile(
            reference_profile,
            profile_path,
        )

        print(
            "REFERENCE PROFILE READY"
        )

        print(
            f"Successful images: "
            f"{len(reference_profile['successful_images'])}"
        )

        print(
            f"Failed images: "
            f"{len(reference_profile['failed_images'])}"
        )

        print(
            f"Profile: {profile_path}"
        )

        print("=" * 60)

    except Exception as error:

        raise HTTPException(
            status_code=400,
            detail=(
                "Reference profile "
                "could not be built: "
                f"{error}"
            ),
        )

    # =====================================================
    # 8. RESPONSE
    # =====================================================

    return {

        "success": True,

        "case_id": case_id,

        "case_name": case.name,

        "reference_images":
            saved_files,

        "count":
            len(saved_files),

        "status":
            "ready",

        "reference_profile":
            str(profile_path),

        "reference_profile_info": {

            "total_images":
                reference_profile[
                    "total_images"
                ],

            "successful_images":
                reference_profile[
                    "successful_images"
                ],

            "failed_images":
                reference_profile[
                    "failed_images"
                ],
        },
    }


# =========================================================
# RBAC PROTECTED: INVESTIGATION INTELLIGENCE REPORT
# =========================================================

@router.get("/{case_id}/report")
def get_case_report(
    case_id: int,
    db: Session = Depends(get_db),
    current_user: dict = Depends(require_authorized_user),
):
    """
    Generate and return a formal investigative intelligence report
    for a missing person case.
    RBAC Protected: Restricted to Authorized Personnel.
    """
    case = db.query(MissingPersonCase).filter(MissingPersonCase.id == case_id).first()
    if case is None:
        raise HTTPException(status_code=404, detail="Case not found")

    analyses = (
        db.query(CCTVAnalysis)
        .filter(CCTVAnalysis.case_id == case_id)
        .order_by(CCTVAnalysis.created_at.desc())
        .all()
    )

    total_analyses = len(analyses)
    total_sightings = sum(a.confirmed_sightings or 0 for a in analyses)
    total_matches = sum(a.potential_matches or 0 for a in analyses)
    highest_confidence = max((a.best_similarity or 0.0 for a in analyses), default=0.0)

    # Reference profile check
    reference_directory = Path("data") / "missing_persons" / str(case_id) / "references"
    ref_images_count = len(list(reference_directory.glob("*.*"))) if reference_directory.exists() else 0

    return {
        "success": True,
        "report_id": f"IR-{case_id:04d}-{datetime.utcnow().strftime('%Y%m%d%H%M')}",
        "generated_at": datetime.utcnow().isoformat(),
        "classification": "CONFIDENTIAL // LAW ENFORCEMENT & INVESTIGATOR USE ONLY",
        "officer": current_user.get("email") or current_user.get("sub") or "Authorized Investigator",
        "clearance_level": "LEVEL 2 - INVESTIGATOR",
        "case": {
            "id": case.id,
            "name": case.name,
            "age": case.age,
            "gender": case.gender,
            "last_seen_location": case.last_seen_location,
            "last_seen_date": case.last_seen_date,
            "description": case.description,
            "created_at": case.created_at.isoformat() if case.created_at else None,
            "reference_images_count": ref_images_count,
        },
        "intelligence_metrics": {
            "total_cctv_feeds_analyzed": total_analyses,
            "total_confirmed_sightings": total_sightings,
            "total_potential_face_matches": total_matches,
            "highest_similarity_confidence": round(highest_confidence, 4),
            "investigation_status": "HIGH CONFIDENCE SIGHTINGS" if total_sightings > 0 else ("AI PROFILE READY" if ref_images_count > 0 else "PENDING REFERENCES"),
        },
        "cctv_analyses": [
            {
                "analysis_id": a.analysis_id,
                "video_id": a.video_id,
                "status": a.status,
                "confirmed_sightings": a.confirmed_sightings,
                "potential_matches": a.potential_matches,
                "best_similarity": a.best_similarity,
                "created_at": a.created_at.isoformat() if a.created_at else None,
            }
            for a in analyses
        ]
    }