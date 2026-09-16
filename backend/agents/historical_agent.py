"""
SIH26001 - Phase 4.3: Specialized Historical Analytical Agent
Performs retrospective signal comparison against documented regional landslide disasters
(June 2022 Shillong, Sept 2024 Nepal, Oct 2023 Sikkim) without claiming prediction accuracy.
"""

from datetime import datetime, timezone
from typing import Dict, Any, List, Optional
from .base import BaseEnvironmentalAgent
from .schemas import AgentEvidence, AgentContext

try:
    from api.v1.validation import HISTORICAL_VALIDATION_EVENTS
except ImportError:
    try:
        from backend.api.v1.validation import HISTORICAL_VALIDATION_EVENTS
    except ImportError:
        HISTORICAL_VALIDATION_EVENTS = []


class HistoricalAgent(BaseEnvironmentalAgent):
    """
    Specialized evidence-analysis agent correlating current meteorological and terrain
    observations with archived regional landslide disasters.
    """

    def __init__(self):
        super().__init__(name="Historical Agent")

    async def analyze(self, context: AgentContext) -> AgentEvidence:
        location = context.location.lower().strip()
        fused = context.fused_features or {}
        rain_data = fused.get("rainfall") or {}
        terrain_data = fused.get("terrain") or {}

        curr_r24h = rain_data.get("rainfall_24h_mm")
        curr_slope = terrain_data.get("slope_deg")

        # Query documented historical events from archive
        events = context.historical_events or HISTORICAL_VALIDATION_EVENTS

        # Match most geographically or contextually relevant historical disaster
        matched_event = None
        for ev in events:
            ev_loc = ev.get("location", "").lower()
            if location in ev_loc or ev.get("id", "").startswith(location):
                matched_event = ev
                break

        if not matched_event:
            return AgentEvidence(
                agent_name=self.name,
                status="UNAVAILABLE",
                location=location,
                timestamp=datetime.now(timezone.utc),
                source_status="UNAVAILABLE",
                primary_finding="Historical disaster evidence is UNAVAILABLE for this location. No geographically relevant historical failure is archived, and no arbitrary event was selected.",
                observations=[],
                derived_features=["historical_evidence_unavailable"],
                signals=[{
                    "name": "Historical Disaster Analogy",
                    "strength": "NONE",
                    "evidence": "Historical evidence unavailable: No relevant historical disaster event recorded for this location.",
                    "metric_value": None,
                    "units": None,
                }],
                evidence_strength="NONE",
                data_completeness=0.0,
                limitations=[
                    "No geographically or temporally relevant historical disaster record found in GSI inventory for this location.",
                    "The system does not fall back to unrelated regional events to prevent misleading historical analogies.",
                ],
                provenance={
                    "source": "GSI Landslide Records & IMD Hyetograph Archive",
                    "source_status": "UNAVAILABLE",
                    "acquisition": "NONE",
                    "dataset": "historical_archive",
                    "processing": "geographical_matching_null",
                },
            )

        # Extract event benchmarks
        event_title = matched_event.get("title", "Historical Landslide Event")
        incident_date = matched_event.get("incident_datetime", "Unknown Date")
        quality = matched_event.get("data_quality", "Archival Records")

        observations = [
            {"parameter": "historical_benchmark_event", "value": event_title, "units": "archive_id", "source": "GSI Disaster Inventory"},
            {"parameter": "historical_incident_date", "value": incident_date, "units": "ISO8601", "source": "IMD / GSI Records"},
            {"parameter": "historical_data_provenance", "value": quality, "units": "classification", "source": "Audit Matrix"},
        ]

        # Calculate retrospective similarity against current conditions
        derived_features = ["retrospective_signal_comparison_active"]
        similarities = []

        if curr_r24h is not None and curr_r24h >= 100.0:
            similarities.append("24h cumulative rainfall approaches historical disaster thresholds (>100 mm)")
            derived_features.append("high_rainfall_analogy_to_historical_event")
        elif curr_r24h is not None and curr_r24h >= 40.0:
            similarities.append("Moderate precipitation mirrors early-stage antecedent infiltration (T - 24h phase)")

        if curr_slope is not None and curr_slope >= 30.0:
            similarities.append("Steep escarpment morphometry matches historical failure scar slope (>30°)")
            derived_features.append("morphometric_slope_similarity_confirmed")

        # Determine evidence strength based on multi-parameter analogy
        if len(similarities) >= 2 and curr_r24h is not None and curr_r24h >= 70.0:
            evidence_strength = "HIGH"
            signal_text = f"Strong retrospective analogy with {event_title}. Current rainfall ({curr_r24h:.1f} mm) and slope ({curr_slope:.1f}°) corroborate conditions observed prior to historical failure."
        elif len(similarities) >= 1:
            evidence_strength = "MEDIUM"
            signal_text = f"Moderate retrospective correlation with {event_title}. Shared conditioning factors: {', '.join(similarities)}."
        else:
            evidence_strength = "LOW"
            signal_text = f"Baseline historical comparison with {event_title}. Current conditions do not exhibit severe historical disaster analogues."

        signals = [{
            "name": "Historical Disaster Analogy",
            "strength": evidence_strength,
            "evidence": signal_text,
            "metric_value": len(similarities),
            "units": "corroborating_factors",
        }]

        limitations = [
            "Historical comparison provides retrospective signal detection only; it does not constitute an operational forecast.",
            "Sub-daily pore pressure and kinematics in the historical benchmark are RECONSTRUCTED from GSI post-event reports.",
            "Micro-geology and drainage infrastructure may differ between historical disaster site and current monitoring point."
        ]

        return AgentEvidence(
            agent_name=self.name,
            status="AVAILABLE",
            location=location,
            timestamp=datetime.now(timezone.utc),
            source_status="RECONSTRUCTED",
            observations=observations,
            derived_features=derived_features,
            signals=signals,
            evidence_strength=evidence_strength,
            data_completeness=50.0 * sum(value is not None for value in (curr_r24h, curr_slope)),
            limitations=limitations,
            provenance={
                "source": "GSI Landslide Records & IMD Hyetograph Archive",
                "source_status": "RECONSTRUCTED",
                "acquisition": "RETROSPECTIVE_CATALOG",
                "dataset": matched_event.get("id", "historical_replay"),
                "processing": "retrospective_multi_parameter_pattern_matching",
            },
        )
