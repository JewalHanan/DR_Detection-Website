"""
API tests using FastAPI TestClient.

Tests cover:
  - User registration, login, profile CRUD
  - Predict endpoint with a dummy image
  - Scan history (list, detail, delete)
  - Auth guards (401 for unauthenticated)
  - Admin guards (403 for non-admin)

The ML model is mocked to avoid requiring TensorFlow/GPU during testing.
"""

import io
import json
import os
import sys
from unittest.mock import MagicMock, patch

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

# ── Test Database Setup ───────────────────────────────────────────────────────

# Use an in-memory SQLite database for tests
TEST_DATABASE_URL = "sqlite:///./test_dr_detection.db"

# Patch settings before importing app
os.environ["DATABASE_URL"] = TEST_DATABASE_URL
os.environ["SECRET_KEY"] = "test-secret-key-for-testing-only-do-not-use-in-production"
os.environ["UPLOAD_DIR"] = os.path.join(os.path.dirname(__file__), "test_uploads")


# ── Mock the ML model before importing the app ──────────────────────────────

def _mock_predict(image_bytes):
    """Mock prediction result."""
    return {
        "prediction": "DR",
        "confidence": 0.9521,
        "probabilities": {"DR": 0.9521, "No_DR": 0.0479},
        "severity_note": "Signs of diabetic retinopathy detected.",
    }


def _mock_heatmap(image_bytes, **kwargs):
    """Mock heatmap — return a minimal valid PNG."""
    # 1x1 pixel red PNG
    import struct
    import zlib

    def create_minimal_png():
        # PNG signature
        signature = b"\x89PNG\r\n\x1a\n"

        # IHDR chunk
        width = 1
        height = 1
        bit_depth = 8
        color_type = 2  # RGB
        ihdr_data = struct.pack(">IIBBBBB", width, height, bit_depth, color_type, 0, 0, 0)
        ihdr_crc = zlib.crc32(b"IHDR" + ihdr_data)
        ihdr_chunk = struct.pack(">I", 13) + b"IHDR" + ihdr_data + struct.pack(">I", ihdr_crc & 0xFFFFFFFF)

        # IDAT chunk (1 pixel: filter byte 0 + RGB)
        raw_data = b"\x00\xff\x00\x00"  # filter=None, R=255, G=0, B=0
        compressed = zlib.compress(raw_data)
        idat_crc = zlib.crc32(b"IDAT" + compressed)
        idat_chunk = struct.pack(">I", len(compressed)) + b"IDAT" + compressed + struct.pack(">I", idat_crc & 0xFFFFFFFF)

        # IEND chunk
        iend_crc = zlib.crc32(b"IEND")
        iend_chunk = struct.pack(">I", 0) + b"IEND" + struct.pack(">I", iend_crc & 0xFFFFFFFF)

        return signature + ihdr_chunk + idat_chunk + iend_chunk

    return create_minimal_png()


# ── Import app with mocked model ─────────────────────────────────────────────

# We need to patch the model loading in the lifespan
from backend.database import Base, engine
from backend.dependencies import get_db
from backend.main import app

# Create test database tables
Base.metadata.create_all(bind=engine)

# Create test upload directory
os.makedirs(os.environ["UPLOAD_DIR"], exist_ok=True)

# Set a mock model on app state
mock_model = MagicMock()
mock_model.predict = _mock_predict
app.state.model = mock_model

client = TestClient(app)


# ═══════════════════════════════════════════════════════════════════════════════
# Fixtures
# ═══════════════════════════════════════════════════════════════════════════════


@pytest.fixture(autouse=True)
def clean_db():
    """Reset DB tables before each test."""
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    yield
    Base.metadata.drop_all(bind=engine)


def _register_user(
    name="Test User",
    email="test@example.com",
    password="TestPass123",
):
    """Helper: register a user and return the response."""
    return client.post(
        "/api/auth/register",
        json={
            "name": name,
            "email": email,
            "password": password,
            "confirm_password": password,
        },
    )


def _login_user(email="test@example.com", password="TestPass123"):
    """Helper: login and return the response."""
    return client.post(
        "/api/auth/login",
        json={"email": email, "password": password},
    )


def _auth_header(access_token: str) -> dict:
    """Helper: build Authorization header."""
    return {"Authorization": f"Bearer {access_token}"}


def _create_dummy_image():
    """Create a minimal JPEG-like file for upload testing."""
    # Create a simple valid JPEG using Pillow if available, else raw bytes
    try:
        from PIL import Image
        img = Image.new("RGB", (224, 224), color=(128, 64, 32))
        buf = io.BytesIO()
        img.save(buf, format="JPEG")
        buf.seek(0)
        return buf
    except ImportError:
        # Fallback: minimal JPEG header (not fully valid but enough for size check)
        return io.BytesIO(b"\xff\xd8\xff\xe0" + b"\x00" * 100 + b"\xff\xd9")


