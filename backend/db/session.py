import os
import time
from dotenv import load_dotenv

load_dotenv()

from typing import AsyncGenerator, Dict, Any
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession, async_sessionmaker
from sqlalchemy import text


def get_database_url() -> str:
    """Resolve database connection string from environment variables."""
    database_url = os.getenv("DATABASE_URL")
    if database_url:
        # Standardize postgres:// to postgresql+asyncpg:// if needed
        if database_url.startswith("postgresql://"):
            database_url = database_url.replace("postgresql://", "postgresql+asyncpg://", 1)
        elif database_url.startswith("postgres://"):
            database_url = database_url.replace("postgres://", "postgresql+asyncpg://", 1)
        return database_url

    user = os.getenv("POSTGRES_USER", "postgres")
    password = os.getenv("POSTGRES_PASSWORD", "postgres_password_placeholder")
    host = os.getenv("POSTGRES_HOST", "localhost")
    port = os.getenv("POSTGRES_PORT", "5432")
    db_name = os.getenv("POSTGRES_DB", "sih26001_db")

    return f"postgresql+asyncpg://{user}:{password}@{host}:{port}/{db_name}"


def get_sync_database_url() -> str:
    """Resolve sync database connection string using psycopg."""
    user = os.getenv("POSTGRES_USER", "postgres")
    password = os.getenv("POSTGRES_PASSWORD", "postgres_password_placeholder")
    host = os.getenv("POSTGRES_HOST", "localhost")
    port = os.getenv("POSTGRES_PORT", "5432")
    db_name = os.getenv("POSTGRES_DB", "sih26001_db")
    return f"postgresql+psycopg://{user}:{password}@{host}:{port}/{db_name}"


DATABASE_URL = get_database_url()
SYNC_DATABASE_URL = get_sync_database_url()

# Engine creation with pool pre-ping
engine = create_async_engine(
    DATABASE_URL,
    echo=False,
    pool_pre_ping=True,
    connect_args={"timeout": 5},
)

AsyncSessionLocal = async_sessionmaker(
    bind=engine,
    class_=AsyncSession,
    expire_on_commit=False,
    autoflush=False,
)

from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

sync_engine = create_engine(
    SYNC_DATABASE_URL,
    echo=False,
    pool_pre_ping=True,
)
SessionLocal = sessionmaker(bind=sync_engine, autoflush=False, autocommit=False)


async def get_db() -> AsyncGenerator[AsyncSession, None]:
    """Dependency for obtaining async DB session per request."""
    async with AsyncSessionLocal() as session:
        try:
            yield session
        finally:
            await session.close()


async def check_db_health() -> Dict[str, Any]:
    """
    Checks database connection and verifies PostGIS extension status.
    Returns status dictionary with connection latency and PostGIS details.
    """
    start_time = time.time()
    try:
        async with engine.connect() as conn:
            # Check basic connection
            res = await conn.execute(text("SELECT 1;"))
            res.scalar()

            # Check PostGIS extension existence
            postgis_ext_check = await conn.execute(
                text("SELECT extversion FROM pg_extension WHERE extname = 'postgis';")
            )
            postgis_version = postgis_ext_check.scalar()

            latency_ms = round((time.time() - start_time) * 1000, 2)

            if postgis_version:
                return {
                    "connected": True,
                    "postgis_enabled": True,
                    "postgis_version": postgis_version,
                    "latency_ms": latency_ms,
                    "message": f"PostgreSQL connected with PostGIS v{postgis_version}",
                }
            else:
                return {
                    "connected": True,
                    "postgis_enabled": False,
                    "latency_ms": latency_ms,
                    "message": "PostgreSQL connected but PostGIS extension is not installed",
                }
    except Exception as exc:
        latency_ms = round((time.time() - start_time) * 1000, 2)
        return {
            "connected": False,
            "postgis_enabled": False,
            "latency_ms": latency_ms,
            "error": str(exc),
            "message": "Database connection unreachable",
        }
