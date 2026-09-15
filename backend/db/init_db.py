import asyncio
import sys
from sqlalchemy import text
from session import engine, check_db_health


async def init_db() -> bool:
    """Initialize database extension and health check table."""
    print("Initiating database connection check...")
    health = await check_db_health()
    if not health.get("connected"):
        print(f"Database connection failed: {health.get('error')}")
        return False

    print(f"Connected to database (latency: {health.get('latency_ms')} ms)")

    async with engine.begin() as conn:
        print("Ensuring PostGIS extension is active...")
        await conn.execute(text("CREATE EXTENSION IF NOT EXISTS postgis;"))

        # Check PostGIS version
        result = await conn.execute(text("SELECT PostGIS_Version();"))
        postgis_ver = result.scalar()
        print(f"PostGIS Extension verified: {postgis_ver}")

        # Ensure spatial verification table exists
        await conn.execute(text("""
            CREATE TABLE IF NOT EXISTS spatial_healthcheck (
                id SERIAL PRIMARY KEY,
                name VARCHAR(100) NOT NULL,
                geom geometry(Point, 4326),
                created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
            );
        """))
        print("Spatial healthcheck table verified.")

    return True


if __name__ == "__main__":
    success = asyncio.run(init_db())
    sys.exit(0 if success else 1)
