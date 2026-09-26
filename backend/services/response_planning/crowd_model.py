"""
SIH26001 - Response Planning: Crowd Spatial Intelligence & Bottleneck Simulation Model
Provides spatial polygon aggregation, crowd-risk-road multi-layer overlays,
bottleneck detection, time slicing (T+0 to T+60), and 3D elevation modeling.
"""

from typing import List, Dict, Any, Optional
from schemas.response_planning import (
    CrowdHotspot,
    CrowdExposureLevel,
    CrowdZone,
    CrowdObservation,
)


PUNE_CROWD_HOTSPOTS = [
    {
        "id": "hotspot-bhor-bazaar",
        "name": "Bhor Main Bazaar & ST Bus Stand Junction",
        "coords": [18.1510, 73.8430],
        "radius_meters": 350,
        "base_density": CrowdExposureLevel.MODERATE,
        "density_penalty": 15,
        "estimated_people": 2400,
        "bottleneck_warning": True,
        "recommended_action": "Deploy Home Guard to divert civilian two-wheelers to Bypass Road 2",
    },
    {
        "id": "hotspot-varandha-approach",
        "name": "Varandha Ghat Base Camp & Heavy Vehicle Queue",
        "coords": [18.1550, 73.6500],
        "radius_meters": 600,
        "base_density": CrowdExposureLevel.HIGH,
        "density_penalty": 35,
        "estimated_people": 1100,
        "bottleneck_warning": True,
        "recommended_action": "Bar all multi-axle freight; clear dedicated lane for emergency ambulances",
    },
    {
        "id": "hotspot-khed-shivapur-toll",
        "name": "Khed-Shivapur Toll Plaza Bottleneck (NH-48)",
        "coords": [18.3512, 73.8540],
        "radius_meters": 500,
        "base_density": CrowdExposureLevel.HIGH,
        "density_penalty": 30,
        "estimated_people": 4200,
        "bottleneck_warning": True,
        "recommended_action": "Open dedicated green corridor booms for NDRF & SDRF convoys",
    },
    {
        "id": "hotspot-swargate-transit",
        "name": "Swargate Multimodal Transit Junction (Pune City)",
        "coords": [18.5018, 73.8580],
        "radius_meters": 450,
        "base_density": CrowdExposureLevel.CRITICAL,
        "density_penalty": 60,
        "estimated_people": 9500,
        "bottleneck_warning": True,
        "recommended_action": "Reroute outbound evacuation buses through Sinhagad Road connector",
    },
    {
        "id": "hotspot-alandi-corridor",
        "name": "Alandi Indrayani River Ghat & Pilgrim Corridor",
        "coords": [18.6750, 73.8960],
        "radius_meters": 700,
        "base_density": CrowdExposureLevel.HIGH,
        "density_penalty": 35,
        "estimated_people": 8500,
        "bottleneck_warning": True,
        "recommended_action": "Implement one-way pedestrian circulation away from riverfront causeways",
    },
]

