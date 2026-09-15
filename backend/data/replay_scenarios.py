from typing import List, Dict
from schemas.replay import (
    DataProvenance,
    AuthenticContext,
    ReconstructedTelemetry,
    TriggeredAlert,
    ReplayStep,
    HistoricalScenario,
    ScenarioSummary,
)
from services.risk_engine import calculate_deterministic_risk


def _build_nepal_scenario() -> HistoricalScenario:
    provenance = DataProvenance(
        source_type="reconstructed_historical_simulation",
        source_name="ICIMOD Hazard Assessment & Nepal DHM Meteorological Records",
        authentic_base=True,
        synthetic_telemetry=True,
        simulation=True,
        citation="ICIMOD Post-Disaster Analysis (Oct 2024); DHM Daily Rainfall Bulletins (Sept 2024)",
        notes="Macro-meteorological timeline and cumulative rainfall totals (>340mm) are authentic DHM/ICIMOD records. High-frequency in-situ pore pressure, tilt, and geophone vibration are counterfactual synthetic reconstructions representing low-cost IoT sensor behavior.",
    )

    steps_raw = [
        {
            "step_index": 0,
            "time_offset": "T-48h",
            "relative_hours": -48.0,
            "label": "Late-Monsoon Saturated Baseline",
            "auth": AuthenticContext(
                historical_event_date="2024-09-26 06:00 UTC",
                reporting_agency="Department of Hydrology and Meteorology (DHM), Nepal",
                recorded_rainfall_mm_24h=24.5,
                recorded_cumulative_rain_mm=45.0,
                official_damage_summary="No immediate damage reported; antecedent soils saturated by late-monsoon conditions.",
                verified_timeline_anchor="Sept 26 Morning: Monsoon trough stationary over central Nepal.",
            ),
            "tel": ReconstructedTelemetry(
                rainfall_1h_mm=3.2,
                rainfall_accum_48h_mm=45.0,
                soil_moisture_pct=42.0,
                pore_pressure_kpa=9.0,
                ground_movement_mm=0.0,
                tilt_deg=0.5,
                vibration_g=0.01,
                insar_velocity_mm_yr=8.5,
                slope_angle_deg=34.0,
            ),
            "alert_infrastructure": [],
            "alert_advisory": "Normal monitoring. Pre-monsoon drainage clear.",
        },
        {
            "step_index": 1,
            "time_offset": "T-24h",
            "relative_hours": -24.0,
            "label": "Depression Arrival & Continuous Rain",
            "auth": AuthenticContext(
                historical_event_date="2024-09-27 06:00 UTC",
                reporting_agency="DHM Nepal / ICIMOD Regional Flash Flood Guidance",
                recorded_rainfall_mm_24h=78.2,
                recorded_cumulative_rain_mm=112.0,
                official_damage_summary="Minor stream swelling in Bagmati and Roshi basins. Highway traffic running normally.",
                verified_timeline_anchor="Sept 27 Morning: Heavy rainfall warning issued for central and eastern districts.",
            ),
            "tel": ReconstructedTelemetry(
                rainfall_1h_mm=11.5,
                rainfall_accum_48h_mm=112.0,
                soil_moisture_pct=58.0,
                pore_pressure_kpa=14.2,
                ground_movement_mm=0.6,
                tilt_deg=0.7,
                vibration_g=0.02,
                insar_velocity_mm_yr=11.0,
                slope_angle_deg=34.0,
            ),
            "alert_infrastructure": [],
            "alert_advisory": "Advisory issued for heavy precipitation. Highway patrols alerted.",
        },
        {
            "step_index": 2,
            "time_offset": "T-12h",
            "relative_hours": -12.0,
            "label": "Torrents Accelerate Pore Infiltration",
            "auth": AuthenticContext(
                historical_event_date="2024-09-27 18:00 UTC",
                reporting_agency="DHM Nepal Kumaltar & Godavari Telemetry Stations",
                recorded_rainfall_mm_24h=145.0,
                recorded_cumulative_rain_mm=198.0,
                official_damage_summary="Small-scale debris flows begin blocking feeder roads in Lalitpur and Kavre.",
                verified_timeline_anchor="Sept 27 Night: Extreme cloudburst bands developing along Mahabharat range.",
            ),
            "tel": ReconstructedTelemetry(
                rainfall_1h_mm=21.0,
                rainfall_accum_48h_mm=198.0,
                soil_moisture_pct=72.5,
                pore_pressure_kpa=21.0,
                ground_movement_mm=2.1,
                tilt_deg=1.3,
                vibration_g=0.05,
                insar_velocity_mm_yr=14.0,
                slope_angle_deg=34.0,
            ),
            "alert_infrastructure": ["BP Highway Km 28 Feeder"],
            "alert_advisory": "Moderate hazard. Restrict heavy night convoy movement.",
        },
        {
            "step_index": 3,
            "time_offset": "T-6h",
            "relative_hours": -6.0,
            "label": "Cloudburst Surge — HIGH Risk Reached",
            "auth": AuthenticContext(
                historical_event_date="2024-09-28 00:00 UTC",
                reporting_agency="DHM Nepal Godavari Station (26.8 mm/hr peak recorded)",
                recorded_rainfall_mm_24h=215.0,
                recorded_cumulative_rain_mm=278.0,
                official_damage_summary="River surges past danger levels in Roshi Khola and Nakkhu River.",
                verified_timeline_anchor="Sept 28 Midnight: ICIMOD records highest 24h rainfall in 54 years.",
            ),
            "tel": ReconstructedTelemetry(
                rainfall_1h_mm=31.5,
                rainfall_accum_48h_mm=278.0,
                soil_moisture_pct=83.0,
                pore_pressure_kpa=28.5,
                ground_movement_mm=4.8,
                tilt_deg=2.8,
                vibration_g=0.14,
                insar_velocity_mm_yr=19.5,
                slope_angle_deg=34.0,
            ),
            "alert_infrastructure": ["BP Highway (Chowkidanda to Roshi)", "Bhakundebesi Bridge"],
            "alert_advisory": "ISSUE ORANGE ALERT. Halt passenger buses; alert disaster management teams.",
        },
        {
            "step_index": 4,
            "time_offset": "T-3h",
            "relative_hours": -3.0,
            "label": "Liquefaction Threshold — CRITICAL Alert",
            "auth": AuthenticContext(
                historical_event_date="2024-09-28 03:00 UTC",
                reporting_agency="Nepal Police / Kavre District Disaster Management Committee",
                recorded_rainfall_mm_24h=265.0,
                recorded_cumulative_rain_mm=325.0,
                official_damage_summary="Multiple road washouts reported; several settlements along Roshi river cut off.",
                verified_timeline_anchor="Sept 28 08:45 NPT: Emergency suspension of BP Highway transit.",
            ),
            "tel": ReconstructedTelemetry(
                rainfall_1h_mm=36.0,
                rainfall_accum_48h_mm=325.0,
                soil_moisture_pct=89.5,
                pore_pressure_kpa=33.5,
                ground_movement_mm=8.5,
                tilt_deg=5.4,
                vibration_g=0.24,
                insar_velocity_mm_yr=24.0,
                slope_angle_deg=34.0,
            ),
            "alert_infrastructure": ["BP Highway Km 42-46", "Roshi Rural Municipality Wards 7-9", "Mangaltar Settlement"],
            "alert_advisory": "CRITICAL RED WARNING. Trigger physical WiFi alarms; initiate immediate community evacuation.",
        },
        {
            "step_index": 5,
            "time_offset": "T-1h",
            "relative_hours": -1.0,
            "label": "Pre-Failure Tension Cracks & Micro-Tremors",
            "auth": AuthenticContext(
                historical_event_date="2024-09-28 05:00 UTC",
                reporting_agency="Nepal Red Cross & Local Ward Observers",
                recorded_rainfall_mm_24h=295.0,
                recorded_cumulative_rain_mm=355.0,
                official_damage_summary="Severe debris torrents engulfing vehicles near Mangaltar and Roshi.",
                verified_timeline_anchor="Sept 28 10:45 NPT: Massive mud and boulder flows actively descending.",
            ),
            "tel": ReconstructedTelemetry(
                rainfall_1h_mm=38.5,
                rainfall_accum_48h_mm=355.0,
                soil_moisture_pct=93.0,
                pore_pressure_kpa=36.5,
                ground_movement_mm=13.8,
                tilt_deg=8.8,
                vibration_g=0.36,
                insar_velocity_mm_yr=29.0,
                slope_angle_deg=34.0,
            ),
            "alert_infrastructure": ["BP Highway Severed at 4 Points", "Dhapasi Settlement Slope", "Roshi Power Substation"],
            "alert_advisory": "MAXIMUM EMERGENCY. Sound rapid siren; ban all entry; prioritize air and rope rescue.",
        },
        {
            "step_index": 6,
            "time_offset": "T-10m",
            "relative_hours": -0.16,
            "label": "Runaway Slope Acceleration",
            "auth": AuthenticContext(
                historical_event_date="2024-09-28 05:50 UTC",
                reporting_agency="Armed Police Force (APF) Nepal / Roshi River Patrol",
                recorded_rainfall_mm_24h=310.0,
                recorded_cumulative_rain_mm=370.0,
                official_damage_summary="Entire road embankment collapsed into Roshi Khola; catastrophic debris flow.",
                verified_timeline_anchor="Sept 28 11:35 NPT: High-volume debris surge cuts arterial link.",
            ),
            "tel": ReconstructedTelemetry(
                rainfall_1h_mm=29.0,
                rainfall_accum_48h_mm=370.0,
                soil_moisture_pct=95.0,
                pore_pressure_kpa=38.0,
                ground_movement_mm=18.5,
                tilt_deg=12.5,
                vibration_g=0.48,
                insar_velocity_mm_yr=33.0,
                slope_angle_deg=34.0,
            ),
            "alert_infrastructure": ["BP Highway Roshi Sector (Total Collapse)", "Chowkidanda Bridge Approach"],
            "alert_advisory": "IMMINENT CATASTROPHE. All personnel must clear valley floor and slope toes.",
        },
        {
            "step_index": 7,
            "time_offset": "T-0",
            "relative_hours": 0.0,
            "label": "Catastrophic Debris Flow & Hillslope Collapse",
            "auth": AuthenticContext(
                historical_event_date="2024-09-28 06:00 UTC",
                reporting_agency="ICIMOD Disaster Assessment & DHM Post-Event Report",
                recorded_rainfall_mm_24h=324.0,
                recorded_cumulative_rain_mm=381.2,
                official_damage_summary="Over 240 fatalities nationwide, BP Highway severed for weeks, widespread bridge destruction.",
                verified_timeline_anchor="Sept 28 11:45 NPT: Peak catastrophic event impact.",
            ),
            "tel": ReconstructedTelemetry(
                rainfall_1h_mm=22.0,
                rainfall_accum_48h_mm=381.2,
                soil_moisture_pct=96.0,
                pore_pressure_kpa=39.5,
                ground_movement_mm=24.0,
                tilt_deg=14.8,
                vibration_g=0.55,
                insar_velocity_mm_yr=35.0,
                slope_angle_deg=34.0,
            ),
            "alert_infrastructure": ["BP Highway (Complete Severance)", "Roshi Corridor Settlements", "Kumaltar Plain"],
            "alert_advisory": "DISASTER STATE. Post-impact search & rescue; deploy NDRF / Disaster Teams.",
        },
    ]

    steps: List[ReplayStep] = []
    prev_score = None

    for raw in steps_raw:
        tel = raw["tel"]
        risk = calculate_deterministic_risk(tel, prev_score=prev_score)
        prev_score = risk.risk_score

        triggered = None
        if risk.risk_level in ["HIGH", "CRITICAL"]:
            topic = f"ner/alerts/{risk.risk_level}"
            triggered = TriggeredAlert(
                alert_id=f"ALT-2024-NP{raw['step_index']:02d}",
                severity=risk.risk_level,
                risk_score=risk.risk_score,
                message=f"Landslide Warning [{risk.risk_level}]: {raw['label']}",
                timestamp=raw["auth"].historical_event_date,
                affected_infrastructure=raw["alert_infrastructure"],
                recommended_response=raw["alert_advisory"],
                mqtt_topic=topic,
            )

        steps.append(
            ReplayStep(
                step_index=raw["step_index"],
                time_offset=raw["time_offset"],
                relative_hours=raw["relative_hours"],
                label=raw["label"],
                authentic_context=raw["auth"],
                reconstructed_telemetry=tel,
                risk_assessment=risk,
                triggered_alert=triggered,
            )
        )

    return HistoricalScenario(
        id="nepal_2024_kavre",
        name="September 2024 Nepal Landslide & Debris Flow Disaster",
        region="Central Nepal — Kavrepalanchok & Roshi Corridor / BP Highway",
        coordinates={"latitude": 27.562, "longitude": 85.553},
        date_range="September 26–28, 2024",
        event_type="Monsoon Cloudburst Induced Hillslope Collapse & Torrential Debris Flow",
        description=(
            "Historical counterfactual replay of the catastrophic September 2024 Nepal disaster. "
            "Reconstructs how our multi-source early warning pipeline would have detected the progressive "
            "failure curve hours before the BP Highway was buried, triggering automated physical alarms."
        ),
        provenance=provenance,
        steps=steps,
        total_steps=len(steps),
    )