def _make_admin(email="test@example.com"):
    """Helper: promote a user to admin directly in the DB."""
    from backend.models import User

    Session = sessionmaker(bind=engine)
    db = Session()
    user = db.query(User).filter(User.email == email).first()
    if user:
        user.role = "admin"
        db.commit()
    db.close()


# ═══════════════════════════════════════════════════════════════════════════════
# Auth Tests
# ═══════════════════════════════════════════════════════════════════════════════


class TestRegistration:
    def test_register_success(self):
        resp = _register_user()
        assert resp.status_code == 201
        data = resp.json()
        assert "access_token" in data
        assert "refresh_token" in data
        assert data["token_type"] == "bearer"

    def test_register_duplicate_email(self):
        _register_user()
        resp = _register_user()
        assert resp.status_code == 409
        assert "already exists" in resp.json()["detail"]

    def test_register_password_mismatch(self):
        resp = client.post(
            "/api/auth/register",
            json={
                "name": "Test",
                "email": "test@example.com",
                "password": "TestPass123",
                "confirm_password": "DifferentPass123",
            },
        )
        assert resp.status_code == 422

    def test_register_weak_password_no_number(self):
        resp = client.post(
            "/api/auth/register",
            json={
                "name": "Test",
                "email": "test@example.com",
                "password": "NoNumberHere",
                "confirm_password": "NoNumberHere",
            },
        )
        assert resp.status_code == 422

    def test_register_weak_password_no_letter(self):
        resp = client.post(
            "/api/auth/register",
            json={
                "name": "Test",
                "email": "test@example.com",
                "password": "12345678",
                "confirm_password": "12345678",
            },
        )
        assert resp.status_code == 422

    def test_register_short_password(self):
        resp = client.post(
            "/api/auth/register",
            json={
                "name": "Test",
                "email": "test@example.com",
                "password": "Ab1",
                "confirm_password": "Ab1",
            },
        )
        assert resp.status_code == 422


class TestLogin:
    def test_login_success(self):
        _register_user()
        resp = _login_user()
        assert resp.status_code == 200
        data = resp.json()
        assert "access_token" in data
        assert "refresh_token" in data

    def test_login_wrong_password(self):
        _register_user()
        resp = _login_user(password="WrongPass123")
        assert resp.status_code == 401

    def test_login_nonexistent_email(self):
        resp = _login_user(email="nobody@example.com")
        assert resp.status_code == 401


class TestProfile:
    def test_get_profile(self):
        reg = _register_user()
        token = reg.json()["access_token"]

        resp = client.get("/api/auth/profile", headers=_auth_header(token))
        assert resp.status_code == 200
        data = resp.json()
        assert data["email"] == "test@example.com"
        assert data["name"] == "Test User"
        assert data["role"] == "user"

    def test_update_profile_name(self):
        reg = _register_user()
        token = reg.json()["access_token"]

        resp = client.put(
            "/api/auth/profile",
            headers=_auth_header(token),
            json={"name": "Updated Name"},
        )
        assert resp.status_code == 200
        assert resp.json()["name"] == "Updated Name"

    def test_update_profile_email(self):
        reg = _register_user()
        token = reg.json()["access_token"]

        resp = client.put(
            "/api/auth/profile",
            headers=_auth_header(token),
            json={"email": "newemail@example.com"},
        )
        assert resp.status_code == 200
        assert resp.json()["email"] == "newemail@example.com"

    def test_change_password(self):
        reg = _register_user()
        token = reg.json()["access_token"]

        resp = client.put(
            "/api/auth/password",
            headers=_auth_header(token),
            json={
                "current_password": "TestPass123",
                "new_password": "NewPass456",
            },
        )
        assert resp.status_code == 200

        # Verify old password no longer works
        resp = _login_user(password="TestPass123")
        assert resp.status_code == 401

        # Verify new password works
        resp = _login_user(password="NewPass456")
        assert resp.status_code == 200

    def test_change_password_wrong_current(self):
        reg = _register_user()
        token = reg.json()["access_token"]

        resp = client.put(
            "/api/auth/password",
            headers=_auth_header(token),
            json={
                "current_password": "WrongPass123",
                "new_password": "NewPass456",
            },
        )
        assert resp.status_code == 400