# Spatial Polygons for Mountain / Ghat / Highway Corridors in Pune District
PUNE_SPATIAL_CROWD_ZONES_DATA = [
    {
        "zone_id": "zone-varandha-ghat",
        "name": "Varandha Ghat Mountain Pass & Ridge Corridor",
        "taluka": "Bhor",
        "polygon": [
            [18.1450, 73.6100],
            [18.1680, 73.6150],
            [18.1720, 73.6550],
            [18.1480, 73.6600],
            [18.1450, 73.6100],
        ],
        "center": [18.1550, 73.6350],
        "elevation_m": 845.0,
        "area_sq_m": 620000.0,
        "base_people": 1250,
        "base_density_level": CrowdExposureLevel.HIGH,
        "trend": "INCREASING",
        "is_bottleneck": True,
        "bottleneck_reason": "Narrow single-lane mountain cut with 45mm crest slump meets evacuation traffic queue",
        "recommended_action": "Bar all commercial freight; establish one-way downward flow and police radio checkpost",
        "associated_roads": ["SH-65 Varandha Pass", "Bhor-Mahad Link"],
        "associated_incidents": ["INC-PUN-001"],
        "time_multipliers": {"T+0": 0.85, "T+15": 1.0, "T+30": 1.35, "T+45": 1.70, "T+60": 2.10},
    },
    {
        "zone_id": "zone-bhor-bazaar",
        "name": "Bhor Town Central Bazaar & ST Terminal",
        "taluka": "Bhor",
        "polygon": [
            [18.1420, 73.8320],
            [18.1600, 73.8340],
            [18.1610, 73.8550],
            [18.1430, 73.8530],
            [18.1420, 73.8320],
        ],
        "center": [18.1510, 73.8430],
        "elevation_m": 625.0,
        "area_sq_m": 480000.0,
        "base_people": 2800,
        "base_density_level": CrowdExposureLevel.MODERATE,
        "trend": "STABLE",
        "is_bottleneck": False,
        "bottleneck_reason": None,
        "recommended_action": "Home Guard deployment to divert civilian two-wheelers onto Shirwal bypass",
        "associated_roads": ["SH-65 Town Section", "Shirwal-Bhor Road"],
        "associated_incidents": [],
        "time_multipliers": {"T+0": 1.0, "T+15": 1.05, "T+30": 1.10, "T+45": 1.08, "T+60": 0.95},
    },
    {
        "zone_id": "zone-shirwal-junction",
        "name": "Shirwal Interchange & NH-48 Gateway",
        "taluka": "Bhor / Khandala Border",
        "polygon": [
            [18.1620, 73.8950],
            [18.1820, 73.8970],
            [18.1850, 73.9250],
            [18.1650, 73.9230],
            [18.1620, 73.8950],
        ],
        "center": [18.1720, 73.9100],
        "elevation_m": 605.0,
        "area_sq_m": 550000.0,
        "base_people": 4500,
        "base_density_level": CrowdExposureLevel.MODERATE,
        "trend": "STABLE",
        "is_bottleneck": False,
        "bottleneck_reason": None,
        "recommended_action": "Clear eastern grade-separated ramp for high-speed emergency relief convoys",
        "associated_roads": ["NH-48 National Highway", "SH-65 Eastern Connector"],
        "associated_incidents": [],
        "time_multipliers": {"T+0": 0.95, "T+15": 1.0, "T+30": 1.05, "T+45": 1.10, "T+60": 1.15},
    },
    {
        "zone_id": "zone-mulshi-tamhini",
        "name": "Mulshi Taluka — Tamhini Ghat Fog Corridor (MH-SH-70)",
        "taluka": "Mulshi",
        "polygon": [
            [18.4950, 73.4800],
            [18.5450, 73.4900],
            [18.5400, 73.5400],
            [18.4900, 73.5350],
            [18.4950, 73.4800],
        ],
        "center": [18.5200, 73.5100],
        "elevation_m": 720.0,
        "area_sq_m": 750000.0,
        "base_people": 1600,
        "base_density_level": CrowdExposureLevel.MODERATE,
        "trend": "INCREASING",
        "is_bottleneck": True,
        "bottleneck_reason": "Dense cloud base (<30m visibility) and waterfall runoff reduce dual carriage to alternating single lane",
        "recommended_action": "Restrict tourist vehicles at Paud post; permit only 4x4 emergency utility teams",
        "associated_roads": ["MH-SH-70 Tamhini Ghat Road"],
        "associated_incidents": ["INC-PUN-004"],
        "time_multipliers": {"T+0": 0.90, "T+15": 1.0, "T+30": 1.25, "T+45": 1.45, "T+60": 1.60},
    },
    {
        "zone_id": "zone-maval-kamshet",
        "name": "Maval Taluka — Kamshet Foothill Transit Sector",
        "taluka": "Maval",
        "polygon": [
            [18.7300, 73.5300],
            [18.7750, 73.5400],
            [18.7700, 73.5900],
            [18.7250, 73.5800],
            [18.7300, 73.5300],
        ],
        "center": [18.7500, 73.5600],
        "elevation_m": 640.0,
        "area_sq_m": 510000.0,
        "base_people": 950,
        "base_density_level": CrowdExposureLevel.LOW,
        "trend": "STABLE",
        "is_bottleneck": False,
        "bottleneck_reason": None,
        "recommended_action": "Maintain standby staging for NDRF 5th Battalion column mobilization",
        "associated_roads": ["Old Mumbai-Pune Highway", "Pawana Foothill Link"],
        "associated_incidents": [],
        "time_multipliers": {"T+0": 1.0, "T+15": 1.0, "T+30": 1.05, "T+45": 1.05, "T+60": 1.10},
    },
    {
        "zone_id": "zone-lonavala-khandala",
        "name": "Lonavala & Khandala Ghat (Bor Ghat Ridge Descent)",
        "taluka": "Maval",
        "polygon": [
            [18.7350, 73.3700],
            [18.7800, 73.3800],
            [18.7750, 73.4250],
            [18.7300, 73.4150],
            [18.7350, 73.3700],
        ],
        "center": [18.7550, 73.3950],
        "elevation_m": 680.0,
        "area_sq_m": 820000.0,
        "base_people": 3800,
        "base_density_level": CrowdExposureLevel.HIGH,
        "trend": "INCREASING",
        "is_bottleneck": True,
        "bottleneck_reason": "Steep ghat gradient combined with heavy monsoon mist and expressway diversion load",
        "recommended_action": "Activate Highway Police speed governors; divert light vehicles to old NH-48 ghat bypass",
        "associated_roads": ["Mumbai-Pune Expressway Ghat", "Old NH-48 Bor Ghat"],
        "associated_incidents": [],
        "time_multipliers": {"T+0": 0.85, "T+15": 1.0, "T+30": 1.30, "T+45": 1.65, "T+60": 1.95},
    },
    {
        "zone_id": "zone-alandi-ghat",
        "name": "Alandi Indrayani Riverfront & Pilgrimage Corridor",
        "taluka": "Haveli / Khed",
        "polygon": [
            [18.6650, 73.8820],
            [18.6850, 73.8850],
            [18.6880, 73.9100],
            [18.6680, 73.9080],
            [18.6650, 73.8820],
        ],
        "center": [18.6750, 73.8960],
        "elevation_m": 570.0,
        "area_sq_m": 420000.0,
        "base_people": 8500,
        "base_density_level": CrowdExposureLevel.CRITICAL,
        "trend": "INCREASING",
        "is_bottleneck": True,
        "bottleneck_reason": "Narrow river causeways restricted by seasonal high water discharge; pedestrian surge > 3.5 p/sqm",
        "recommended_action": "Activate one-way pedestrian circulation away from riverbank; open temple perimeter grounds",
        "associated_roads": ["Alandi-Dehu Road", "Indrayani River Causeway"],
        "associated_incidents": ["CROWD-PUN-001"],
        "time_multipliers": {"T+0": 0.90, "T+15": 1.0, "T+30": 1.20, "T+45": 1.40, "T+60": 1.60},
    },
    {
        "zone_id": "zone-khed-shivapur",
        "name": "Khed-Shivapur Toll Plaza Bottleneck (NH-48)",
        "taluka": "Haveli",
        "polygon": [
            [18.3410, 73.8420],
            [18.3610, 73.8440],
            [18.3620, 73.8660],
            [18.3420, 73.8640],
            [18.3410, 73.8420],
        ],
        "center": [18.3512, 73.8540],
        "elevation_m": 615.0,
        "area_sq_m": 390000.0,
        "base_people": 4200,
        "base_density_level": CrowdExposureLevel.HIGH,
        "trend": "STABLE",
        "is_bottleneck": True,
        "bottleneck_reason": "Toll plaza queue and lane convergence causes slow multi-kilometer tailback",
        "recommended_action": "Open dedicated green corridor emergency booms 1 & 2 for SDRF/NDRF convoys",
        "associated_roads": ["NH-48 National Highway"],
        "associated_incidents": [],
        "time_multipliers": {"T+0": 0.95, "T+15": 1.0, "T+30": 1.15, "T+45": 1.25, "T+60": 1.30},
    },
    {
        "zone_id": "zone-swargate-apex",
        "name": "Swargate Multimodal Transit Hub (Pune City)",
        "taluka": "Pune City",
        "polygon": [
            [18.4920, 73.8450],
            [18.5120, 73.8480],
            [18.5150, 73.8720],
            [18.4950, 73.8700],
            [18.4920, 73.8450],
        ],
        "center": [18.5018, 73.8580],
        "elevation_m": 560.0,
        "area_sq_m": 520000.0,
        "base_people": 9500,
        "base_density_level": CrowdExposureLevel.CRITICAL,
        "trend": "INCREASING",
        "is_bottleneck": True,
        "bottleneck_reason": "Major bus terminal and road intersection absorbing south-bound suburban commuter surge",
        "recommended_action": "Divert inter-city evacuation convoys to Sinhagad bypass and Katraj viaduct",
        "associated_roads": ["Satara Road", "Sinhagad Connector", "Shivaji Road"],
        "associated_incidents": [],
        "time_multipliers": {"T+0": 0.90, "T+15": 1.0, "T+30": 1.20, "T+45": 1.35, "T+60": 1.50},
    },
]


