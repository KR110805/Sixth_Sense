"""
SIH26001 - Phase 4.3: Specialized Sensor Analytical Agent
Evaluates in-situ geotechnical telemetry (borehole displacement, pore water pressure,
inclinometer tilt, triaxial vibration). Strictly enforces SIMULATED TELEMETRY provenance.
"""

from datetime import datetime, timezone
from typing import Dict, Any, List, Optional
from .base import BaseEnvironmentalAgent
from .schemas import AgentEvidence, AgentContext


class SensorAgent(BaseEnvironmentalAgent):
    """
    Specialized evidence-analysis agent evaluating simulated geotechnical sensor telemetry.
    Never claims deployed mountain hardware; preserves source_status = SIMULATED.
    """

    def __init__(self):
        super().__init__(name="Sensor Agent")

    async def analyze(self, context: AgentContext) -> AgentEvidence:
        location = context.location.lower().strip()
        fused = context.fused_features or {}
        ground = fused.get("ground") or {}

        # If readings array provided in context
        readings = context.sensor_readings or []
        latest = readings[0] if readings else {}

        movement = ground.get("movement_mm", latest.get("displacement_mm"))
        pore_pressure = ground.get("pore_pressure_kpa", latest.get("pore_pressure_kpa"))
        tilt = ground.get("tilt_deg", latest.get("tilt_degrees"))
        vibration = ground.get("vibration_g", latest.get("vibration_g"))
        anomaly_score = ground.get("anomaly_score")
        if all(value is None for value in (movement, pore_pressure, tilt, vibration)):
            return self.build_empty_evidence(
                location=location,
                status="UNAVAILABLE",
                source_status="UNAVAILABLE",
                reason="No sensor observations are available; no nominal telemetry values were substituted.",
            )

        # Check telemetry freshness / staleness
        is_stale = bool(context.metadata.get("is_telemetry_stale", False))

        observations = [
            {"parameter": "borehole_displacement", "value": round(movement, 2) if movement is not None else None, "units": "mm", "source": "Extensometer (Simulated Telemetry)"},
            {"parameter": "pore_water_pressure", "value": round(pore_pressure, 2) if pore_pressure is not None else None, "units": "kPa", "source": "Piezometer (Simulated Telemetry)"},
            {"parameter": "slope_inclinometer_tilt", "value": round(tilt, 2) if tilt is not None else None, "units": "degrees (°)", "source": "Inclinometer (Simulated Telemetry)"},
            {"parameter": "triaxial_vibration", "value": round(vibration, 3) if vibration is not None else None, "units": "g (acceleration)", "source": "Geophone (Simulated Telemetry)"},
            {"parameter": "kinematic_anomaly_score", "value": round(anomaly_score, 3) if anomaly_score is not None else None, "units": "anomaly score [0-1]", "source": "Isolation Forest anomaly detection"},
        ]

        derived_features = []
        limitations = [
            "Telemetry originates from local Python simulator daemon (simulator.py); no deployed field sensors exist on mountain slope.",
            "Bench-verified WiFi alarm prototype operates via MQTT subscriber; mountain physical sensor arrays are simulated.",
        ]

        if is_stale:
            limitations.append("Telemetry feed latency exceeds 60s; marked as STALE.")
            derived_features.append("stale_sensor_telemetry_warning")

        # Kinematic feature derivation
        if (movement is not None and movement >= 5.0) or (anomaly_score is not None and anomaly_score >= 0.7):
            derived_features.append("severe_shear_strain_displacement")
            evidence_strength = "HIGH"
            movement_text = f"+{movement:.1f} mm" if movement is not None else "unavailable displacement"
            anomaly_text = f"{anomaly_score:.2f}" if anomaly_score is not None else "unavailable anomaly score"
            signal_text = f"Simulated telemetry shows significant kinematic evidence (movement: {movement_text}; anomaly score: {anomaly_text})."
        elif (movement is not None and movement >= 2.0) or (pore_pressure is not None and pore_pressure >= 20.0) or (tilt is not None and tilt >= 2.0):
            derived_features.append("moderate_creep_and_pore_pressure_elevation")
            evidence_strength = "MEDIUM"
            movement_text = f"+{movement:.1f} mm" if movement is not None else "unavailable"
            pore_text = f"{pore_pressure:.1f} kPa" if pore_pressure is not None else "unavailable"
            signal_text = f"Simulated telemetry exhibits moderate kinematic evidence (movement: {movement_text}; pore pressure: {pore_text})."
        else:
            derived_features.append("baseline_quiescent_kinematics")
            evidence_strength = "LOW"
            signal_text = "Available simulated telemetry has no elevated kinematic threshold exceedance."

        signals = [{
            "name": "Geotechnical Kinematic Activity",
            "strength": evidence_strength,
            "evidence": signal_text,
            "metric_value": movement,
            "units": "mm",
        }]

        return AgentEvidence(
            agent_name=self.name,
            status="AVAILABLE",
            location=location,
            timestamp=datetime.now(timezone.utc),
            source_status="SIMULATED",
            observations=observations,
            derived_features=derived_features,
            signals=signals,
            evidence_strength=evidence_strength,
            data_completeness=(round(100.0 * sum(value is not None for value in (movement, pore_pressure, tilt, vibration)) / 4, 1) if not is_stale else 70.0),
            limitations=limitations,
            provenance={
                "source": "Python IoT Telemetry Simulator",
                "source_status": "SIMULATED",
                "acquisition": "MQTT_TLS_BROKER (Port 1883)",
                "dataset": "Simulated In-Situ Borehole Telemetry (12 Channels)",
                "processing": "node_red_routing_and_isolation_forest_anomaly_detection",
            },
        )
