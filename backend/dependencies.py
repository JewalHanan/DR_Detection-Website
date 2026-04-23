"""
FastAPI dependencies: database session, authentication, authorization, rate limiting.
"""

import time
from collections import defaultdict
from typing import Generator

from fastapi import Depends, HTTPException, status, Request
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from jose import JWTError
from sqlalchemy.orm import Session

from backend.database import SessionLocal
from backend.models import User
from backend.auth import verify_token
from backend.config import settings

# ── Database Session ──────────────────────────────────────────────────────────

security = HTTPBearer()


def get_db() -> Generator[Session, None, None]:
    """Yield a SQLAlchemy database session, closing it after the request."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


# ── Authentication ────────────────────────────────────────────────────────────


def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security),
    db: Session = Depends(get_db),
) -> User:
    """
    Extract and validate the current user from the JWT Bearer token.

    Raises:
        HTTPException 401: If the token is missing, invalid, or expired.
        HTTPException 401: If the user no longer exists.
    """
    token = credentials.credentials
    try:
        payload = verify_token(token)
        if payload.get("type") != "access":
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid token type",
            )
        user_id: int = int(payload.get("sub"))
    except (JWTError, ValueError, TypeError):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Could not validate credentials",
        )

    user = db.query(User).filter(User.id == user_id).first()
    if user is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User not found",
        )

    return user


# ── Authorization ─────────────────────────────────────────────────────────────


def require_admin(current_user: User = Depends(get_current_user)) -> User:
    """
    Ensure the current user has the "admin" role.

    Raises:
        HTTPException 403: If the user is not an admin.
    """
    if current_user.role != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Admin access required",
        )
    return current_user


# ── Rate Limiting ─────────────────────────────────────────────────────────────


class RateLimiter:
    """
    In-memory sliding-window rate limiter.

    Tracks request timestamps per user and enforces a maximum number of
    requests within a rolling time window.
    """

    def __init__(self, max_requests: int = 10, window_seconds: int = 60):
        self.max_requests = max_requests
        self.window_seconds = window_seconds
        self._requests: dict = defaultdict(list)

    def check(self, user_id: int) -> None:
        """
        Check if the user is within the rate limit.

        Raises:
            HTTPException 429: If the user has exceeded the rate limit.
        """
        now = time.time()
        window_start = now - self.window_seconds

        # Clean up old entries
        self._requests[user_id] = [
            ts for ts in self._requests[user_id] if ts > window_start
        ]

        if len(self._requests[user_id]) >= self.max_requests:
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail=f"Rate limit exceeded. Maximum {self.max_requests} "
                f"requests per {self.window_seconds} seconds.",
            )

        self._requests[user_id].append(now)


# Singleton rate limiter for the predict endpoint
predict_rate_limiter = RateLimiter(
    max_requests=settings.PREDICT_RATE_LIMIT,
    window_seconds=60,
)
