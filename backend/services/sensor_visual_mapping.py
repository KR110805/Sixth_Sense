"""
SIH26001 - Phase 5.3: Deterministic Telemetry to Visual State Mapping

Translates real telemetry readings (or null/offline state) into normalized,
deterministic visual parameters for the Three.js 3D Sensor Intelligence Field.

Governance Rules:
1. No Math.random() or fake telemetry values.
2. Missing sensor fields remain None/null — never converted to 0.0 or fabricated defaults.
3. Physical parameters (rainfall, movement, vibration, tilt) map monotonically to visual states.
4. Risk level is an operational monitoring context, not a physical sensor reading.
"""

import math
from typing import Optional, Dict, Any, Union
from pydantic import BaseModel, Field


class SensorVisualState(BaseModel):
    """
    Deterministic visual representation of a monitoring station.
    Consumed by both the 3D renderer and the testing/audit framework.
    """
    sensor_id: str
    name: str
    location_key: str
    latitude: float
    longitude: float
    elevation_m: float
    
    # Operational status
    status: str = Field(..., description="'LIVE', 'STALE', 'ANOMALY', or 'OFFLINE'")
    is_stale: bool
    is_anomaly: bool
    timestamp: Optional[str] = None

    # Rainfall mapping
    rainfall_mm_hr: Optional[float] = None
    rainfall_intensity: float = Field(0.0, ge=0.0, le=1.0)
    rainfall_particle_count: int = Field(0, ge=0, le=1200)

    # Ground movement mapping (magnitude vector)
    ground_movement_mm: Optional[float] = None
    movement_intensity: float = Field(0.0, ge=0.0, le=1.0)
    movement_vector_length: float = Field(0.2, ge=0.2, le=3.0)

    # Vibration mapping (surface ripple amplitude & speed)
    vibration_g: Optional[float] = None
    vibration_intensity: float = Field(0.0, ge=0.0, le=1.0)
    vibration_ripple_amplitude: float = Field(0.05, ge=0.05, le=1.5)
    vibration_ripple_speed: float = Field(0.5, ge=0.5, le=3.0)

    # Inclinometer tilt mapping (physical mast angular deflection)
    tilt_deg: Optional[float] = None
    mast_tilt_rad: float = Field(0.0, description="Angular tilt in radians, clamped [-0.523, 0.523]")

    # Unaltered environmental telemetry (None if unavailable, NEVER 0)
    soil_moisture_pct: Optional[float] = None
    pore_pressure_kpa: Optional[float] = None
    temperature_c: Optional[float] = None
    humidity_pct: Optional[float] = None

    # Contextual metadata
    risk_level: Optional[str] = Field(None, description="Operational risk context (LOW, MODERATE, HIGH, CRITICAL)")
    provenance: Dict[str, Any] = Field(default_factory=dict)


def calculate_rainfall_visuals(rainfall_mm_hr: Optional[float]) -> tuple[float, int]:
    """
    Deterministically maps rainfall intensity (mm/hr) to normalized intensity [0, 1]
    and integer particle count [0, 1200].
    """
    if rainfall_mm_hr is None or rainfall_mm_hr <= 0.0:
        return 0.0, 0

    intensity = min(1.0, max(0.0, rainfall_mm_hr / 50.0))

    if rainfall_mm_hr <= 10.0:
        count = int(rainfall_mm_hr * 12)
    elif rainfall_mm_hr <= 30.0:
        count = int(120 + (rainfall_mm_hr - 10.0) * 18)
    elif rainfall_mm_hr <= 50.0:
        count = int(480 + (rainfall_mm_hr - 30.0) * 36)
    else:
        count = 1200

    return intensity, count


def calculate_movement_visuals(ground_movement_mm: Optional[float]) -> tuple[float, float]:
    """
    Deterministically maps ground displacement (mm) to normalized intensity [0, 1]
    and 3D vector length [0.2, 3.0].
    """
    if ground_movement_mm is None or ground_movement_mm <= 0.0:
        return 0.0, 0.2

    intensity = min(1.0, max(0.0, ground_movement_mm / 25.0))
    vector_len = 0.2 + intensity * 2.8
    return intensity, vector_len


def calculate_vibration_visuals(vibration_g: Optional[float]) -> tuple[float, float, float]:
    """
    Deterministically maps vibration amplitude (g) to normalized intensity [0, 1],
    ripple wave amplitude [0.05, 1.5], and ripple speed [0.5, 3.0].
    """
    if vibration_g is None or vibration_g <= 0.0:
        return 0.0, 0.05, 0.5

    intensity = min(1.0, max(0.0, vibration_g / 0.15))
    amp = 0.05 + intensity * 1.45
    speed = 0.5 + intensity * 2.5
    return intensity, amp, speed


def calculate_tilt_visuals(tilt_deg: Optional[float]) -> float:
    """
    Deterministically maps inclinometer tilt in degrees to radians, clamped to [-30 deg, +30 deg].
    """
    if tilt_deg is None:
        return 0.0

    clamped = min(30.0, max(-30.0, float(tilt_deg)))
    return clamped * (math.pi / 180.0)


