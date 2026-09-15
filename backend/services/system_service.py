import os
from datetime import datetime
from sqlalchemy import select
from sqlalchemy.sql import func
from db.session import check_db_health, AsyncSessionLocal
from schemas.system import ComponentStatus, SystemStatusResponse
from models.sensor_reading import SensorReading


async def get_system_status() -> SystemStatusResponse:
    """Consolidates status of API, Database, Sensor Pipeline, and Risk Engine."""
    # 1. API Status
    api_status = ComponentStatus(
        status="ok",
        message="SIH26001 FastAPI Core Gateway active",
        details={
            "version": "0.1.0",
            "service": "sih26001-backend",
            "framework": "FastAPI",
        },
    )

    # 2. Database Status
    db_health = await check_db_health()
    if db_health.get("connected") and db_health.get("postgis_enabled"):
        database_status = ComponentStatus(
            status="ok",
            message=db_health.get("message", "PostgreSQL + PostGIS operational"),
            details={
                "connected": True,
                "postgis_enabled": True,
                "postgis_version": db_health.get("postgis_version"),
                "latency_ms": db_health.get("latency_ms"),
            },
        )
    elif db_health.get("connected") and not db_health.get("postgis_enabled"):
        database_status = ComponentStatus(
            status="degraded",
            message=db_health.get("message", "PostGIS spatial extension missing"),
            details={
                "connected": True,
                "postgis_enabled": False,
                "latency_ms": db_health.get("latency_ms"),
            },
        )
    else:
        database_status = ComponentStatus(
            status="unavailable",
            message="Database unreachable or offline",
            details={
                "connected": False,
                "postgis_enabled": False,
                "latency_ms": db_health.get("latency_ms"),
                "error": db_health.get("error", "Connection refused"),
            },
        )

    # 3. Sensor Pipeline Status (Phase 2)
    # Check if we have any telemetry data
    telemetry_count = 0
    if db_health.get("connected"):
        try:
            async with AsyncSessionLocal() as session:
                res = await session.execute(select(func.count()).select_from(SensorReading))
                telemetry_count = res.scalar() or 0
        except Exception:
            pass
            
    if telemetry_count > 0:
        sensor_pipeline_status = ComponentStatus(
            status="ok",
            message="Telemetry pipeline active",
            details={
                "phase": "Phase 2",
                "total_readings": telemetry_count,
                "supported_sources": ["python_simulator", "wokwi_esp32", "physical_sensors"],
                "decoupled": True,
            },
        )
    else:
        sensor_pipeline_status = ComponentStatus(
            status="not_initialized",
            message="Awaiting data: Ingestion pipeline deployed but no telemetry received yet",
            details={
                "phase": "Phase 2",
                "total_readings": 0,
                "supported_sources": ["python_simulator", "wokwi_esp32", "physical_sensors"],
                "decoupled": True,
            },
        )

    # 4. Risk Engine Status (Phase 3 Active)
    risk_engine_status = ComponentStatus(
        status="ok",
        message="Multi-source deterministic risk engine & alert service active",
        details={
            "phase": "Phase 3",
            "model_type": "Deterministic Multi-Source Physics-Informed Fusion",
            "signals_fused": [
                "1h Rainfall & 48h Antecedent Accumulation",
                "Soil Moisture & Pore Water Pressure",
                "Kinematics (Displacement, Tilt, Vibration)",
                "Remote Sensing InSAR Creep & Slope",
            ],
            "alert_dispatch_mqtt": "ner/alerts/{severity}",
            "historical_replays_available": 2,
        },
    )

    environment = os.getenv("ENVIRONMENT", "development")

    return SystemStatusResponse(
        api=api_status,
        database=database_status,
        sensor_pipeline=sensor_pipeline_status,
        risk_engine=risk_engine_status,
        timestamp=datetime.utcnow(),
        environment=environment,
    )
