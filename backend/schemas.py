"""
Pydantic schemas for request/response validation.
"""

from datetime import datetime
from typing import Dict, List, Optional
from pydantic import BaseModel, EmailStr, Field, field_validator
import re


# ═══════════════════════════════════════════════════════════════════════════════
# Auth Schemas
# ═══════════════════════════════════════════════════════════════════════════════


class RegisterRequest(BaseModel):
    """User registration request."""

    name: str = Field(..., min_length=1, max_length=255)
    email: EmailStr
    password: str = Field(..., min_length=8, max_length=128)
    confirm_password: str

    @field_validator("password")
    @classmethod
    def validate_password_strength(cls, v: str) -> str:
        if not re.search(r"[a-zA-Z]", v):
            raise ValueError("Password must contain at least one letter")
        if not re.search(r"\d", v):
            raise ValueError("Password must contain at least one number")
        return v

    @field_validator("confirm_password")
    @classmethod
    def passwords_match(cls, v: str, info) -> str:
        password = info.data.get("password")
        if password and v != password:
            raise ValueError("Passwords do not match")
        return v


class ProfileResponse(BaseModel):
    """User profile response."""

    id: int
    name: str
    email: str
    role: str
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class LoginRequest(BaseModel):
    """User login request."""

    email: EmailStr
    password: str


class TokenResponse(BaseModel):
    """JWT token pair response."""

    access_token: str
    refresh_token: str
    token_type: str = "bearer"
    user: Optional[ProfileResponse] = None


class RefreshRequest(BaseModel):
    """Token refresh request."""

    refresh_token: str


class LogoutRequest(BaseModel):
    """Logout request — revoke refresh token."""

    refresh_token: str


class ProfileUpdateRequest(BaseModel):
    """Update user profile."""

    name: Optional[str] = Field(None, min_length=1, max_length=255)
    email: Optional[EmailStr] = None


class PasswordChangeRequest(BaseModel):
    """Change user password."""

    current_password: str
    new_password: str = Field(..., min_length=8, max_length=128)

    @field_validator("new_password")
    @classmethod
    def validate_password_strength(cls, v: str) -> str:
        if not re.search(r"[a-zA-Z]", v):
            raise ValueError("New password must contain at least one letter")
        if not re.search(r"\d", v):
            raise ValueError("New password must contain at least one number")
        return v


# ═══════════════════════════════════════════════════════════════════════════════
# Scan / Prediction Schemas
# ═══════════════════════════════════════════════════════════════════════════════


class PredictionResponse(BaseModel):
    """Full prediction result returned after image upload."""

    scan_id: int
    prediction: str
    confidence: float
    probabilities: Dict[str, float]
    severity_note: str
    original_image_url: str
    heatmap_url: str
    created_at: datetime


class ScanSummary(BaseModel):
    """Lightweight scan summary for listing endpoints."""

    id: int
    prediction: str
    confidence: float
    original_image_url: str
    created_at: datetime

    model_config = {"from_attributes": True}


class ScanDetail(BaseModel):
    """Full scan detail."""

    id: int
    prediction: str
    confidence: float
    probabilities: Dict[str, float]
    severity_note: str
    original_image_url: str
    heatmap_url: str
    created_at: datetime


class PaginatedScans(BaseModel):
    """Paginated scan list."""

    items: List[ScanSummary]
    total: int
    page: int
    per_page: int
    pages: int


# ═══════════════════════════════════════════════════════════════════════════════
# Admin Schemas
# ═══════════════════════════════════════════════════════════════════════════════


class AdminStats(BaseModel):
    """Admin dashboard statistics."""

    total_users: int
    total_scans: int
    scans_today: int
    scans_this_week: int
    dr_detected_count: int
    no_dr_count: int
    dr_percentage: float


class AdminUserSummary(BaseModel):
    """User info for admin user listing."""

    id: int
    name: str
    email: str
    role: str
    scan_count: int
    created_at: datetime

    model_config = {"from_attributes": True}


class PaginatedUsers(BaseModel):
    """Paginated user list for admin."""

    items: List[AdminUserSummary]
    total: int
    page: int
    per_page: int
    pages: int


class AdminScanSummary(BaseModel):
    """Scan summary for admin listing (includes user info)."""

    id: int
    user_id: int
    user_email: str
    prediction: str
    confidence: float
    original_image_url: str
    created_at: datetime


class PaginatedAdminScans(BaseModel):
    """Paginated admin scan list."""

    items: List[AdminScanSummary]
    total: int
    page: int
    per_page: int
    pages: int


# ═══════════════════════════════════════════════════════════════════════════════
# Generic
# ═══════════════════════════════════════════════════════════════════════════════


class MessageResponse(BaseModel):
    """Generic success message."""

    message: str
