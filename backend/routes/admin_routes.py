"""
Admin-only routes: dashboard stats, user management, scan browsing.

All endpoints require admin role.
"""

import math
from datetime import datetime, timedelta, timezone
from typing import Optional

from fastapi import APIRouter, Depends, Query
from sqlalchemy import func
from sqlalchemy.orm import Session

from backend.dependencies import get_db, require_admin
from backend.models import Scan, User
from backend.schemas import (
    AdminScanSummary,
    AdminStats,
    AdminUserSummary,
    PaginatedAdminScans,
    PaginatedUsers,
)

router = APIRouter(prefix="/api/admin", tags=["Admin"], dependencies=[Depends(require_admin)])


def _image_url(filename: str) -> str:
    return f"/api/uploads/{filename}"


# ── GET /api/admin/stats ──────────────────────────────────────────────────────


@router.get("/stats", response_model=AdminStats)
def admin_stats(db: Session = Depends(get_db)):
    """Dashboard statistics for the admin panel."""

    now = datetime.now(timezone.utc)
    today_start = now.replace(hour=0, minute=0, second=0, microsecond=0)
    week_start = today_start - timedelta(days=today_start.weekday())

    total_users = db.query(func.count(User.id)).scalar() or 0
    total_scans = db.query(func.count(Scan.id)).scalar() or 0

    scans_today = (
        db.query(func.count(Scan.id))
        .filter(Scan.created_at >= today_start)
        .scalar()
        or 0
    )
    scans_this_week = (
        db.query(func.count(Scan.id))
        .filter(Scan.created_at >= week_start)
        .scalar()
        or 0
    )

    dr_detected_count = (
        db.query(func.count(Scan.id))
        .filter(Scan.prediction == "DR")
        .scalar()
        or 0
    )
    no_dr_count = (
        db.query(func.count(Scan.id))
        .filter(Scan.prediction == "No_DR")
        .scalar()
        or 0
    )

    dr_percentage = (
        round((dr_detected_count / total_scans) * 100, 2) if total_scans > 0 else 0.0
    )

    return AdminStats(
        total_users=total_users,
        total_scans=total_scans,
        scans_today=scans_today,
        scans_this_week=scans_this_week,
        dr_detected_count=dr_detected_count,
        no_dr_count=no_dr_count,
        dr_percentage=dr_percentage,
    )


# ── GET /api/admin/users ──────────────────────────────────────────────────────


@router.get("/users", response_model=PaginatedUsers)
def admin_users(
    page: int = Query(1, ge=1),
    per_page: int = Query(10, ge=1, le=100),
    db: Session = Depends(get_db),
):
    """Paginated user list with scan counts."""

    total = db.query(func.count(User.id)).scalar() or 0
    pages = max(1, math.ceil(total / per_page))

    users = (
        db.query(User)
        .order_by(User.created_at.desc())
        .offset((page - 1) * per_page)
        .limit(per_page)
        .all()
    )

    items = []
    for u in users:
        scan_count = db.query(func.count(Scan.id)).filter(Scan.user_id == u.id).scalar() or 0
        items.append(
            AdminUserSummary(
                id=u.id,
                name=u.name,
                email=u.email,
                role=u.role,
                scan_count=scan_count,
                created_at=u.created_at,
            )
        )

    return PaginatedUsers(
        items=items,
        total=total,
        page=page,
        per_page=per_page,
        pages=pages,
    )


# ── GET /api/admin/scans ─────────────────────────────────────────────────────


@router.get("/scans", response_model=PaginatedAdminScans)
def admin_scans(
    page: int = Query(1, ge=1),
    per_page: int = Query(10, ge=1, le=100),
    prediction: Optional[str] = Query(None, description="Filter by prediction: DR or No_DR"),
    date_from: Optional[str] = Query(None, description="Filter scans from this date (ISO format)"),
    date_to: Optional[str] = Query(None, description="Filter scans up to this date (ISO format)"),
    db: Session = Depends(get_db),
):
    """All scans, filterable by prediction and date range."""

    query = db.query(Scan)

    # Apply filters
    if prediction:
        query = query.filter(Scan.prediction == prediction)

    if date_from:
        try:
            dt_from = datetime.fromisoformat(date_from)
            query = query.filter(Scan.created_at >= dt_from)
        except ValueError:
            pass  # Ignore invalid date format

    if date_to:
        try:
            dt_to = datetime.fromisoformat(date_to)
            query = query.filter(Scan.created_at <= dt_to)
        except ValueError:
            pass  # Ignore invalid date format

    total = query.count()
    pages = max(1, math.ceil(total / per_page))

    scans = (
        query.order_by(Scan.created_at.desc())
        .offset((page - 1) * per_page)
        .limit(per_page)
        .all()
    )

    items = []
    for s in scans:
        user = db.query(User).filter(User.id == s.user_id).first()
        items.append(
            AdminScanSummary(
                id=s.id,
                user_id=s.user_id,
                user_email=user.email if user else "unknown",
                prediction=s.prediction,
                confidence=s.confidence,
                original_image_url=_image_url(s.original_image_path),
                created_at=s.created_at,
            )
        )

    return PaginatedAdminScans(
        items=items,
        total=total,
        page=page,
        per_page=per_page,
        pages=pages,
    )
