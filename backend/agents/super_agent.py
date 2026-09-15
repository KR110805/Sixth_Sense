"""
SIH26001 - Phase 4.3: Super Agent Synthesis & Evidence Correlation Engine
Correlates multi-channel evidence, detects physical conflicts, audits missing data gaps,
and generates cautious SOP recommendations while preserving deterministic Risk Engine authority.
"""

import os
import json
import logging
from datetime import datetime, timezone
from typing import Dict, Any, List, Optional
from .schemas import AgentEvidence, SuperAgentAnalysis

logger = logging.getLogger("sih26001.agents.super_agent")


class SuperAgent:
    """
    Super Agent for cross-channel evidence correlation and physical conflict detection.
    Strictly forbidden from calculating or altering numeric risk scores.
    """

    def __init__(self):
        self.openai_api_key = os.getenv("OPENAI_API_KEY")
        self.client = None
        if self.openai_api_key:
            try:
                import openai
                self.client = openai.AsyncOpenAI(api_key=self.openai_api_key)
            except Exception as e:
                logger.warning(f"Could not initialize OpenAI client: {e}. Running in deterministic mode.")

    async def synthesize(
        self,
        location: str,
        agents_evidence: Dict[str, AgentEvidence],
        risk_engine_data: Dict[str, Any],
    ) -> SuperAgentAnalysis:
        """
        Synthesizes multi-source evidence into a cohesive, auditable analysis.
        """
        # 1. Evaluate Channel Strengths and Availability
        channel_strengths: Dict[str, str] = {}
        available_count = 0
        missing_evidence: List[str] = []
        dominant_signals: List[str] = []
        supporting_signals: List[str] = []
        conflicting_signals: List[str] = []
        collected_limitations: List[str] = []
        all_provenance: List[Dict[str, Any]] = []

        total_expected_channels = 6  # rainfall, soil, terrain, satellite, historical, sensor

        for key, evidence in agents_evidence.items():
            channel_strengths[key] = evidence.evidence_strength
            if evidence.provenance:
                all_provenance.append(evidence.provenance)
            if evidence.limitations:
                collected_limitations.extend(evidence.limitations)

            if evidence.status in ["AVAILABLE", "PARTIAL"]:
                available_count += 1
            else:
                missing_evidence.append(f"{evidence.agent_name} ({evidence.limitations[0] if evidence.limitations else 'Data unavailable'})")

        evidence_coverage_pct = round((available_count / total_expected_channels) * 100.0, 1)

        # 2. Extract Key Channel States
        rain_ev = agents_evidence.get("rainfall")
        soil_ev = agents_evidence.get("soil")
        terrain_ev = agents_evidence.get("terrain")
        sat_ev = agents_evidence.get("satellite")
        hist_ev = agents_evidence.get("historical")
        sensor_ev = agents_evidence.get("sensor")

        rain_strength = rain_ev.evidence_strength if rain_ev else "NONE"
        terrain_strength = terrain_ev.evidence_strength if terrain_ev else "NONE"
        sensor_strength = sensor_ev.evidence_strength if sensor_ev else "NONE"
        hist_strength = hist_ev.evidence_strength if hist_ev else "NONE"

        # 3. Deterministic Evidence Correlation
        if rain_strength in ["HIGH", "MEDIUM"]:
            supporting_signals.append(f"Precipitation forcing: {rain_ev.signals[0]['evidence'] if rain_ev and rain_ev.signals else 'Active rain detected'}")
        if terrain_strength in ["HIGH", "MEDIUM"]:
            supporting_signals.append(f"Gravitational susceptibility: {terrain_ev.signals[0]['evidence'] if terrain_ev and terrain_ev.signals else 'Steep topography'}")
        if hist_strength in ["HIGH", "MEDIUM"]:
            supporting_signals.append(f"Historical analogy: {hist_ev.signals[0]['evidence'] if hist_ev and hist_ev.signals else 'Precedent disaster similarity'}")
        if sensor_strength in ["HIGH", "MEDIUM"]:
            supporting_signals.append(f"In-situ telemetry: {sensor_ev.signals[0]['evidence'] if sensor_ev and sensor_ev.signals else 'Elevated movement observed'}")

        # Dominant signals identification
        if rain_strength == "HIGH" and terrain_strength == "HIGH":
            dominant_signals.append("Coupled Rainfall Infiltration & Steep Topography")
        elif rain_strength == "HIGH":
            dominant_signals.append("Intense Short-Term / Antecedent Precipitation")
        elif terrain_strength == "HIGH":
            dominant_signals.append("Severe Gravitational Escarpment Susceptibility")
        elif sensor_strength == "HIGH":
            dominant_signals.append("Active Subsurface Shear Strain Displacement")
        else:
            dominant_signals.append("Quiescent Baseline Environmental State")

        # 4. Conflict Detection
        # Case A: Environmental forcing is high, but sensor movement is quiescent
        if (rain_strength == "HIGH" or terrain_strength == "HIGH") and sensor_strength in ["LOW", "NONE"]:
            conflicting_signals.append(
                "Environmental forcing (rainfall / terrain) is elevated, but no abnormal movement is currently detected in simulated sensor telemetry."
            )
        # Case B: Significant sensor movement without rainfall
        if sensor_strength == "HIGH" and rain_strength in ["LOW", "NONE"]:
            conflicting_signals.append(
                "Significant sensor displacement recorded without substantial precipitation forcing; potential seismic, toe excavation, or sensor artifact."
            )

        # 5. Risk Interpretation & Recommended Actions
        risk_score = risk_engine_data.get("risk_score", 50)
        risk_level = risk_engine_data.get("risk_level", "MODERATE")

        if risk_score >= 80:
            risk_interpretation = (
                f"CRITICAL hazard state (Deterministic Score: {risk_score}/100). "
                f"Multiple physical channels exhibit strong corroboration between rainfall surge and steep terrain."
            )
            recommended_actions = [
                "Issue immediate Red Landslide Warning to State Disaster Management Authority (SDMA).",
                "Recommend vehicular transit restrictions along exposed arterial highway corridors.",
                "Initiate pre-emptive evacuation advisories for settlements situated beneath critical scarp slopes.",
                "Increase IoT sensor telemetry polling cadence to high-frequency mode (0.5 Hz).",
                "Activate local physical alarm sirens and automated emergency dispatch channels."
            ]
        elif risk_score >= 60:
            risk_interpretation = (
                f"HIGH hazard state (Deterministic Score: {risk_score}/100). "
                f"Environmental forcing is elevated with high rainfall accumulation on susceptible escarpment topography."
            )
            recommended_actions = [
                "Issue Orange Landslide Watch to District Disaster Management Cell and public works departments.",
                "Deploy road maintenance inspection patrols along primary drainage culverts and cut-slopes.",
                "Monitor borehole extensometer and piezometer telemetry for rate-of-displacement acceleration.",
                "Verify backup emergency power and communication status for local WiFi alarm nodes."
            ]
        elif risk_score >= 30:
            risk_interpretation = (
                f"MODERATE hazard state (Deterministic Score: {risk_score}/100). "
                f"Environmental parameters remain within manageable operational thresholds with localized monitoring required."
            )
            recommended_actions = [
                "Maintain standard 1.0 Hz telemetry acquisition and regular data validation.",
                "Review rolling 72h antecedent rainfall forecasts from regional meteorological bulletins.",
                "Conduct routine visual slope stability checks during scheduled patrol rounds."
            ]
        else:
            risk_interpretation = (
                f"LOW hazard state (Deterministic Score: {risk_score}/100). "
                f"All physical indicators reflect stable, quiescent baseline conditions."
            )
            recommended_actions = [
                "Continue standard continuous environmental background monitoring.",
                "No emergency operational intervention required at this time."
            ]

        data_quality_summary = (
            f"Evidence coverage is {evidence_coverage_pct}% ({available_count}/{total_expected_channels} channels active). "
            f"Wide-area soil moisture and high-frequency optical satellite differencing are unobserved, increasing epistemic uncertainty."
        )

        summary = (
            f"Multi-source evidence correlation for {location.title()} indicates a {risk_level} operational posture. "
            f"Dominant drivers: {', '.join(dominant_signals)}. "
            f"{'Conflicting signals detected between surface forcing and in-situ telemetry.' if conflicting_signals else 'Corroborating channels demonstrate consistent physical alignment.'}"
        )

        # 6. Optional LLM Refinement under Strict Invariants
        llm_used = False
        if self.client:
            try:
                llm_summary, llm_interpretation = await self._query_llm_synthesis(
                    location=location,
                    risk_score=risk_score,
                    risk_level=risk_level,
                    channel_strengths=channel_strengths,
                    dominant_signals=dominant_signals,
                    conflicting_signals=conflicting_signals,
                    missing_evidence=missing_evidence,
                )
                if llm_summary and llm_interpretation:
                    summary = llm_summary
                    risk_interpretation = llm_interpretation
                    llm_used = True
            except Exception as e:
                logger.warning(f"LLM synthesis query failed: {e}. Falling back to deterministic synthesis.")

        return SuperAgentAnalysis(
            summary=summary,
            dominant_signals=dominant_signals,
            supporting_signals=supporting_signals,
            conflicting_signals=conflicting_signals,
            missing_evidence=missing_evidence,
            data_quality_summary=data_quality_summary,
            risk_interpretation=risk_interpretation,
            recommended_actions=recommended_actions,
            limitations=list(set(collected_limitations)),
            provenance=all_provenance,
            evidence_coverage_pct=evidence_coverage_pct,
            channel_strengths=channel_strengths,
            deterministic_risk_preserved=True,
            llm_used=llm_used,
        )

    async def _query_llm_synthesis(
        self,
        location: str,
        risk_score: int,
        risk_level: str,
        channel_strengths: Dict[str, str],
        dominant_signals: List[str],
        conflicting_signals: List[str],
        missing_evidence: List[str],
    ) -> tuple[Optional[str], Optional[str]]:
        """
        Executes strict zero-hallucination prompt against OpenAI if configured.
        """
        system_prompt = (
            "You are an evidence synthesis assistant for a landslide early-warning prototype in the North Eastern Region of India.\n"
            "You must ONLY use the supplied structured evidence.\n"
            "Never invent sensor values, rainfall amounts, terrain measurements, historical events, probabilities, confidence percentages, or risk scores.\n"
            "Never calculate a final risk score. The deterministic risk engine is authoritative.\n"
            "Missing data means uncertainty, not safety.\n"
            "If evidence conflicts, report the conflict concisely.\n"
            "Keep summaries professional, cautious, and appropriate for emergency decision support.\n"
            "Return valid JSON with keys 'summary' and 'risk_interpretation'."
        )

        user_content = json.dumps({
            "location": location,
            "deterministic_risk_score": risk_score,
            "deterministic_risk_level": risk_level,
            "channel_strengths": channel_strengths,
            "dominant_signals": dominant_signals,
            "conflicting_signals": conflicting_signals,
            "missing_evidence": missing_evidence,
        })

        response = await self.client.chat.completions.create(
            model="gpt-4o-mini",
            messages=[
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_content},
            ],
            temperature=0.2,
            response_format={"type": "json_object"},
            timeout=8.0,
        )
        data = json.loads(response.choices[0].message.content)
        return data.get("summary"), data.get("risk_interpretation")