AUTHORITATIVE_PILOT_COORDS = {
    "guwahati": {"latitude": 26.1445, "longitude": 91.7362, "elevation_m": 55.4, "name": "Guwahati"},
    "shillong": {"latitude": 25.5788, "longitude": 91.8933, "elevation_m": 1525.0, "name": "Shillong"},
    "tawang": {"latitude": 27.5861, "longitude": 91.8694, "elevation_m": 3048.0, "name": "Tawang"},
}


def telemetry_to_visual_state(
    telemetry: Optional[Union[Dict[str, Any], Any]] = None,
    location_config: Optional[Dict[str, Any]] = None,
    is_stale: bool = False,
    risk_level: Optional[str] = None,
) -> SensorVisualState:
    """
    Pure deterministic transformation from telemetry to SensorVisualState.
    """
    cfg = location_config or {}
    key = cfg.get("key", "unknown")
    name = cfg.get("name", "Station")
    sensor_id = cfg.get("sensor_id", "NODE-00")
    lat = cfg.get("latitude", 0.0)
    lon = cfg.get("longitude", 0.0)
    elev = cfg.get("elevation_m", 0.0)

    # Resolve from authoritative pilot coordinates if unconfigured or 0.0
    k_lower = key.lower().strip()
    if (lat == 0.0 and lon == 0.0) and k_lower in AUTHORITATIVE_PILOT_COORDS:
        auth_meta = AUTHORITATIVE_PILOT_COORDS[k_lower]
        lat = auth_meta["latitude"]
        lon = auth_meta["longitude"]
        elev = auth_meta["elevation_m"]
        if name == "Station":
            name = auth_meta["name"]

    if telemetry is None:
        return SensorVisualState(
            sensor_id=sensor_id,
            name=name,
            location_key=key,
            latitude=lat,
            longitude=lon,
            elevation_m=elev,
            status="OFFLINE",
            is_stale=True,
            is_anomaly=False,
            timestamp=None,
            rainfall_intensity=0.0,
            rainfall_particle_count=0,
            movement_intensity=0.0,
            movement_vector_length=0.2,
            vibration_intensity=0.0,
            vibration_ripple_amplitude=0.05,
            vibration_ripple_speed=0.5,
            mast_tilt_rad=0.0,
            risk_level=risk_level,
            provenance={"source": "unconnected"},
        )

    # Extract dict or model attributes
    def get_val(field: str):
        if isinstance(telemetry, dict):
            return telemetry.get(field)
        return getattr(telemetry, field, None)

    sid = get_val("sensor_id") or sensor_id
    ts = str(get_val("timestamp")) if get_val("timestamp") is not None else None
    
    # Real coordinates if present in telemetry
    t_lat = get_val("latitude")
    t_lon = get_val("longitude")
    if t_lat is not None:
        lat = float(t_lat)
    if t_lon is not None:
        lon = float(t_lon)

    q_flag = str(get_val("quality_flag") or "NORMAL").upper()
    is_anomaly = q_flag == "ANOMALY" or bool(get_val("is_anomaly"))

    # Determine status
    if is_stale:
        status = "STALE"
    elif is_anomaly:
        status = "ANOMALY"
    else:
        status = "LIVE"

    # Environmental measurements (strictly nullable, no fake zeros)
    rain_val = get_val("rainfall_mm_hr")
    rain_val = float(rain_val) if rain_val is not None else None

    soil_val = get_val("soil_moisture_pct")
    soil_val = float(soil_val) if soil_val is not None else None

    pore_val = get_val("pore_pressure_kpa")
    pore_val = float(pore_val) if pore_val is not None else None

    move_val = get_val("ground_movement_mm")
    move_val = float(move_val) if move_val is not None else None

    vib_val = get_val("vibration_g")
    vib_val = float(vib_val) if vib_val is not None else None

    tilt_val = get_val("tilt_deg")
    tilt_val = float(tilt_val) if tilt_val is not None else None

    temp_val = get_val("temperature_c")
    temp_val = float(temp_val) if temp_val is not None else None

    hum_val = get_val("humidity_pct")
    hum_val = float(hum_val) if hum_val is not None else None

    rain_int, rain_count = calculate_rainfall_visuals(rain_val)
    move_int, move_vec = calculate_movement_visuals(move_val)
    vib_int, vib_amp, vib_spd = calculate_vibration_visuals(vib_val)
    tilt_rad = calculate_tilt_visuals(tilt_val)

    return SensorVisualState(
        sensor_id=sid,
        name=name,
        location_key=key,
        latitude=lat,
        longitude=lon,
        elevation_m=elev,
        status=status,
        is_stale=is_stale,
        is_anomaly=is_anomaly,
        timestamp=ts,
        rainfall_mm_hr=rain_val,
        rainfall_intensity=rain_int,
        rainfall_particle_count=rain_count,
        ground_movement_mm=move_val,
        movement_intensity=move_int,
        movement_vector_length=move_vec,
        vibration_g=vib_val,
        vibration_intensity=vib_int,
        vibration_ripple_amplitude=vib_amp,
        vibration_ripple_speed=vib_spd,
        tilt_deg=tilt_val,
        mast_tilt_rad=tilt_rad,
        soil_moisture_pct=soil_val,
        pore_pressure_kpa=pore_val,
        temperature_c=temp_val,
        humidity_pct=hum_val,
        risk_level=risk_level,
        provenance={
            "scenario": get_val("scenario") or "live",
            "source": get_val("source") or "in_situ_sensor",
            "quality_flag": q_flag,
        },
    )
