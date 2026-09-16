"""
SIH26001 - Phase 4.3: Specialized Rainfall Analytical Agent
Analyzes short-term and antecedent precipitation, rate-of-change anomalies,
and accumulation persistence without inventing unsupported threshold exceedance claims.
"""

from datetime import datetime, timezone
from typing import Dict, Any, List, Optional
from .base import BaseEnvironmentalAgent
from .schemas import AgentEvidence, AgentContext


class RainfallAgent(BaseEnvironmentalAgent):
    """
    Specialized evidence-analysis agent evaluating multi-scale rainfall observations.
    """

    def __init__(self):
        super().__init__(name="Rainfall Agent")

    async def analyze(self, context: AgentContext) -> AgentEvidence:
        location = context.location.lower().strip()
        fused = context.fused_features or {}
        rain_data = fused.get("rainfall") or {}

        # Fallback to environmental record or context metadata if fused not populated
        if not rain_data and context.environmental_record:
            env = context.environmental_record
            rain_data = {
                "rainfall_1h_mm": env.get("rainfall_1h_mm"),
                "rainfall_24h_mm": env.get("rainfall_24h_mm"),
                "rainfall_72h_mm": env.get("rainfall_72h_mm"),
                "intensity_trend": env.get("rainfall_trend", "STEADY"),
                "anomaly_score": env.get("rainfall_anomaly_score"),
                "provenance": env.get("rainfall_provenance", "UNAVAILABLE"),
            }

        if not rain_data:
            return self.build_empty_evidence(
                location=location,
                status="UNAVAILABLE",
                source_status="UNAVAILABLE",
                reason="No rainfall telemetry or observation records found for location.",
            )

        r1h = rain_data.get("rainfall_1h_mm")
        r3h = rain_data.get("rainfall_3h_mm")
        r6h = rain_data.get("rainfall_6h_mm")
        r24h = rain_data.get("rainfall_24h_mm")
        r72h = rain_data.get("rainfall_72h_mm")
        if all(value is None for value in (r1h, r3h, r6h, r24h, r72h)):
            return self.build_empty_evidence(
                location=location,
                status="UNAVAILABLE",
                source_status="UNAVAILABLE",
                reason="Rainfall record contains no measured values; no hourly or accumulation values were inferred.",
            )
        trend = str(rain_data.get("intensity_trend", "STEADY")).upper()
        anomaly_score = rain_data.get("anomaly_score")

        # 1. Observations
        observations = [
            {"parameter": "1h_rainfall_intensity", "value": round(r1h, 2) if r1h is not None else None, "units": "mm/hr", "source": "IMD / GSMaP"},
            {"parameter": "3h_accumulation", "value": round(r3h, 2) if r3h is not None else None, "units": "mm", "source": "GSMaP Rolling Sum"},
            {"parameter": "6h_accumulation", "value": round(r6h, 2) if r6h is not None else None, "units": "mm", "source": "GSMaP Multi-Hour Aggregation"},
            {"parameter": "24h_cumulative_precipitation", "value": round(r24h, 2) if r24h is not None else None, "units": "mm", "source": "IMD Daily Bulletin / GSMaP"},
            {"parameter": "72h_antecedent_precipitation", "value": round(r72h, 2) if r72h is not None else None, "units": "mm", "source": "GSMaP Multi-Day Infiltration"},
            {"parameter": "precipitation_trend", "value": trend, "units": "categorical", "source": "Trend Engine"},
        ]

        # 2. Derived Features
        derived_features = []
        if r1h is not None and r1h >= 35.0:
            derived_features.append("extreme_cloudburst_rate")
        elif r1h is not None and r1h >= 15.0:
            derived_features.append("high_short_term_intensity")
        elif r1h is not None and r1h > 0.0:
            derived_features.append("low_to_moderate_precipitation")

        if r24h is not None and r24h >= 150.0:
            derived_features.append("severe_24h_overburden_saturation")
        elif r24h is not None and r24h >= 80.0:
            derived_features.append("elevated_24h_accumulation")

        if r72h is not None and r72h >= 250.0:
            derived_features.append("sustained_72h_antecedent_infiltration")

        if trend == "ACCELERATING":
            derived_features.append("rapid_precipitation_surge")
        elif trend == "DECELERATING":
            derived_features.append("easing_precipitation_forcing")

        # 3. Signals & Evidence Strength
        signals = []
        if (r1h is not None and r1h >= 20.0) or (r24h is not None and r24h >= 120.0) or (r1h is not None and r24h is not None and r1h >= 10.0 and r24h >= 70.0):
            evidence_strength = "HIGH"
            signal_desc = f"Heavy precipitation detected: {r1h:.1f} mm/hr with {r24h:.1f} mm 24h accumulation."
        elif (r1h is not None and r1h >= 5.0) or (r24h is not None and r24h >= 35.0):
            evidence_strength = "MEDIUM"
            signal_desc = f"Moderate rainfall observed: {r1h:.1f} mm/hr, {r24h:.1f} mm 24h accumulation."
        elif (r1h is not None and r1h > 0.0) or (r24h is not None and r24h > 0.0):
            evidence_strength = "LOW"
            signal_desc = f"Light rainfall recorded: {r1h:.1f} mm/hr, {r24h:.1f} mm 24h accumulation."
        else:
            evidence_strength = "NONE"
            signal_desc = "Measured rainfall is zero in the available observation window."

        signals.append({
            "name": "Rainfall Hazard Forcing",
            "strength": evidence_strength,
            "evidence": signal_desc,
            "metric_value": r1h,
            "units": "mm/hr",
        })

        limitations = [
            "Regional meteorological observation represents grid/district scale; localized micro-climate rain bursts may vary.",
            "No localized empirical rainfall threshold configured; evaluated as relative physical precipitation index."
        ]

        source_status = rain_data.get("provenance", "UNAVAILABLE")
        if "SIMULAT" in source_status.upper():
            source_status = "SIMULATED"
        elif "RECONSTRUCT" in source_status.upper():
            source_status = "RECONSTRUCTED"
        elif "AUTHENTIC" in source_status.upper():
            source_status = "AUTHENTIC"
        else:
            source_status = "UNAVAILABLE"

        return AgentEvidence(
            agent_name=self.name,
            status="AVAILABLE",
            location=location,
            timestamp=datetime.now(timezone.utc),
            source_status=source_status,
            observations=observations,
            derived_features=derived_features,
            signals=signals,
            evidence_strength=evidence_strength,
            data_completeness=round(100.0 * sum(value is not None for value in (r1h, r3h, r6h, r24h, r72h)) / 5, 1),
            limitations=limitations,
            provenance={
                "source": "IMD AWS & ISRO MOSDAC GSMaP",
                "source_status": source_status,
                "acquisition": "CACHED BULLETIN & LOCAL BENCHMARK",
                "dataset": "IMD District Rain / GSMAP_ISRO Rain (0.1°)",
                "processing": "Multi-temporal window accumulation & rate-of-change trend analysis",
            },
        )
