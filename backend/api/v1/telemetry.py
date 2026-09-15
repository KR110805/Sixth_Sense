import logging
from typing import List
from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession

from schemas.telemetry import SensorTelemetry, TelemetryAcceptedResponse, TelemetryReadingOut
from services.telemetry_service import store_telemetry, get_latest_per_sensor, get_recent_readings
from db.session import get_db
from services.ws_manager import ws_manager

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/telemetry", tags=["Telemetry Ingestion"])


@router.post(
    "",
    response_model=TelemetryAcceptedResponse,
    summary="Ingest Sensor Telemetry",
    description="Receives validated telemetry from Node-RED, stores in PostGIS, and broadcasts via WebSocket."
)
async def ingest_telemetry(payload: SensorTelemetry, db: AsyncSession = Depends(get_db)):
    # 1. Store in PostGIS
    reading = await store_telemetry(db, payload)
    
    # 2. Convert to dict for websocket broadcast (use Pydantic model dump)
    reading_out = TelemetryReadingOut.model_validate(reading)
    broadcast_data = reading_out.model_dump(mode='json')
    
    # 3. Broadcast to all connected Next.js clients (Simulation Lab)
    await ws_manager.broadcast(broadcast_data)
    
    return TelemetryAcceptedResponse(
        reading_id=reading.id,
        sensor_id=reading.sensor_id,
        timestamp=reading.timestamp,
        message="Telemetry recorded and broadcasted successfully"
    )


@router.get(
    "/latest",
    response_model=List[TelemetryReadingOut],
    summary="Get Latest Readings",
    description="Retrieves the most recent reading for each distinct sensor."
)
async def get_latest_telemetry(db: AsyncSession = Depends(get_db)):
    try:
        readings = await get_latest_per_sensor(db)
        return readings
    except Exception as exc:
        logger.warning(f"Database unreachable during get_latest_telemetry: {exc}")
        return []


@router.get(
    "/recent",
    response_model=List[TelemetryReadingOut],
    summary="Get Recent Readings for Sensor",
    description="Retrieves recent readings for a specific sensor."
)
async def get_recent_sensor_telemetry(
    sensor_id: str = Query(..., description="Sensor ID to query"),
    limit: int = Query(50, le=100, description="Max number of readings to return"),
    db: AsyncSession = Depends(get_db)
):
    try:
        readings = await get_recent_readings(db, sensor_id, limit)
        return readings
    except Exception as exc:
        logger.warning(f"Database unreachable during get_recent_sensor_telemetry: {exc}")
        return []