def point_in_polygon(point: List[float], polygon: List[List[float]]) -> bool:
    """Ray-casting algorithm for 2D point-in-polygon containment."""
    lat, lng = point[0], point[1]
    inside = False
    n = len(polygon)
    if n < 3:
        return False

    p1_lat, p1_lng = polygon[0]
    for i in range(1, n + 1):
        p2_lat, p2_lng = polygon[i % n]
        if min(p1_lng, p2_lng) < lng <= max(p1_lng, p2_lng):
            if lat <= max(p1_lat, p2_lat):
                if p1_lng != p2_lng:
                    xinters = (lng - p1_lng) * (p2_lat - p1_lat) / (p2_lng - p1_lng) + p1_lat
                    if p1_lat == p2_lat or lat <= xinters:
                        inside = not inside
        p1_lat, p1_lng = p2_lat, p2_lng

    return inside


class CrowdModel:
    """Crowd density calculation, spatial polygon aggregation, and intervention simulation."""

    @staticmethod
    def get_crowd_hotspots(surge_pct: float = 0.0) -> List[CrowdHotspot]:
        """Returns point hotspots for backward compatibility with existing tests."""
        hotspots = []
        for h in PUNE_CROWD_HOTSPOTS:
            people = int(h["estimated_people"] * (1.0 + max(0.0, surge_pct / 100.0)))
            penalty = h["density_penalty"]
            level = h["base_density"]

            if surge_pct >= 50.0:
                if level == CrowdExposureLevel.MODERATE:
                    level = CrowdExposureLevel.HIGH
                    penalty = 35
                elif level == CrowdExposureLevel.HIGH:
                    level = CrowdExposureLevel.CRITICAL
                    penalty = 60

            hotspots.append(
                CrowdHotspot(
                    id=h["id"],
                    name=h["name"],
                    coords=h["coords"],
                    radius_meters=h["radius_meters"],
                    density_level=level,
                    density_penalty=penalty,
                    estimated_people=people,
                    bottleneck_warning=h["bottleneck_warning"],
                    recommended_action=h["recommended_action"],
                )
            )
        return hotspots

    @staticmethod
    def get_crowd_zones(surge_pct: float = 0.0, time_step: str = "T+0") -> List[CrowdZone]:
        """Returns geographical spatial polygons representing authentic Pune crowd zones."""
        zones = []
        valid_steps = ["T+0", "T+15", "T+30", "T+45", "T+60"]
        if time_step not in valid_steps:
            time_step = "T+0"

        for z in PUNE_SPATIAL_CROWD_ZONES_DATA:
            multiplier = z["time_multipliers"].get(time_step, 1.0)
            surge_mult = 1.0 + max(0.0, surge_pct / 100.0)
            people = int(z["base_people"] * multiplier * surge_mult)
            area = z["area_sq_m"]
            density_val = round(people / max(1.0, area), 3)

            # Determine density level dynamically:
            # In mountain ghat corridors, 2,000+ people or density >= 0.0035 represents severe HIGH congestion
            if density_val >= 0.012 or people >= 6000:
                level = CrowdExposureLevel.CRITICAL
            elif density_val >= 0.0035 or people >= 2000:
                level = CrowdExposureLevel.HIGH
            elif density_val >= 0.0015 or people >= 800:
                level = CrowdExposureLevel.MODERATE
            else:
                level = CrowdExposureLevel.LOW

            # Calculate time slices for interactive time slider
            slices = {}
            for step in valid_steps:
                step_mult = z["time_multipliers"].get(step, 1.0)
                step_people = int(z["base_people"] * step_mult * surge_mult)
                step_density = round(step_people / max(1.0, area), 3)
                if step_density >= 0.012 or step_people >= 6000:
                    step_lvl = "CRITICAL"
                elif step_density >= 0.0035 or step_people >= 2000:
                    step_lvl = "HIGH"
                elif step_density >= 0.0015 or step_people >= 800:
                    step_lvl = "MODERATE"
                else:
                    step_lvl = "LOW"
                slices[step] = {
                    "estimated_people": step_people,
                    "density_per_sq_m": step_density,
                    "density_level": step_lvl,
                }

            zones.append(
                CrowdZone(
                    zone_id=z["zone_id"],
                    name=z["name"],
                    taluka=z["taluka"],
                    polygon=z["polygon"],
                    center=z["center"],
                    estimated_people=people,
                    area_sq_m=area,
                    density_per_sq_m=density_val,
                    density_level=level,
                    trend=z["trend"],
                    timestamp="08:30 IST (SIMULATED)",
                    source="SIMULATED_CELLULAR_TELEMETRY",
                    confidence="CALIBRATED_DEMO_MODEL",
                    provenance="SIMULATED",
                    is_bottleneck=z["is_bottleneck"],
                    bottleneck_reason=z["bottleneck_reason"],
                    recommended_action=z["recommended_action"],
                    associated_roads=z["associated_roads"],
                    associated_incidents=z["associated_incidents"],
                    elevation_m=z["elevation_m"],
                    time_slices=slices,
                )
            )

        return zones

    @staticmethod
    def evaluate_route_crowd_exposure(waypoints: List[List[float]], surge_pct: float = 0.0) -> Dict[str, Any]:
        """
        Evaluates crowd exposure score, intersected zones, and bottleneck segments along a route.
        Combines point hotspots and spatial polygons.
        """
        zones = CrowdModel.get_crowd_zones(surge_pct=surge_pct)
        hotspots = CrowdModel.get_crowd_hotspots(surge_pct=surge_pct)
        total_penalty = 0
        intersected = []
        bottleneck_detected = False
        bottleneck_notes = []

        # 1. Evaluate spatial polygon intersection
        for z in zones:
            is_intersected = False
            for pt in waypoints:
                if point_in_polygon(pt, z.polygon):
                    is_intersected = True
                    break

            if is_intersected:
                intersected.append(z.name)
                if z.density_level == CrowdExposureLevel.CRITICAL:
                    total_penalty += 45
                elif z.density_level == CrowdExposureLevel.HIGH:
                    total_penalty += 25
                elif z.density_level == CrowdExposureLevel.MODERATE:
                    total_penalty += 12
                else:
                    total_penalty += 5

                if z.is_bottleneck:
                    bottleneck_detected = True
                    if z.bottleneck_reason:
                        bottleneck_notes.append(f"{z.name}: {z.bottleneck_reason}")

        # 2. Evaluate point hotspot proximity check (legacy safety)
        for h in hotspots:
            h_lat, h_lng = h.coords[0], h.coords[1]
            threshold = (h.radius_meters / 1000.0) / 111.0
            for pt in waypoints:
                dist = ((pt[0] - h_lat) ** 2 + (pt[1] - h_lng) ** 2) ** 0.5
                if dist <= threshold:
                    total_penalty += h.density_penalty
                    intersected.append(h.name)
                    break

        if total_penalty >= 50:
            level = CrowdExposureLevel.HIGH
        elif total_penalty >= 20:
            level = CrowdExposureLevel.MODERATE
        else:
            level = CrowdExposureLevel.LOW

        return {
            "exposure_level": level,
            "penalty_score": min(100, total_penalty),
            "intersected_hotspots": list(set(intersected)),
            "bottleneck_warning": bottleneck_detected,
            "bottleneck_summary": "; ".join(bottleneck_notes) if bottleneck_notes else "No active bottleneck",
        }
