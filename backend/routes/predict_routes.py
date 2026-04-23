"""
Prediction and scan-history routes.

POST /api/predict  — upload image, run DR prediction + Grad-CAM
GET  /api/scans    — list user's past scans (paginated)
GET  /api/scans/id — single scan detail
DELETE /api/scans/id — delete a scan and its image files
"""

import json
import math
import os
import uuid
from datetime import datetime

from fastapi import APIRouter, Depends, File, HTTPException, Request, UploadFile, status
from sqlalchemy.orm import Session

from backend.config import settings
from backend.dependencies import get_current_user, get_db, predict_rate_limiter
from backend.models import Scan, User
from backend.schemas import (
    PaginatedScans,
    PredictionResponse,
    ScanDetail,
    ScanSummary,
)

router = APIRouter(tags=["Predictions & Scans"])

# Allowed MIME types for upload
ALLOWED_CONTENT_TYPES = {
    "image/jpeg",
    "image/png",
    "image/tiff",
}
ALLOWED_EXTENSIONS = {".jpg", ".jpeg", ".png", ".tif", ".tiff"}


def _image_url(filename: str) -> str:
    """Build the public URL for an uploaded image."""
    return f"/api/uploads/{filename}"


# ── POST /api/predict ─────────────────────────────────────────────────────────


@router.post("/api/predict", response_model=PredictionResponse, status_code=status.HTTP_201_CREATED)
async def predict(
    request: Request,
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Upload a retinal fundus image for diabetic retinopathy prediction.

    Returns the classification result, Grad-CAM heatmap, and scan record.
    """
    # ── Rate limit ────────────────────────────────────────────────────────
    predict_rate_limiter.check(current_user.id)

    # ── Validate file type ────────────────────────────────────────────────
    if file.content_type and file.content_type not in ALLOWED_CONTENT_TYPES:
        # Also check by extension as a fallback
        ext = os.path.splitext(file.filename or "")[1].lower()
        if ext not in ALLOWED_EXTENSIONS:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid file type. Allowed: JPEG, PNG, TIFF",
            )

    # ── Read file bytes ───────────────────────────────────────────────────
    image_bytes = await file.read()

    # ── Validate file size ────────────────────────────────────────────────
    max_bytes = settings.MAX_UPLOAD_SIZE_MB * 1024 * 1024
    if len(image_bytes) > max_bytes:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"File too large. Maximum size: {settings.MAX_UPLOAD_SIZE_MB}MB",
        )

    if len(image_bytes) == 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Empty file uploaded",
        )

    # ── Run ML prediction ─────────────────────────────────────────────────
    model = request.app.state.model
    try:
        result = model.predict(image_bytes)
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=f"Prediction failed: {str(e)}",
        )

    # ── Generate Grad-CAM heatmap ─────────────────────────────────────────
    try:
        from ml.grad_cam import generate_heatmap
        heatmap_bytes = generate_heatmap(image_bytes)
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=f"Heatmap generation failed: {str(e)}",
        )

    # ── Save images to disk ───────────────────────────────────────────────
    file_uuid = str(uuid.uuid4())

    # Determine original file extension
    ext = os.path.splitext(file.filename or "")[1].lower()
    if ext not in ALLOWED_EXTENSIONS:
        ext = ".png"

    original_filename = f"{file_uuid}-original{ext}"
    heatmap_filename = f"{file_uuid}-heatmap.png"

    original_path = os.path.join(settings.UPLOAD_DIR, original_filename)
    heatmap_path = os.path.join(settings.UPLOAD_DIR, heatmap_filename)

    # Ensure upload directory exists
    os.makedirs(settings.UPLOAD_DIR, exist_ok=True)

    with open(original_path, "wb") as f:
        f.write(image_bytes)

    with open(heatmap_path, "wb") as f:
        f.write(heatmap_bytes)

    # ── Save scan record ──────────────────────────────────────────────────
    scan = Scan(
        user_id=current_user.id,
        original_image_path=original_filename,
        heatmap_image_path=heatmap_filename,
        prediction=result["prediction"],
        confidence=result["confidence"],
        probabilities_json=json.dumps(result["probabilities"]),
        severity_note=result["severity_note"],
    )
    db.add(scan)
    db.commit()
    db.refresh(scan)

    return PredictionResponse(
        scan_id=scan.id,
        prediction=scan.prediction,
        confidence=scan.confidence,
        probabilities=result["probabilities"],
        severity_note=scan.severity_note,
        original_image_url=_image_url(original_filename),
        heatmap_url=_image_url(heatmap_filename),
        created_at=scan.created_at,
    )


# ── GET /api/scans ────────────────────────────────────────────────────────────


@router.get("/api/scans", response_model=PaginatedScans)
def list_scans(
    page: int = 1,
    per_page: int = 10,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """List the current user's past scans (paginated)."""

    if page < 1:
        page = 1
    if per_page < 1 or per_page > 100:
        per_page = 10

    query = db.query(Scan).filter(Scan.user_id == current_user.id)
    total = query.count()
    pages = max(1, math.ceil(total / per_page))

    scans = (
        query.order_by(Scan.created_at.desc())
        .offset((page - 1) * per_page)
        .limit(per_page)
        .all()
    )

    items = [
        ScanSummary(
            id=s.id,
            prediction=s.prediction,
            confidence=s.confidence,
            original_image_url=_image_url(s.original_image_path),
            created_at=s.created_at,
        )
        for s in scans
    ]

    return PaginatedScans(
        items=items,
        total=total,
        page=page,
        per_page=per_page,
        pages=pages,
    )


# ── GET /api/scans/{scan_id} ─────────────────────────────────────────────────


@router.get("/api/scans/{scan_id}", response_model=ScanDetail)
def get_scan(
    scan_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get full details of a single scan (user's own only)."""

    scan = (
        db.query(Scan)
        .filter(Scan.id == scan_id, Scan.user_id == current_user.id)
        .first()
    )
    if not scan:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Scan not found",
        )

    return ScanDetail(
        id=scan.id,
        prediction=scan.prediction,
        confidence=scan.confidence,
        probabilities=json.loads(scan.probabilities_json),
        severity_note=scan.severity_note,
        original_image_url=_image_url(scan.original_image_path),
        heatmap_url=_image_url(scan.heatmap_image_path),
        created_at=scan.created_at,
    )


# ── DELETE /api/scans/{scan_id} ──────────────────────────────────────────────


@router.delete("/api/scans/{scan_id}", response_model=dict)
def delete_scan(
    scan_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Delete a scan and its associated image files (user's own only)."""

    scan = (
        db.query(Scan)
        .filter(Scan.id == scan_id, Scan.user_id == current_user.id)
        .first()
    )
    if not scan:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Scan not found",
        )

    # Delete image files from disk
    for filename in [scan.original_image_path, scan.heatmap_image_path]:
        filepath = os.path.join(settings.UPLOAD_DIR, filename)
        if os.path.exists(filepath):
            try:
                os.remove(filepath)
            except OSError:
                pass  # Non-critical — log in production

    db.delete(scan)
    db.commit()

    return {"detail": "Scan deleted successfully"}
