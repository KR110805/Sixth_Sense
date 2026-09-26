"""
SIH26001 - Response Planning: Multi-Factor Weighted Safe Route Engine
Generates candidate operational routes (Lower-Risk, Alternate, Fastest),
computes weighted costs incorporating hazard constraints, road restrictions,
and crowd penalties, and dynamically recalculates routes when corridors fail.
"""

from typing import List, Dict, Any, Optional
from schemas.response_planning import (
    CandidateRoute,
    RouteClassification,
    RouteRiskLevel,
    CrowdExposureLevel,
    DisasterType,
)
from services.response_planning.crowd_model import CrowdModel


# Predefined Authentic Road Corridors & Waypoint Networks in Pune District
# (Bhor, Haveli, Maval, Mulshi, Pune City, Velhe, Purandar)
CORRIDOR_WAYPOINTS = {
    # Route 1: NH-48 & Reinforced Velhe Bypass (Primary Lower-Risk Corridor)
    # Bypasses the steep unstable Varandha slope, runs along 4-lane NH-48 and elevated valley bypass
    "pune_bhor_lower_risk": [
        [18.1472, 73.8441],  # Bhor Taluka Hospital / Staging
        [18.1520, 73.8420],  # Bhor Polytechnic Shelter
        [18.1630, 73.8580],  # Bhor East Link
        [18.1720, 73.9100],  # Shirwal Junction (NH-48)
        [18.2340, 73.9010],  # Shindewadi Elevated Segment
        [18.3512, 73.8540],  # Khed-Shivapur Bypass (Dedicated Emergency Lane)
        [18.4350, 73.8200],  # Sinhagad Valley Transit Junction
        [18.4720, 73.8340],  # Katraj Viaduct (Elevated Bridge)
        [18.5284, 73.8739],  # Pune DEOC / Collectorate HQ
    ],
    # Route 2: Khed-Shivapur & Ambavane Interior Corridor (Alternate Fallback Route)
    # Secondary detour along eastern foothills, completely independent of both NH-48 toll and Varandha
    "pune_bhor_alternate": [
        [18.1472, 73.8441],  # Bhor Taluka Hospital
        [18.1380, 73.8200],  # Bhor West Bypass Road
        [18.1590, 73.7850],  # Ambavane Valley Road
        [18.2100, 73.7620],  # Velhe Foothill Connector
        [18.2980, 73.7910],  # Pabe Ghat North Foothill (Paved Section)
        [18.3850, 73.7820],  # Donje Village Staging Ground
        [18.4414, 73.7631],  # Khadakwasla High-Ground Periphery
        [18.4910, 73.8210],  # Karve Road Outskirt
        [18.5284, 73.8739],  # Pune DEOC HQ
    ],
    # Route 3: Direct SH-65 Varandha Mountain Pass (Fastest Physical Distance, but HIGH RISK)
    # Passes directly through active pore-pressure rockfall zones and landslide-prone crest
    "pune_bhor_fastest_hazard": [
        [18.1472, 73.8441],  # Bhor Taluka Hospital
        [18.1567, 73.6128],  # Varandha Ghat Crest (Active Slope Displacement Km 35-42)
        [18.1820, 73.5820],  # Mazgaon-Karanjwan Ghat Descent
        [18.2540, 73.6210],  # Bhor-Mahad Link Km 52
        [18.3920, 73.7100],  # Panshet Basin Incline
        [18.4780, 73.8050],  # Sinhagad Base Road
        [18.5284, 73.8739],  # Pune DEOC HQ
    ],
}