class TestTokenRefresh:
    def test_refresh_token(self):
        reg = _register_user()
        refresh_token = reg.json()["refresh_token"]

        resp = client.post(
            "/api/auth/refresh",
            json={"refresh_token": refresh_token},
        )
        assert resp.status_code == 200
        data = resp.json()
        assert "access_token" in data
        assert "refresh_token" in data

    def test_refresh_with_invalid_token(self):
        resp = client.post(
            "/api/auth/refresh",
            json={"refresh_token": "invalid-token"},
        )
        assert resp.status_code == 401


class TestLogout:
    def test_logout(self):
        reg = _register_user()
        tokens = reg.json()
        access = tokens["access_token"]
        refresh = tokens["refresh_token"]

        resp = client.post(
            "/api/auth/logout",
            headers=_auth_header(access),
            json={"refresh_token": refresh},
        )
        assert resp.status_code == 200

        # Refresh token should now be revoked
        resp = client.post(
            "/api/auth/refresh",
            json={"refresh_token": refresh},
        )
        assert resp.status_code == 401


# ═══════════════════════════════════════════════════════════════════════════════
# Auth Guard Tests
# ═══════════════════════════════════════════════════════════════════════════════


class TestAuthGuards:
    def test_profile_requires_auth(self):
        resp = client.get("/api/auth/profile")
        assert resp.status_code in (401, 403)

    def test_scans_requires_auth(self):
        resp = client.get("/api/scans")
        assert resp.status_code in (401, 403)

    def test_predict_requires_auth(self):
        resp = client.post("/api/predict")
        assert resp.status_code in (401, 403, 422)  # 422 if file validation fires first

    def test_invalid_token(self):
        resp = client.get(
            "/api/auth/profile",
            headers=_auth_header("invalid-jwt-token"),
        )
        assert resp.status_code == 401


# ═══════════════════════════════════════════════════════════════════════════════
# Prediction Tests
# ═══════════════════════════════════════════════════════════════════════════════


class TestPrediction:
    @patch("ml.grad_cam.generate_heatmap", side_effect=_mock_heatmap)
    def test_predict_success(self, mock_hm):
        reg = _register_user()
        token = reg.json()["access_token"]

        image = _create_dummy_image()
        resp = client.post(
            "/api/predict",
            headers=_auth_header(token),
            files={"file": ("retina.jpg", image, "image/jpeg")},
        )
        assert resp.status_code == 201
        data = resp.json()
        assert data["prediction"] in ("DR", "No_DR")
        assert "confidence" in data
        assert "probabilities" in data
        assert "scan_id" in data
        assert "original_image_url" in data
        assert "heatmap_url" in data
        assert "severity_note" in data

    def test_predict_invalid_file_type(self):
        reg = _register_user()
        token = reg.json()["access_token"]

        resp = client.post(
            "/api/predict",
            headers=_auth_header(token),
            files={"file": ("test.txt", io.BytesIO(b"not an image"), "text/plain")},
        )
        assert resp.status_code == 400

    def test_predict_file_too_large(self):
        reg = _register_user()
        token = reg.json()["access_token"]

        # Create a file that exceeds 10MB
        large_bytes = b"\x00" * (11 * 1024 * 1024)
        resp = client.post(
            "/api/predict",
            headers=_auth_header(token),
            files={"file": ("big.jpg", io.BytesIO(large_bytes), "image/jpeg")},
        )
        assert resp.status_code == 400


# ═══════════════════════════════════════════════════════════════════════════════
# Scan History Tests
# ═══════════════════════════════════════════════════════════════════════════════


