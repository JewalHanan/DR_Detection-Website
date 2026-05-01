"""
Database engine, session factory, and base model for SQLAlchemy.
"""

from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, declarative_base

from backend.config import settings

# SQLite-specific: check_same_thread=False is required for FastAPI's
# multi-threaded request handling with SQLite.
# NOTE: SQLite on Render Free Tier is EPHEMERAL. The data will reset 
# upon each redeploy or restart. For a real production app, switch to PostgreSQL.
connect_args = {}
if settings.DATABASE_URL.startswith("sqlite"):
    connect_args["check_same_thread"] = False

engine = create_engine(
    settings.DATABASE_URL,
    connect_args=connect_args,
    echo=False,
)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

Base = declarative_base()