def _build_dima_hasao_scenario() -> HistoricalScenario:
    provenance = DataProvenance(
        source_type="reconstructed_historical_simulation",
        source_name="Geological Survey of India (GSI) & IMD Northeast Regional Reports",
        authentic_base=True,
        synthetic_telemetry=True,
        simulation=True,
        citation="GSI Landslide Hazard Bulletin May 2022; IMD Guwahati Special Storm Advisory",
        notes="Authentic pre-monsoon precipitation records (>400mm) and Lumding-Badarpur railway burial times. In-situ subsurface sensors are counterfactually reconstructed.",
    )

    steps_raw = [
        {
            "step_index": 0,
            "time_offset": "T-48h",
            "relative_hours": -48.0,
            "label": "Pre-Monsoon Squall Line Inflow",
            "auth": AuthenticContext(
                historical_event_date="2022-05-14 06:00 UTC",
                reporting_agency="IMD Regional Meteorological Centre, Guwahati",
                recorded_rainfall_mm_24h=35.0,
                recorded_cumulative_rain_mm=60.0,
                official_damage_summary="Continuous squall lines along Barail Hill Range.",
                verified_timeline_anchor="May 14: Northeast frontier railway operating normally.",
            ),
            "tel": ReconstructedTelemetry(
                rainfall_1h_mm=4.5,
                rainfall_accum_48h_mm=60.0,
                soil_moisture_pct=45.0,
                pore_pressure_kpa=10.0,
                ground_movement_mm=0.0,
                tilt_deg=0.5,
                vibration_g=0.01,
                insar_velocity_mm_yr=12.0,
                slope_angle_deg=38.0,
            ),
            "alert_infrastructure": [],
            "alert_advisory": "Standard monsoon readiness in Dima Hasao hill tracks.",
        },
        {
            "step_index": 1,
            "time_offset": "T-24h",
            "relative_hours": -24.0,
            "label": "Persistent Heavy Inundation",
            "auth": AuthenticContext(
                historical_event_date="2022-05-15 06:00 UTC",
                reporting_agency="Assam State Disaster Management Authority (ASDMA)",
                recorded_rainfall_mm_24h=120.0,
                recorded_cumulative_rain_mm=180.0,
                official_damage_summary="Flash flooding begins inundating Jatinga river valley.",
                verified_timeline_anchor="May 15: Warning of localized mudslides along NH-54E.",
            ),
            "tel": ReconstructedTelemetry(
                rainfall_1h_mm=18.0,
                rainfall_accum_48h_mm=180.0,
                soil_moisture_pct=65.0,
                pore_pressure_kpa=18.0,
                ground_movement_mm=1.2,
                tilt_deg=0.9,
                vibration_g=0.03,
                insar_velocity_mm_yr=16.5,
                slope_angle_deg=38.0,
            ),
            "alert_infrastructure": ["NH-54E Haflong-Silchar Link"],
            "alert_advisory": "Caution on hill railway cutting. Slow train speeds.",
        },
        {
            "step_index": 2,
            "time_offset": "T-12h",
            "relative_hours": -12.0,
            "label": "Saturated Cut-Slopes Creeping — HIGH Alert",
            "auth": AuthenticContext(
                historical_event_date="2022-05-15 18:00 UTC",
                reporting_agency="Northeast Frontier Railway (NFR) Control Room",
                recorded_rainfall_mm_24h=190.0,
                recorded_cumulative_rain_mm=290.0,
                official_damage_summary="Slopes adjacent to New Haflong yard show rapid tension cracking.",
                verified_timeline_anchor="May 15 Evening: Ballast washing away on tracks.",
            ),
            "tel": ReconstructedTelemetry(
                rainfall_1h_mm=28.0,
                rainfall_accum_48h_mm=290.0,
                soil_moisture_pct=81.0,
                pore_pressure_kpa=27.0,
                ground_movement_mm=4.5,
                tilt_deg=2.6,
                vibration_g=0.12,
                insar_velocity_mm_yr=22.0,
                slope_angle_deg=38.0,
            ),
            "alert_infrastructure": ["New Haflong Railway Station Yard", "NH-54E Section Km 72"],
            "alert_advisory": "ISSUE ORANGE ALERT. Halt passenger trains at Lumding and Badarpur.",
        },
        {
            "step_index": 3,
            "time_offset": "T-2h",
            "relative_hours": -2.0,
            "label": "Extreme Infiltration — CRITICAL Warning",
            "auth": AuthenticContext(
                historical_event_date="2022-05-16 04:00 UTC",
                reporting_agency="ASDMA & Dima Hasao District Administration",
                recorded_rainfall_mm_24h=270.0,
                recorded_cumulative_rain_mm=380.0,
                official_damage_summary="Complete hill slope detachment overlooking railway tracks.",
                verified_timeline_anchor="May 16 Morning: Train 15616 stranded at New Haflong.",
            ),
            "tel": ReconstructedTelemetry(
                rainfall_1h_mm=38.0,
                rainfall_accum_48h_mm=380.0,
                soil_moisture_pct=92.0,
                pore_pressure_kpa=35.0,
                ground_movement_mm=11.5,
                tilt_deg=7.5,
                vibration_g=0.32,
                insar_velocity_mm_yr=28.0,
                slope_angle_deg=38.0,
            ),
            "alert_infrastructure": ["New Haflong Passenger Platforms", "Track Km 44/2"],
            "alert_advisory": "CRITICAL RED WARNING. Sound physical siren. Evacuate passengers to higher ground.",
        },
        {
            "step_index": 4,
            "time_offset": "T-0",
            "relative_hours": 0.0,
            "label": "Massive Mud Inundation & Track Severance",
            "auth": AuthenticContext(
                historical_event_date="2022-05-16 06:00 UTC",
                reporting_agency="GSI North Eastern Region & Ministry of Railways",
                recorded_rainfall_mm_24h=310.0,
                recorded_cumulative_rain_mm=420.0,
                official_damage_summary="New Haflong railway station completely buried in mud; locomotive derailed by debris.",
                verified_timeline_anchor="May 16 11:30 IST: Rail link to Barak Valley severed for 2 months.",
            ),
            "tel": ReconstructedTelemetry(
                rainfall_1h_mm=25.0,
                rainfall_accum_48h_mm=420.0,
                soil_moisture_pct=95.0,
                pore_pressure_kpa=38.0,
                ground_movement_mm=21.0,
                tilt_deg=13.5,
                vibration_g=0.52,
                insar_velocity_mm_yr=32.0,
                slope_angle_deg=38.0,
            ),
            "alert_infrastructure": ["New Haflong Station Complex", "Lumding-Badarpur Mountain Railway"],
            "alert_advisory": "DISASTER STATE. IAF helicopter evacuation of stranded passengers.",
        },
    ]

    steps: List[ReplayStep] = []
    prev_score = None

    for raw in steps_raw:
        tel = raw["tel"]
        risk = calculate_deterministic_risk(tel, prev_score=prev_score)
        prev_score = risk.risk_score

        triggered = None
        if risk.risk_level in ["HIGH", "CRITICAL"]:
            topic = f"ner/alerts/{risk.risk_level}"
            triggered = TriggeredAlert(
                alert_id=f"ALT-2022-DH{raw['step_index']:02d}",
                severity=risk.risk_level,
                risk_score=risk.risk_score,
                message=f"NER Landslide Alert [{risk.risk_level}]: {raw['label']}",
                timestamp=raw["auth"].historical_event_date,
                affected_infrastructure=raw["alert_infrastructure"],
                recommended_response=raw["alert_advisory"],
                mqtt_topic=topic,
            )

        steps.append(
            ReplayStep(
                step_index=raw["step_index"],
                time_offset=raw["time_offset"],
                relative_hours=raw["relative_hours"],
                label=raw["label"],
                authentic_context=raw["auth"],
                reconstructed_telemetry=tel,
                risk_assessment=risk,
                triggered_alert=triggered,
            )
        )

    return HistoricalScenario(
        id="dima_hasao_2022",
        name="May 2022 Dima Hasao Landslide & Rail Burial (NER)",
        region="Assam, North Eastern Region — Haflong & Jatinga Valley",
        coordinates={"latitude": 25.171, "longitude": 93.023},
        date_range="May 14–16, 2022",
        event_type="Pre-Monsoon Torrential Slope Liquefaction & Railway Infrastructure Burial",
        description=(
            "Historical replay of the May 2022 disaster in Dima Hasao, Assam. "
            "Demonstrates early warning detection of rapid slope creep before the New Haflong "
            "railway yard was buried under thousands of tons of mud."
        ),
        provenance=provenance,
        steps=steps,
        total_steps=len(steps),
    )


SCENARIOS_CATALOG: Dict[str, HistoricalScenario] = {
    "nepal_2024_kavre": _build_nepal_scenario(),
    "dima_hasao_2022": _build_dima_hasao_scenario(),
}


def get_all_scenarios_summary() -> List[ScenarioSummary]:
    return [
        ScenarioSummary(
            id=s.id,
            name=s.name,
            region=s.region,
            date_range=s.date_range,
            event_type=s.event_type,
            provenance=s.provenance,
            total_steps=s.total_steps,
        )
        for s in SCENARIOS_CATALOG.values()
    ]


def get_scenario_by_id(scenario_id: str) -> HistoricalScenario:
    if scenario_id not in SCENARIOS_CATALOG:
        raise KeyError(f"Scenario '{scenario_id}' not found")
    return SCENARIOS_CATALOG[scenario_id]
