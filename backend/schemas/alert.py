from typing import Optional, List, Dict, Any, Union
from pydantic import BaseModel, Field, model_validator


AUTHORITATIVE_PILOT_COORDS = {
    "guwahati": (26.1445, 91.7362),
    "shillong": (25.5788, 91.8933),
    "tawang": (27.5861, 91.8694),
}


class AlertPayload(BaseModel):
    """Standardized alert dispatched via MQTT to ESP32 / WiFi Alarms and Virtual Alarm."""
    alert_id: str
    location: Union[str, Dict[str, Any]]
    severity: str  # "LOW", "MODERATE", "HIGH", "CRITICAL"
    risk_score: float
    message: str
    timestamp: str
    title: Optional[str] = None
    latitude: Optional[float] = None
    longitude: Optional[float] = None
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

    # Mobile / Web unified contract fields
    event_type: str = "LANDSLIDE_HAZARD"
    issued_at: Optional[str] = None
    expires_at: Optional[str] = None
    top_drivers: List[str] = Field(default_factory=list)
    recommended_action: Optional[str] = None
    affected_assets: List[Dict[str, Any]] = Field(default_factory=list)
    requires_ack: bool = False

    @model_validator(mode="after")
    def sync_location_details(self):
        # Auto-extract lat/lon if location is a dict
        if isinstance(self.location, dict):
            if self.latitude is None and self.location.get("latitude") is not None:
                self.latitude = float(self.location["latitude"])
            if self.longitude is None and self.location.get("longitude") is not None:
                self.longitude = float(self.location["longitude"])
            loc_key = str(self.location.get("name", "")).lower().strip()
            loc_name = str(self.location.get("name", "Monitored Sector"))
        else:
            loc_key = str(self.location).lower().strip()
            loc_name = str(self.location).capitalize()

        # Resolve authoritative pilot site coordinates if missing or 0.0
        if (self.latitude is None or self.longitude is None or (self.latitude == 0.0 and self.longitude == 0.0)) and loc_key in AUTHORITATIVE_PILOT_COORDS:
            self.latitude, self.longitude = AUTHORITATIVE_PILOT_COORDS[loc_key]

        # Prevent silent 0.0, 0.0 placeholder coordinates
        if self.latitude == 0.0 and self.longitude == 0.0:
            raise ValueError(f"Alert coordinates cannot silently use 0,0 placeholder for location: {self.location}")

        # Synchronize location as canonical structured object with name and coordinates
        if isinstance(self.location, str):
            self.location = {
                "name": loc_name,
                "latitude": self.latitude,
                "longitude": self.longitude,
            }

        # Synchronize dual fields for Web + Android parity
        if not self.issued_at:
            self.issued_at = self.timestamp
        if not self.timestamp and self.issued_at:
            self.timestamp = self.issued_at

        if not self.top_drivers and self.drivers:
            self.top_drivers = list(self.drivers)
        elif not self.drivers and self.top_drivers:
            self.drivers = list(self.top_drivers)

        if not self.recommended_action and self.recommended_response:
            self.recommended_action = self.recommended_response
        elif not self.recommended_response and self.recommended_action:
            self.recommended_response = self.recommended_action

        if self.severity in ["HIGH", "CRITICAL"]:
            self.requires_ack = True

        if self.event_type == "LANDSLIDE_HAZARD":
            if self.severity == "CRITICAL":
                self.event_type = "LANDSLIDE_EMERGENCY"
            elif self.severity == "HIGH":
                self.event_type = "LANDSLIDE_WARNING"
            else:
                self.event_type = "LANDSLIDE_ADVISORY"

        if not self.affected_assets and self.affected_infrastructure:
            self.affected_assets = [
                {"type": "infrastructure", "identifier": item}
                for item in self.affected_infrastructure
            ]

        # Default title if omitted
        if not self.title:
            loc_str = loc_name if loc_name else "Sector"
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
