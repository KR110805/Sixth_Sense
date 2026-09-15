"""
SIH26001 - Phase 4.2: Risk Explainer Module
Generates human-readable, deterministic explanations of landslide risk scores,
factor breakdowns, and counterfactual scenario impacts without LLM hallucinations.
"""

from typing import List, Dict, Any
from .types import RiskAssessmentOutput, ContributingFactor, WhatIfScenarioOutput


class RiskExplainer:
    """
    Translates numeric multi-source risk calculations into transparent,
    auditable explanations for emergency managers and panel reviewers.
    """

    @classmethod
    def generate_detailed_explanation(cls, assessment: RiskAssessmentOutput) -> Dict[str, Any]:
        """
        Builds a comprehensive breakdown of the assessment.
        """
        score = assessment.risk_score
        level = assessment.risk_level
        drivers = assessment.top_contributing_factors

        # Driver narratives
        driver_narratives = []
        for i, d in enumerate(drivers, 1):
            driver_narratives.append(
                f"Rank {i}: {d.name} ({d.score_contribution} pts, {d.weight_pct}% weight). "
                f"Status: {d.severity}. {d.description}"
            )

        # Missing data narrative
        missing = assessment.data_quality.missing_features
        if missing:
            missing_narrative = (
                f"Note on Data Availability: {len(missing)} channels unavailable ({', '.join(missing)}). "
                f"Per strict provenance rules, unavailable values are NOT fabricated and NOT converted to zero. "
                f"Active channels were normalized dynamically."
            )
        else:
            missing_narrative = "All channels active and valid."

        # Actionable recommendation
        if level == "CRITICAL":
            recommendation = "Immediate emergency alert. Verify slope extensometers and prepare high-risk zone evacuation standby."
        elif level == "HIGH":
            recommendation = "High hazard alert. Intensify real-time monitoring frequency and notify local district disaster management."
        elif level == "MODERATE":
            recommendation = "Advisory monitoring. Continuous tracking of rain gauge accumulation and pore water pressure trends."
        else:
            recommendation = "Normal baseline monitoring. All environmental and kinematic indicators remain within safe thresholds."

        return {
            "location": assessment.location,
            "timestamp": assessment.timestamp.isoformat(),
            "risk_score": score,
            "risk_level": level,
            "trend": assessment.trend,
            "summary": assessment.explanation,
            "driver_narratives": driver_narratives,
            "missing_data_narrative": missing_narrative,
            "operational_recommendation": recommendation,
            "model_version": assessment.model_version,
            "disclaimer": "This numeric risk score is an assessment index derived from physical/statistical modeling, NOT an operational prediction probability.",
        }

    @classmethod
    def explain_scenario(cls, scenario: WhatIfScenarioOutput) -> str:
        """
        Explains counterfactual what-if simulation results.
        """
        delta = scenario.delta_score
        sign = "+" if delta >= 0 else ""
        return (
            f"Counterfactual simulation for {scenario.location.upper()}: "
            f"Risk score shifted by {sign}{delta} points (from {scenario.baseline_score}/100 [{scenario.baseline_level}] "
            f"to {scenario.scenario_score}/100 [{scenario.scenario_level}]). "
            f"Key simulated alterations: {', '.join(scenario.changed_factors)}."
        )
