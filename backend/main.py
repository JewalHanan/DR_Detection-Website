"""
FastAPI application entry point.

- Lifespan: loads ML model once, creates upload dir, initializes DB
- CORS middleware for frontend dev server
- Request logging middleware
- Static file serving for uploads
- All route routers included
"""

import logging
import os
import time
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from backend.config import settings
from backend.database import Base, engine
from backend.routes.admin_routes import router as admin_router
from backend.routes.auth_routes import router as auth_router
from backend.routes.predict_routes import router as predict_router

# ── Logging Setup ─────────────────────────────────────────────────────────────

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s | %(levelname)-8s | %(name)s | %(message)s",
    datefmt="%Y-%m-%d %H:%M:%S",
)
logger = logging.getLogger("backend")


# ── Lifespan ──────────────────────────────────────────────────────────────────


@asynccontextmanager
async def lifespan(app: FastAPI):
    """
    Application lifespan event handler.

    Startup:
      1. Create database tables
      2. Create upload directory
      3. Load ML model (singleton — loaded once for all requests)

    Shutdown:
      (cleanup if needed)
    """
    # ── Startup ───────────────────────────────────────────────────────────
    logger.info("=" * 60)
    logger.info("Starting DR Detection API")
    logger.info("=" * 60)

    # 1. Create database tables
    logger.info("Initializing database...")
    Base.metadata.create_all(bind=engine)
    logger.info("Database tables ready.")

    # 2. Create upload directory
    os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
    logger.info(f"Upload directory: {settings.UPLOAD_DIR}")

    # 3. Load ML model
    logger.info("Loading ML model...")
    try:
        from ml.inference import DRModel

        model = DRModel(model_dir=settings.MODEL_PATH)
        app.state.model = model
        logger.info("ML model loaded successfully.")
    except Exception as e:
        logger.error(f"Failed to load ML model: {e}")
        logger.warning(
            "The /api/predict endpoint will return errors until the model is available."
        )
        # Store None so the app can still start (for auth/scan endpoints)
        app.state.model = None

    logger.info("=" * 60)
    logger.info("DR Detection API is ready!")
    logger.info("=" * 60)

    yield

    # ── Shutdown ──────────────────────────────────────────────────────────
    logger.info("Shutting down DR Detection API...")


# ── App Factory ───────────────────────────────────────────────────────────────

app = FastAPI(
    title="Diabetic Retinopathy Detection API",
    description=(
        "AI-powered retinal image analysis for early detection of diabetic retinopathy. "
        "Upload fundus images, get instant predictions with Grad-CAM visualizations, "
        "and track scan history."
    ),
    version="1.0.0",
    lifespan=lifespan,
    docs_url="/docs",
    redoc_url="/redoc",
)

# ── CORS Middleware ───────────────────────────────────────────────────────────

import os

allowed_origins_str = os.getenv("ALLOWED_ORIGINS", "http://localhost:5173,http://localhost:3000")
allowed_origins = [origin.strip() for origin in allowed_origins_str.split(",")]

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ── Request Logging Middleware ────────────────────────────────────────────────


@app.middleware("http")
async def log_requests(request: Request, call_next):
    """Log every incoming request with method, path, and response time."""
    start_time = time.time()
    response = await call_next(request)
    duration = time.time() - start_time

    logger.info(
        f"{request.method} {request.url.path} → {response.status_code} "
        f"({duration:.3f}s)"
    )
    return response


# ── Static Files — Upload Serving ─────────────────────────────────────────────

# Ensure upload directory exists before mounting
os.makedirs(settings.UPLOAD_DIR, exist_ok=True)

app.mount(
    "/api/uploads",
    StaticFiles(directory=settings.UPLOAD_DIR),
    name="uploads",
)

# ── Include Routers ───────────────────────────────────────────────────────────

app.include_router(auth_router)
app.include_router(predict_router)
app.include_router(admin_router)


# ── Health Check ──────────────────────────────────────────────────────────────


@app.get("/api/health")
async def health_check():
    return {"status": "healthy"}
