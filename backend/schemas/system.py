from datetime import datetime
from typing import Any, Dict, Optional
from pydantic import BaseModel, Field


class HealthResponse(BaseModel):
    """Simple service health probe response."""
    status: str = Field(..., example="ok")
    service: str = Field(..., example="sih26001-backend")


class ComponentStatus(BaseModel):
    """Status details for an individual system subsystem."""
    status: str = Field(
        ...,
        description="Subsystem status: ok, not_initialized, degraded, or unavailable",
        example="ok"
    )
    message: Optional[str] = Field(None, example="Component operational")
    details: Optional[Dict[str, Any]] = Field(default_factory=dict)


class SystemStatusResponse(BaseModel):
    """Consolidated system status response for SIH26001 components."""
    api: ComponentStatus = Field(..., description="FastAPI core gateway status")
    database: ComponentStatus = Field(..., description="PostgreSQL + PostGIS database status")
    sensor_pipeline: ComponentStatus = Field(..., description="Sensor ingestion & pipeline status")
    risk_engine: ComponentStatus = Field(..., description="Landslide AI Risk estimation engine status")
    timestamp: datetime = Field(default_factory=datetime.utcnow, description="UTC report timestamp")
    environment: str = Field("development", description="Current runtime environment")
