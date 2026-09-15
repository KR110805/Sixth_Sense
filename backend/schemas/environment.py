"""
SIH26001 - Environmental Data Foundation: Pydantic Schemas
"""

from pydantic import BaseModel, Field
from typing import Optional, Dict, Any, List
from datetime import datetime


class EnvironmentalFeatureOut(BaseModel):
    id: Optional[int] = None
    timestamp: datetime
    location_name: str
    latitude: float
    longitude: float
    rainfall_mm_hr: Optional[float] = None
    rainfall_3h_mm: Optional[float] = None
    rainfall_6h_mm: Optional[float] = None
    rainfall_24h_mm: Optional[float] = None
    rainfall_72h_mm: Optional[float] = None
    soil_wetness_index: Optional[float] = None
    soil_status: str = Field(default="UNAVAILABLE")
    elevation_m: Optional[float] = None
    slope_deg: Optional[float] = None
    aspect_deg: Optional[float] = None
    curvature: Optional[float] = None
    provenance: Dict[str, Any]
    created_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class LocationProfileOut(BaseModel):
    location_name: str
    site_name: str
    state: str
    district: str
    latitude: float
    longitude: float
    latest_feature: Optional[EnvironmentalFeatureOut] = None
    dem_tile: str
    swi_coverage_status: str
    swi_official_extent: str
    reason: str


class LatestFeaturesSummaryOut(BaseModel):
    generated_at: datetime
    locations: List[EnvironmentalFeatureOut]