class RouteEngine:
    """Multi-factor weighted routing engine for disaster response."""

    DEFAULT_WEIGHTS = {
        "distance": 0.10,
        "time": 0.10,
        "hazard": 0.35,
        "crowd": 0.25,
        "road_restriction": 0.20,
    }

    @staticmethod
    def generate_candidate_routes(
        disaster_type: DisasterType,
        blocked_route_ids: Optional[List[str]] = None,
        crowd_surge_pct: float = 0.0,
        rainfall_surge_pct: float = 0.0,
        custom_weights: Optional[Dict[str, float]] = None,
    ) -> List[CandidateRoute]:
        """
        Computes 3 candidate routes (Primary Lower-Risk, Alternate, Fastest).
        Applies disaster-specific penalties and adjusts if segments are marked blocked.
        """
        blocked_ids = set(blocked_route_ids or [])
        weights = {**RouteEngine.DEFAULT_WEIGHTS, **(custom_weights or {})}

        # Disaster-specific hazard multipliers
        hazard_mult = 1.0
        if disaster_type == DisasterType.LANDSLIDE:
            hazard_mult = 1.5 + (rainfall_surge_pct / 100.0) * 0.8
        elif disaster_type == DisasterType.FLOOD:
            hazard_mult = 1.4 + (rainfall_surge_pct / 100.0) * 0.9
        elif disaster_type in [DisasterType.FIRE, DisasterType.INDUSTRIAL_CHEMICAL]:
            hazard_mult = 1.6
        elif disaster_type == DisasterType.CROWD_EMERGENCY:
            hazard_mult = 1.2

        # -------------------------------------------------------------
        # 1. PRIMARY LOWER-RISK ROUTE (NH-48 4-Lane & Velhe Bypass)
        # -------------------------------------------------------------
        r1_waypoints = CORRIDOR_WAYPOINTS["pune_bhor_lower_risk"]
        r1_crowd = CrowdModel.evaluate_route_crowd_exposure(r1_waypoints, surge_pct=crowd_surge_pct)
        r1_dist = 54.2
        r1_base_eta = 48  # minutes
        # Elevated 4-lane highway with low slope risk
        r1_base_hazard_score = 18
        r1_risk_score = min(
            100,
            int(
                (r1_base_hazard_score * hazard_mult * weights["hazard"])
                + (r1_crowd["penalty_score"] * weights["crowd"])
                + (r1_dist * 0.2 * weights["distance"])
                + (r1_base_eta * 0.2 * weights["time"])
            ),
        )
        r1_is_blocked = "route-primary-lower-risk" in blocked_ids

        r1_risk_level = RouteRiskLevel.LOW
        if r1_risk_score >= 65:
            r1_risk_level = RouteRiskLevel.HIGH
        elif r1_risk_score >= 35:
            r1_risk_level = RouteRiskLevel.MODERATE

        route_primary = CandidateRoute(
            id="route-primary-lower-risk",
            name="NH-48 Shirwal Corridor & Velhe Elevated Bypass",
            classification=RouteClassification.PRIMARY_SAFE,
            label="RECOMMENDED LOWER-RISK ROUTE",
            distance_km=r1_dist,
            eta_minutes=r1_base_eta if not r1_is_blocked else 999,
            risk_score=r1_risk_score if not r1_is_blocked else 95,
            risk_level=r1_risk_level if not r1_is_blocked else RouteRiskLevel.CRITICAL,
            crowd_exposure=r1_crowd["exposure_level"],
            hazard_exposure_summary=(
                "Bypasses active Varandha rockfall crest. 4-lane paved NH-48 with bridge clearance."
                if not r1_is_blocked
                else "CRITICAL BLOCKAGE: Highway passage obstructed by sudden mudflow / physical barrier."
            ),
            blocked_segments=["Khed-Shivapur Junction Blockage"] if r1_is_blocked else [],
            is_blocked=r1_is_blocked,
            waypoints=r1_waypoints,
            turn_by_turn=[
                "Depart Bhor Rural Medical Staging towards East via Shirwal Road (12 km)",
                "Merge onto NH-48 National Highway at Shirwal interchange (Grade separated)",
                "Proceed North on NH-48; bypass Khed-Shivapur toll plaza via emergency convoy lane (24 km)",
                "Ascend Katraj Elevated Viaduct, avoiding Katraj tunnel low-level congestion (11 km)",
                "Arrive at Pune District Emergency Operations Center / Sassoon Medical Apex (7.2 km)",
            ],
            route_color="#10B981" if not r1_is_blocked else "#DC2626",  # Emerald or Red
            dash_pattern=None if not r1_is_blocked else "6, 6",
        )

        # -------------------------------------------------------------
        # 2. ALTERNATE ROUTE (Ambavane & Foothill Bypass Corridor)
        # -------------------------------------------------------------
        r2_waypoints = CORRIDOR_WAYPOINTS["pune_bhor_alternate"]
        r2_crowd = CrowdModel.evaluate_route_crowd_exposure(r2_waypoints, surge_pct=crowd_surge_pct)
        r2_dist = 61.8
        r2_base_eta = 58
        r2_base_hazard_score = 24
        r2_risk_score = min(
            100,
            int(
                (r2_base_hazard_score * hazard_mult * weights["hazard"])
                + (r2_crowd["penalty_score"] * 0.7 * weights["crowd"])  # Less crowd on rural bypass
                + (r2_dist * 0.2 * weights["distance"])
                + (r2_base_eta * 0.2 * weights["time"])
            ),
        )
        r2_is_blocked = "route-alternate-bypass" in blocked_ids

        r2_risk_level = RouteRiskLevel.LOW
        if r2_risk_score >= 65:
            r2_risk_level = RouteRiskLevel.HIGH
        elif r2_risk_score >= 35:
            r2_risk_level = RouteRiskLevel.MODERATE

        route_alternate = CandidateRoute(
            id="route-alternate-bypass",
            name="Ambavane Foothill Connector & Donje Rural Link",
            classification=RouteClassification.ALTERNATE,
            label="ALTERNATE OPERATIONAL ROUTE",
            distance_km=r2_dist,
            eta_minutes=r2_base_eta if not r2_is_blocked else 999,
            risk_score=r2_risk_score if not r2_is_blocked else 95,
            risk_level=r2_risk_level if not r2_is_blocked else RouteRiskLevel.CRITICAL,
            crowd_exposure=r2_crowd["exposure_level"],
            hazard_exposure_summary="Rural low-traffic corridor. Adds +7.6 km, but maintains zero congestion and stable bedrock base.",
            blocked_segments=["Velhe Washout"] if r2_is_blocked else [],
            is_blocked=r2_is_blocked,
            waypoints=r2_waypoints,
            turn_by_turn=[
                "Exit Bhor via Western Ambavane Valley Road (8 km)",
                "Transit Velhe foothill corridor along reinforced secondary district road (18 km)",
                "Proceed via Donje high-ground staging ground, staying clear of Mutha riverbed (19 km)",
                "Approach Sinhagad Road connector through Karve Nagar bypass (12 km)",
                "Reach Pune Collectorate & Apex Response Staging (4.8 km)",
            ],
            route_color="#0284C7",  # Cyan / Blue
            dash_pattern="8, 6",
        )

        # -------------------------------------------------------------
        # 3. FASTEST ROUTE (Direct SH-65 Varandha Mountain Pass)
        # -------------------------------------------------------------
        r3_waypoints = CORRIDOR_WAYPOINTS["pune_bhor_fastest_hazard"]
        r3_crowd = CrowdModel.evaluate_route_crowd_exposure(r3_waypoints, surge_pct=crowd_surge_pct)
        r3_dist = 42.6  # Shortest distance
        r3_base_eta = 42  # Shortest physical drive time under dry conditions
        # Extremely high natural hazard due to steep cuts and rockfall risk
        r3_base_hazard_score = 78
        r3_risk_score = min(
            100,
            int(
                (r3_base_hazard_score * hazard_mult * 1.2 * weights["hazard"])
                + (r3_crowd["penalty_score"] * weights["crowd"])
                + (r3_dist * 0.2 * weights["distance"])
                + (r3_base_eta * 0.2 * weights["time"])
            ),
        )
        r3_is_blocked = True if ("route-fastest-hazard" in blocked_ids or disaster_type == DisasterType.LANDSLIDE) else False

        r3_risk_level = RouteRiskLevel.CRITICAL if r3_is_blocked else RouteRiskLevel.HIGH

        route_fastest = CandidateRoute(
            id="route-fastest-hazard",
            name="SH-65 Varandha Ghat Direct Ridge Pass",
            classification=RouteClassification.FASTEST,
            label="FASTEST (HIGH HAZARD CORRIDOR)",
            distance_km=r3_dist,
            eta_minutes=r3_base_eta if not r3_is_blocked else 999,
            risk_score=r3_risk_score if not r3_is_blocked else 99,
            risk_level=r3_risk_level,
            crowd_exposure=r3_crowd["exposure_level"],
            hazard_exposure_summary=(
                "CRITICAL WARNING: Passes directly through 45mm tensile slope displacement zone (Km 35-42). High pore pressure and rockfall hazard."
                if not r3_is_blocked
                else "BLOCKED CORRIDOR: 45mm crest slump & rockfall has closed SH-65. Barred for all convoys."
            ),
            blocked_segments=["SH-65 Varandha Ghat Km 35-42 Ridge Slump"],
            is_blocked=r3_is_blocked,
            waypoints=r3_waypoints,
            turn_by_turn=[
                "Head West onto SH-65 Varandha Ghat Mountain Corridor (4 km)",
                "Pass through steep rock cut zone Km 35 (HAZARD: 45mm crest movement detected)",
                "Traverse single-lane hairpin bends without catchment berms (14 km)",
                "Descend towards Panshet backwaters and Sinhagad base (16 km)",
                "Enter central Pune city via congested Swargate junction (8.6 km)",
            ],
            route_color="#DC2626" if r3_is_blocked else "#EA580C",  # Red or Orange
            dash_pattern="4, 4" if r3_is_blocked else None,
        )

        return [route_primary, route_alternate, route_fastest]
