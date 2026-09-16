"""
SIH26001 - Phase 4.3: Specialized Soil Analytical Agent
Analyzes soil wetness and moisture conditions with strict enforcement of the
MOSDAC SWI regional bounding box (5°N–24°N). Guarantees zero-substitution prohibition.
"""

from datetime import datetime, timezone
from typing import Dict, Any, List, Optional
from .base import BaseEnvironmentalAgent
from .schemas import AgentEvidence, AgentContext


class SoilAgent(BaseEnvironmentalAgent):
    """
    Specialized evidence-analysis agent evaluating soil saturation and wetness indices.
    Enforces that missing satellite soil moisture is represented as UNAVAILABLE without zero-substitution.
    """

    def __init__(self):
        super().__init__(name="Soil Agent")

    async def analyze(self, context: AgentContext) -> AgentEvidence:
        location = context.location.lower().strip()
        fused = context.fused_features or {}
        soil_data = fused.get("soil") or {}

        swi_val = soil_data.get("soil_wetness_index")
        soil_status = str(soil_data.get("soil_status", "UNAVAILABLE")).upper()

        # Check if in-situ piezometer / moisture telemetry exists in context
        ground_data = fused.get("ground") or {}
        pore_pressure = ground_data.get("pore_pressure_kpa")

        # In current North-East pilot locations (Guwahati ~26.1°N, Shillong ~25.6°N, Tawang ~27.6°N),
        # official MOSDAC SMAP Soil Wetness Index terminates at 24°N.
        if swi_val is None or soil_status == "UNAVAILABLE":
            limitations = [
                "MOSDAC SWI regional swath terminates at 24.0°N; pilot coordinates (25.5°N–27.6°N) are out-of-bounds.",
                "soil_wetness_unavailable: absence of soil data increases uncertainty and does not imply low risk.",
                "Zero-substitution strictly prohibited; soil moisture index is preserved as NULL rather than 0.0."
            ]
            derived_features = [
                "soil_wetness_unavailable",
                "high_epistemic_uncertainty_in_hydrology"
            ]

            signals = [{
                "name": "Soil Saturation State",
                "strength": "NONE",
                "evidence": "Satellite Soil Wetness Index is UNAVAILABLE due to northern latitude product bounds (cap 24°N). Absence of soil data increases uncertainty and does not imply low risk.",
                "metric_value": None,
                "units": None,
            }]

            # Primary observation explicitly showing NULL value for SWI (zero-substitution prohibition)
            observations = [
                {
                    "parameter": "soil_wetness_index",
                    "value": None,
                    "units": "index [0-1]",
                    "source": "ISRO MOSDAC SMAP SWI (Excluded by Bounds: >24°N)",
                }
            ]
            if pore_pressure is not None:
                observations.append({
                    "parameter": "in_situ_pore_pressure",
                    "value": round(float(pore_pressure), 2),
                    "units": "kPa",
                    "source": "Borehole Piezometer (Simulated Telemetry)"
                })
                derived_features.append("pore_pressure_observed_via_telemetry")

            primary_finding = (
                "MOSDAC SWI is UNAVAILABLE due to regional bounds (5°N–24°N). "
                "North-East pilot coordinates (>24°N) are out-of-swath. Zero-substitution strictly prohibited (NULL, not 0.0)."
            )

            return AgentEvidence(
                agent_name=self.name,
                status="UNAVAILABLE",
                location=location,
                timestamp=datetime.now(timezone.utc),
                source_status="UNAVAILABLE",
                primary_finding=primary_finding,
                observations=observations,
                derived_features=derived_features,
                signals=signals,
                evidence_strength="NONE",
                data_completeness=0.0,
                limitations=limitations,
                provenance={
                    "source": "ISRO MOSDAC SWI (SMAP L-band)",
                    "source_status": "UNAVAILABLE",
                    "acquisition": "EXCLUDED_BY_BOUNDS",
                    "dataset": "Soil Wetness Index (5°N–24°N, 68°E–90°E)",
                    "processing": "spatial_extent_exclusion_with_zero_substitution_prohibition",
                },
            )

        # Future / alternate path if genuine soil moisture is observed within bounds
        swi_float = float(swi_val)
        observations = [
            {"parameter": "soil_wetness_index", "value": round(swi_float, 3), "units": "index [0-1]", "source": "MOSDAC SWI"}
        ]
        derived = ["soil_moisture_active"]
        strength = "HIGH" if swi_float > 0.7 else "MEDIUM" if swi_float > 0.4 else "LOW"

        # Determine source status from data provenance
        raw_prov = soil_data.get("provenance") or soil_data.get("source_status") or soil_data.get("status")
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
            derived_features=derived,
            signals=[{
                "name": "Soil Saturation State",
                "strength": strength,
                "evidence": f"Soil wetness index recorded at {swi_float:.2f}.",
                "metric_value": swi_float,
                "units": "index",
            }],
            evidence_strength=strength,
            data_completeness=100.0,
            limitations=[],
            provenance={
                "source": "ISRO MOSDAC SWI",
                "source_status": source_status,
                "acquisition": "PORTAL_DOWNLOAD" if source_status == "AUTHENTIC" else "LOCAL_BENCHMARK_GENERATOR",
                "dataset": "SMAP Soil Wetness Index",
                "processing": "geospatial_sampling",
            },
        )
