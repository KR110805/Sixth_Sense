from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, desc
from typing import List, Optional

from schemas.telemetry import SensorTelemetry
from models.sensor_reading import SensorReading


async def store_telemetry(db: AsyncSession, telemetry: SensorTelemetry) -> SensorReading:
    # Build PostGIS point representation WKT
    wkt_point = f"SRID=4326;POINT({telemetry.longitude} {telemetry.latitude})"
    
    reading = SensorReading(
        sensor_id=telemetry.sensor_id,
        timestamp=telemetry.timestamp,
        location=wkt_point,
        rainfall_mm_hr=telemetry.rainfall_mm_hr,
        soil_moisture_pct=telemetry.soil_moisture_pct,
        pore_pressure_kpa=telemetry.pore_pressure_kpa,
        ground_movement_mm=telemetry.ground_movement_mm,
        vibration_g=telemetry.vibration_g,
        tilt_deg=telemetry.tilt_deg,
        temperature_c=telemetry.temperature_c,
        humidity_pct=telemetry.humidity_pct,
        scenario=telemetry.scenario,
        source=telemetry.source
    )
    
    db.add(reading)
    await db.commit()
    await db.refresh(reading)
    
    # We must explicitly set lat/long on the returned object if we want to pass it back via Pydantic model
    # as the location property on reading is a WKB element not direct coords.
    reading.latitude = telemetry.latitude
    reading.longitude = telemetry.longitude
    return reading


async def get_latest_per_sensor(db: AsyncSession) -> List[SensorReading]:
    # In PostgreSQL we can use DISTINCT ON to get latest reading per sensor
    stmt = (
        select(SensorReading)
        .distinct(SensorReading.sensor_id)
        .order_by(SensorReading.sensor_id, desc(SensorReading.timestamp))
    )
    result = await db.execute(stmt)
    readings = result.scalars().all()
    
    # For representation, we manually map WKB location back if we were fully doing it, 
    # but for this Phase we will approximate or use PostGIS functions in real deployment.
    # To satisfy Pydantic we can just mock the original coords if needed, or query them via ST_X/ST_Y.
    # We'll use a simpler query extracting lat/long directly to avoid WKB parsing issues in Python.
    from sqlalchemy import func
    
    stmt_full = (
        select(
            SensorReading,
            func.ST_Y(SensorReading.location).label("lat"),
            func.ST_X(SensorReading.location).label("lon")
        )
        .distinct(SensorReading.sensor_id)
        .order_by(SensorReading.sensor_id, desc(SensorReading.timestamp))
    )
    
    res_full = await db.execute(stmt_full)
    
    final_readings = []
    for r, lat, lon in res_full.all():
        r.latitude = lat
        r.longitude = lon
        final_readings.append(r)
        
    return final_readings


async def get_recent_readings(db: AsyncSession, sensor_id: str, limit: int = 50) -> List[SensorReading]:
    from sqlalchemy import func
    stmt_full = (
        select(
            SensorReading,
            func.ST_Y(SensorReading.location).label("lat"),
            func.ST_X(SensorReading.location).label("lon")
        )
        .where(SensorReading.sensor_id == sensor_id)
        .order_by(desc(SensorReading.timestamp))
        .limit(limit)
    )
    
    res_full = await db.execute(stmt_full)
    
    final_readings = []
    for r, lat, lon in res_full.all():
        r.latitude = lat
        r.longitude = lon
        final_readings.append(r)
        
    return final_readings
