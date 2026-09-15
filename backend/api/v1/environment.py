"""
SIH26001 - Environmental Data Foundation: API Router
Exposes read-only authentic environmental feature foundation using AsyncSession.
Zero ML or risk prediction endpoints.
"""

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, desc
from typing import List, Optional
from datetime import datetime, timezone

try:
    from db.session import get_db
    from models.environmental_feature import EnvironmentalFeature
    from schemas.environment import (
        EnvironmentalFeatureOut,
        LocationProfileOut,
        LatestFeaturesSummaryOut
    )
    from services.environmental.alignment_service import EnvironmentalAlignmentService
except ImportError:
    from backend.db.session import get_db
    from backend.models.environmental_feature import EnvironmentalFeature
    from backend.schemas.environment import (
        EnvironmentalFeatureOut,
        LocationProfileOut,
        LatestFeaturesSummaryOut
    )
    from backend.services.environmental.alignment_service import EnvironmentalAlignmentService

router = APIRouter()
alignment_service = EnvironmentalAlignmentService()


@router.get("/latest", response_model=LatestFeaturesSummaryOut)
async def get_latest_environmental_features(db: AsyncSession = Depends(get_db)):
    """
    Returns the latest normalized environmental feature records for all 3 pilot locations:
    Guwahati, Shillong, and Tawang.
    """
    pilot_keys = ["guwahati", "shillong", "tawang"]
    latest_records = []

    for key in pilot_keys:
        stmt = (
            select(EnvironmentalFeature)
            .where(EnvironmentalFeature.location_name == key)
            .order_by(desc(EnvironmentalFeature.timestamp))
            .limit(1)
        )
        res = await db.execute(stmt)
        record = res.scalar_one_or_none()
        if record:
            latest_records.append(record)

    return LatestFeaturesSummaryOut(
        generated_at=datetime.now(timezone.utc),
        locations=latest_records
    )


@router.get("/features", response_model=List[EnvironmentalFeatureOut])
async def query_environmental_features(
    location: Optional[str] = Query(None, description="Location identifier (guwahati, shillong, tawang)"),
    start_time: Optional[datetime] = Query(None, description="Start time filter (ISO 8601)"),
    end_time: Optional[datetime] = Query(None, description="End time filter (ISO 8601)"),
    limit: int = Query(100, ge=1, le=1000, description="Max records to return"),
    db: AsyncSession = Depends(get_db)
):
    """
    Query historical normalized environmental feature timeseries.
    """
    stmt = select(EnvironmentalFeature)

    if location:
        stmt = stmt.where(EnvironmentalFeature.location_name == location.lower().strip())
    if start_time:
        stmt = stmt.where(EnvironmentalFeature.timestamp >= start_time)
    if end_time:
        stmt = stmt.where(EnvironmentalFeature.timestamp <= end_time)

    stmt = stmt.order_by(EnvironmentalFeature.timestamp.asc()).limit(limit)
    res = await db.execute(stmt)
    records = res.scalars().all()
    return records


@router.get("/{location}", response_model=LocationProfileOut)
async def get_location_environmental_profile(location: str, db: AsyncSession = Depends(get_db)):
    """
    Returns the comprehensive environmental profile for a specific pilot site
    including latest observations, terrain metrics, and coverage statuses.
    """
    loc_key = location.lower().strip()
    try:
        site = alignment_service.get_pilot_site(loc_key)
    except KeyError:
        raise HTTPException(
            status_code=404,
            detail=f"Pilot location '{location}' not found. Supported: {list(alignment_service.PILOT_SITES.keys())}"
        )

    stmt = (
        select(EnvironmentalFeature)
        .where(EnvironmentalFeature.location_name == loc_key)
        .order_by(desc(EnvironmentalFeature.timestamp))
        .limit(1)
    )
    res = await db.execute(stmt)
    latest_rec = res.scalar_one_or_none()

    return LocationProfileOut(
        location_name=loc_key,
        site_name=site["name"],
        state=site["state"],
        district=site["district"],
        latitude=site["latitude"],
        longitude=site["longitude"],
        latest_feature=latest_rec,
        dem_tile=site["dem_tile"],
        swi_coverage_status="OUTSIDE_OFFICIAL_EXTENT",
        swi_official_extent="05N-24N, 68E-90E",
        reason=(
            f"Pilot location ({site['latitude']}°N, {site['longitude']}°E) is strictly outside "
            f"official MOSDAC SMAP Soil Wetness Index product boundaries (5°N–24°N, 68°E–90°E). "
            f"Retained as UNAVAILABLE."
        )
    )