class TestScanHistory:
    @patch("ml.grad_cam.generate_heatmap", side_effect=_mock_heatmap)
    def test_list_scans(self, mock_hm):
        reg = _register_user()
        token = reg.json()["access_token"]

        # Create a scan first
        image = _create_dummy_image()
        client.post(
            "/api/predict",
            headers=_auth_header(token),
            files={"file": ("retina.jpg", image, "image/jpeg")},
        )

        resp = client.get("/api/scans", headers=_auth_header(token))
        assert resp.status_code == 200
        data = resp.json()
        assert data["total"] >= 1
        assert len(data["items"]) >= 1

    @patch("ml.grad_cam.generate_heatmap", side_effect=_mock_heatmap)
    def test_get_scan_detail(self, mock_hm):
        reg = _register_user()
        token = reg.json()["access_token"]

        # Create a scan
        image = _create_dummy_image()
        pred_resp = client.post(
            "/api/predict",
            headers=_auth_header(token),
            files={"file": ("retina.jpg", image, "image/jpeg")},
        )
        scan_id = pred_resp.json()["scan_id"]

        resp = client.get(f"/api/scans/{scan_id}", headers=_auth_header(token))
        assert resp.status_code == 200
        data = resp.json()
        assert data["id"] == scan_id
        assert "probabilities" in data
        assert "heatmap_url" in data

    @patch("ml.grad_cam.generate_heatmap", side_effect=_mock_heatmap)
    def test_delete_scan(self, mock_hm):
        reg = _register_user()
        token = reg.json()["access_token"]

        # Create a scan
        image = _create_dummy_image()
        pred_resp = client.post(
            "/api/predict",
            headers=_auth_header(token),
            files={"file": ("retina.jpg", image, "image/jpeg")},
        )
        scan_id = pred_resp.json()["scan_id"]

        resp = client.delete(f"/api/scans/{scan_id}", headers=_auth_header(token))
        assert resp.status_code == 200

        # Verify scan is gone
        resp = client.get(f"/api/scans/{scan_id}", headers=_auth_header(token))
        assert resp.status_code == 404

    @patch("ml.grad_cam.generate_heatmap", side_effect=_mock_heatmap)
    def test_cannot_access_other_user_scan(self, mock_hm):
        # User 1 creates a scan
        _register_user(name="User1", email="user1@example.com")
        login1 = _login_user(email="user1@example.com")
        token1 = login1.json()["access_token"]

        image = _create_dummy_image()
        pred_resp = client.post(
            "/api/predict",
            headers=_auth_header(token1),
            files={"file": ("retina.jpg", image, "image/jpeg")},
        )
        scan_id = pred_resp.json()["scan_id"]

        # User 2 tries to access it
        _register_user(name="User2", email="user2@example.com")
        login2 = _login_user(email="user2@example.com")
        token2 = login2.json()["access_token"]

        resp = client.get(f"/api/scans/{scan_id}", headers=_auth_header(token2))
        assert resp.status_code == 404


# ═══════════════════════════════════════════════════════════════════════════════
# Admin Guard Tests
# ═══════════════════════════════════════════════════════════════════════════════


class TestAdminGuards:
    def test_admin_stats_requires_admin(self):
        reg = _register_user()
        token = reg.json()["access_token"]

        resp = client.get("/api/admin/stats", headers=_auth_header(token))
        assert resp.status_code == 403

    def test_admin_users_requires_admin(self):
        reg = _register_user()
        token = reg.json()["access_token"]

        resp = client.get("/api/admin/users", headers=_auth_header(token))
        assert resp.status_code == 403

    def test_admin_scans_requires_admin(self):
        reg = _register_user()
        token = reg.json()["access_token"]

        resp = client.get("/api/admin/scans", headers=_auth_header(token))
        assert resp.status_code == 403

    def test_admin_stats_success(self):
        reg = _register_user()
        token = reg.json()["access_token"]
        _make_admin()

        resp = client.get("/api/admin/stats", headers=_auth_header(token))
        assert resp.status_code == 200
        data = resp.json()
        assert "total_users" in data
        assert "total_scans" in data
        assert "dr_percentage" in data

    def test_admin_users_success(self):
        reg = _register_user()
        token = reg.json()["access_token"]
        _make_admin()

        resp = client.get("/api/admin/users", headers=_auth_header(token))
        assert resp.status_code == 200
        data = resp.json()
        assert "items" in data
        assert "total" in data

    @patch("ml.grad_cam.generate_heatmap", side_effect=_mock_heatmap)
    def test_admin_scans_success(self, mock_hm):
        reg = _register_user()
        token = reg.json()["access_token"]
        _make_admin()

        # Create a scan first
        image = _create_dummy_image()
        client.post(
            "/api/predict",
            headers=_auth_header(token),
            files={"file": ("retina.jpg", image, "image/jpeg")},
        )

        resp = client.get("/api/admin/scans", headers=_auth_header(token))
        assert resp.status_code == 200
        data = resp.json()
        assert data["total"] >= 1


# ═══════════════════════════════════════════════════════════════════════════════
# Health Check
# ═══════════════════════════════════════════════════════════════════════════════


class TestHealth:
    def test_health_check(self):
        resp = client.get("/api/health")
        assert resp.status_code == 200
        data = resp.json()
        assert data["status"] == "healthy"


# ═══════════════════════════════════════════════════════════════════════════════
# Cleanup
# ═══════════════════════════════════════════════════════════════════════════════


@pytest.fixture(autouse=True, scope="session")
def cleanup():
    """Clean up test files after all tests."""
    yield
    # Remove test database
    test_db = "./test_dr_detection.db"
    if os.path.exists(test_db):
        try:
            os.remove(test_db)
        except OSError:
            pass
    # Remove test uploads
    import shutil
    test_uploads = os.environ.get("UPLOAD_DIR", "")
    if test_uploads and os.path.exists(test_uploads):
        try:
            shutil.rmtree(test_uploads)
        except OSError:
            pass
