from typing import Optional, List, Dict, Any, Union
from pydantic import BaseModel, Field, model_validator


class AlertPayload(BaseModel):
    """Standardized alert dispatched via MQTT to ESP32 / WiFi Alarms and Virtual Alarm."""
    alert_id: str
    location: Union[str, Dict[str, Any]]
    severity: str  # "LOW", "MODERATE", "HIGH", "CRITICAL"
    risk_score: float
    message: str
    timestamp: str
    title: Optional[str] = None
    latitude: Optional[float] = 0.0
    longitude: Optional[float] = 0.0
    drivers: List[str] = Field(default_factory=list)
    data_quality: Optional[str] = "FULL"  # "FULL", "DEGRADED", "MINIMAL"
    fusion_sources: Dict[str, bool] = Field(default_factory=dict)
    acknowledged: bool = False
    acknowledged_by: Optional[str] = None
    acknowledged_at: Optional[str] = None
    status: str = "ACTIVE"  # "ACTIVE", "WATCH", "RESOLVED", "ESCALATED"
    escalated_from: Optional[str] = None
    provenance: Optional[Dict[str, Any]] = None
    source: str = "risk_fusion"
    scenario_id: Optional[str] = None
    affected_infrastructure: List[str] = Field(default_factory=list)
    recommended_response: Optional[str] = None

    @model_validator(mode="after")
    def sync_location_details(self):
        # Auto-extract lat/lon if location is a dict
        if isinstance(self.location, dict):
            if not self.latitude and "latitude" in self.location:
                self.latitude = float(self.location.get("latitude", 0.0))
            if not self.longitude and "longitude" in self.location:
                self.longitude = float(self.location.get("longitude", 0.0))
        # Default title if omitted
        if not self.title:
            loc_str = self.location if isinstance(self.location, str) else self.location.get("name", "Sector")
            self.title = f"{self.severity.upper()} Landslide Risk — {loc_str}"
        return self


class AlertAcknowledgeRequest(BaseModel):
    """Payload sent by human operator or hardware push button to silence alarm."""
    alert_id: Optional[str] = None
    acknowledged_by: str = "operator"
    notes: Optional[str] = None


class AlertAcknowledgeResponse(BaseModel):
    alert_id: str
    status: str
    timestamp: str
    mqtt_published: bool


class AlarmStatusResponse(BaseModel):
    """Reflects connection and state of physical ESP32 and Virtual Alarm."""
    virtual_alarm_active: bool
    physical_esp32_connected: bool
    physical_esp32_last_seen: Optional[str] = None
    current_alarm_state: str  # "IDLE", "NORMAL", "WARNING", "HIGH_ALERT", "CRITICAL_ALARM"
    is_muted: bool
    active_alert: Optional[AlertPayload] = None
    recent_mqtt_topic: Optional[str] = None


class AlertEvaluationResponse(BaseModel):
    """Decision output returned when evaluating a FusionResponse for alert creation."""
    decision: str  # "NO_ALERT", "WATCH", "CREATED", "ALREADY_ACTIVE", "ESCALATED", "RESOLVED"
    reason: str
    severity: Optional[str] = None
    alert: Optional[AlertPayload] = None
