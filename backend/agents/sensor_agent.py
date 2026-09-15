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

        movement = float(ground.get("movement_mm", latest.get("displacement_mm", 0.0)))
        pore_pressure = float(ground.get("pore_pressure_kpa", latest.get("pore_pressure_kpa", 10.0)))
        tilt = float(ground.get("tilt_deg", latest.get("tilt_degrees", 0.5)))
        vibration = float(ground.get("vibration_g", latest.get("vibration_g", 0.02)))
        anomaly_score = float(ground.get("anomaly_score", 0.0))

        # Check telemetry freshness / staleness
        is_stale = bool(context.metadata.get("is_telemetry_stale", False))

        observations = [
            {"parameter": "borehole_displacement", "value": round(movement, 2), "units": "mm", "source": "Extensometer (Simulated Telemetry)"},
            {"parameter": "pore_water_pressure", "value": round(pore_pressure, 2), "units": "kPa", "source": "Piezometer (Simulated Telemetry)"},
            {"parameter": "slope_inclinometer_tilt", "value": round(tilt, 2), "units": "degrees (°)", "source": "Inclinometer (Simulated Telemetry)"},
            {"parameter": "triaxial_vibration", "value": round(vibration, 3), "units": "g (acceleration)", "source": "Geophone (Simulated Telemetry)"},
            {"parameter": "kinematic_anomaly_score", "value": round(anomaly_score, 3), "units": "score [0-1]", "source": "Isolation Forest ML"},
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
        if movement >= 5.0 or anomaly_score >= 0.7:
            derived_features.append("severe_shear_strain_displacement")
            evidence_strength = "HIGH"
            signal_text = f"Simulated telemetry shows significant slope displacement (+{movement:.1f} mm) and high kinematic anomaly score ({anomaly_score:.2f})."
        elif movement >= 2.0 or pore_pressure >= 20.0 or tilt >= 2.0:
            derived_features.append("moderate_creep_and_pore_pressure_elevation")
            evidence_strength = "MEDIUM"
            signal_text = f"Simulated telemetry exhibits moderate creep (+{movement:.1f} mm) or elevated pore pressure ({pore_pressure:.1f} kPa)."
        else:
            derived_features.append("baseline_quiescent_kinematics")
            evidence_strength = "LOW"
            signal_text = f"Simulated telemetry is within quiescent baseline limits (movement: {movement:.1f} mm, pore pressure: {pore_pressure:.1f} kPa)."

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
            data_completeness=100.0 if not is_stale else 70.0,
            limitations=limitations,
            provenance={
                "source": "Python IoT Telemetry Simulator",
                "source_status": "SIMULATED",
                "acquisition": "MQTT_TLS_BROKER (Port 1883)",
                "dataset": "Simulated In-Situ Borehole Telemetry (12 Channels)",
                "processing": "node_red_routing_and_isolation_forest_anomaly_detection",
            },
        )
