"""
SIH26001 - Phase 4.3: Specialized Satellite Analytical Agent
Evaluates authentic satellite radar (InSAR deformation velocity) and optical surface change
indicators. Enforces explicit UNAVAILABLE handling without falsely inferring stability.
"""

from datetime import datetime, timezone
from typing import Dict, Any, List, Optional
from .base import BaseEnvironmentalAgent
from .schemas import AgentEvidence, AgentContext


class SatelliteAgent(BaseEnvironmentalAgent):
    """
    Specialized evidence-analysis agent evaluating satellite remote sensing products
    (Sentinel-1 InSAR surface displacement, multi-temporal coherence).
    """

    def __init__(self):
        super().__init__(name="Satellite Agent")

    async def analyze(self, context: AgentContext) -> AgentEvidence:
        location = context.location.lower().strip()
        fused = context.fused_features or {}
        sat_data = fused.get("satellite") or {}

        change_score = sat_data.get("change_score")
        sat_status = str(sat_data.get("status", "UNAVAILABLE")).upper()
        insar_vel = context.metadata.get("insar_velocity_mm_yr")

        # If no active satellite deformation or change detection map is present
        if (change_score is None and insar_vel is None) or sat_status == "UNAVAILABLE":
            limitations = [
                "Sentinel-1 SAR orbit repeat interval is 12 days; no fresh pass acquired within the current 24h operational window.",
                "Satellite evidence unavailable: Absence of recent radar interferometry does not imply slope stability.",
                "Optical satellite difference mapping is clouded/unavailable during heavy monsoon overcast."
            ]

            signals = [{
                "name": "Satellite Radar / Surface Change",
                "strength": "NONE",
                "evidence": "Satellite evidence unavailable. Multi-temporal SAR coherence map has 12-day latency; no new scene acquired today.",
                "metric_value": None,
                "units": None,
            }]

            primary_finding = (
                "Satellite InSAR and optical deformation evidence is UNAVAILABLE for this 24h operational cycle. "
                "Absence of recent satellite deformation does not imply slope stability."
            )

            return AgentEvidence(
                agent_name=self.name,
                status="UNAVAILABLE",
                location=location,
                timestamp=datetime.now(timezone.utc),
                source_status="UNAVAILABLE",
                primary_finding=primary_finding,
                observations=[],
                derived_features=["satellite_evidence_unavailable", "orbital_repeat_latency_gap"],
                signals=signals,
                evidence_strength="NONE",
                data_completeness=0.0,
                limitations=limitations,
                provenance={
                    "source": "Copernicus Sentinel-1 / ISRO Satellite Archive",
                    "source_status": "UNAVAILABLE",
                    "acquisition": "PERIODIC_REPEAT_GAP",
                    "dataset": "InSAR Line-Of-Sight (LOS) Displacement",
                    "processing": "interferometric_coherence_evaluation",
                },
            )

        # When InSAR / change metric is present (e.g. from historical replay or periodic pass)
        observations = []
        derived_features = []
        if insar_vel is not None:
            vel_val = float(insar_vel)
            observations.append({
                "parameter": "insar_los_velocity",
                "value": round(vel_val, 2),
                "units": "mm/year",
                "source": "Sentinel-1 InSAR PS/SBAS"
            })
            if abs(vel_val) > 15.0:
                derived_features.append("active_satellite_detected_surface_creep")
                strength = "HIGH"
            elif abs(vel_val) > 5.0:
                derived_features.append("moderate_satellite_surface_displacement")
                strength = "MEDIUM"
            else:
                derived_features.append("sub_centimeter_baseline_displacement")
                strength = "LOW"
        else:
            c_val = float(change_score)
            observations.append({
                "parameter": "optical_sar_change_score",
                "value": round(c_val, 3),
                "units": "normalized [0-1]",
                "source": "Surface Difference Algorithm"
            })
            strength = "HIGH" if c_val > 0.6 else "MEDIUM" if c_val > 0.3 else "LOW"

        # Determine source status from data provenance
        raw_prov = sat_data.get("provenance") or sat_data.get("source_status") or sat_data.get("status")
        if isinstance(raw_prov, dict):
            raw_prov = raw_prov.get("status") or raw_prov.get("source_status")
        raw_prov_str = str(raw_prov).upper() if raw_prov else ""
        if raw_prov_str in ["AUTHENTIC", "RECONSTRUCTED", "SIMULATED", "UNAVAILABLE"]:
            source_status = raw_prov_str
        elif context.metadata.get("is_historical_replay"):
            source_status = "RECONSTRUCTED"
        else:
            source_status = "SIMULATED"

        return AgentEvidence(
            agent_name=self.name,
            status="AVAILABLE",
            location=location,
            timestamp=datetime.now(timezone.utc),
            source_status=source_status,
            observations=observations,
            derived_features=derived_features,
            signals=[{
                "name": "Satellite Radar Surface Motion",
                "strength": strength,
                "evidence": f"Satellite surface measurement recorded across ascending track.",
                "metric_value": observations[0]["value"],
                "units": observations[0]["units"],
            }],
            evidence_strength=strength,
            data_completeness=100.0,
            limitations=["12-day orbital latency applies; represents long-term creep trend rather than flash movement."],
            provenance={
                "source": "Sentinel-1 Synthetic Aperture Radar",
                "source_status": source_status,
                "acquisition": "PERIODIC_PASS",
                "dataset": "Interferometric SAR LOS Velocity",
                "processing": "multi_baseline_interferometry",
            },
        )
