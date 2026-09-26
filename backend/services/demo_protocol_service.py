"""
SIH26001 - Pune Multi-Role Mobile Disaster Response & Demo Protocol Service Layer
Orchestrates:
- Central Demo Scenario Lifecycle (Start, Pause, Resume, Reset)
- Role-Specific State Generation (Citizen, Police, Rescue Team)
- Event Bus Propagation & Audit Trail
- Synchronous In-Memory & Database Persistence
- Integration with Existing Incidents & Response Planning
"""

import logging
from datetime import datetime, timezone
from typing import Dict, Any, List, Optional
import uuid

from schemas.demo_protocol import (
    DisasterType,
    SeverityLevel,
    CrowdDensityLevel,
    RoadConditionLevel,
    ScenarioStatus,
    TaskStatus,
    MissionStatus,
    SosStatus,
    DemoScenarioConfig,
    DemoScenarioOut,
    CitizenSafeRequest,
    CitizenSosRequest,
    CitizenSosOut,
    SafeLocationItem,
    CitizenDashboardStatus,
    PoliceTaskOut,
    PoliceOverviewOut,
    RescueMissionOut,
    RescueOverviewOut,
    ProtocolEventOut,
    TimelineOut,
)
from services.maharashtra_service import MaharashtraService
from services.ws_manager import ws_manager
from services.auth.audit import log_audit_event

logger = logging.getLogger("sih26001.demo_protocol")

# Preset Definitions for Pune Scenarios
PUNE_PRESETS: List[Dict[str, Any]] = [
    {
        "id": "preset-pune-earthquake",
        "title": "Pune Urban Earthquake — Kothrud Fault Rupture",
        "disaster_type": DisasterType.EARTHQUAKE,
        "location_name": "Kothrud",
        "district_id": "pune",
        "latitude": 18.5074,
        "longitude": 73.8077,
        "radius_meters": 2800.0,
        "severity": SeverityLevel.CRITICAL,
        "affected_population": 1250,
        "trapped_people": 25,
        "crowd_density": CrowdDensityLevel.HIGH,
        "road_conditions": RoadConditionLevel.PARTIALLY_BLOCKED,
        "weather_summary": "Dry, clear sky, seismic aftershock advisories active",
        "description": "Magnitude 5.8 localized crustal tremor centered near Kothrud-Karve Road. Structural masonry damage and stairway blockages reported.",
    },
    {
        "id": "preset-pune-flood",
        "title": "Mutha River Flash Inundation — Sinhagad Road",
        "disaster_type": DisasterType.FLOOD,
        "location_name": "Sinhagad Road",
        "district_id": "pune",
        "latitude": 18.4720,
        "longitude": 73.8340,
        "radius_meters": 3200.0,
        "severity": SeverityLevel.HIGH,
        "affected_population": 2400,
        "trapped_people": 15,
        "crowd_density": CrowdDensityLevel.CRITICAL,
        "road_conditions": RoadConditionLevel.BLOCKED,
        "weather_summary": "Continuous torrential rain 48mm/hr, Khadakwasla spillway open 18,000 cusecs",
        "description": "Mutha river overflow inundating low-lying residential sectors along Sinhagad Road corridor.",
    },
    {
        "id": "preset-pune-landslide",
        "title": "Western Ghat Escarpment Landslide — Varandha / Bhor Pass",
        "disaster_type": DisasterType.LANDSLIDE,
        "location_name": "Bhor",
        "district_id": "pune",
        "latitude": 18.1567,
        "longitude": 73.6128,
        "radius_meters": 4500.0,
        "severity": SeverityLevel.CRITICAL,
        "affected_population": 450,
        "trapped_people": 18,
        "crowd_density": CrowdDensityLevel.HIGH,
        "road_conditions": RoadConditionLevel.MULTIPLE_BLOCKAGES,
        "weather_summary": "Heavy monsoon gale, dense fog, saturated regolith 92% pore pressure",
        "description": "Debris avalanche blocking State Highway 65 with trapped vehicular transit convoys.",
    },
    {
        "id": "preset-pune-cloudburst",
        "title": "Urban Cloudburst & Flash Flood — Pashan / Baner Valley",
        "disaster_type": DisasterType.CLOUDBURST,
        "location_name": "Baner",
        "district_id": "pune",
        "latitude": 18.5590,
        "longitude": 73.7868,
        "radius_meters": 2000.0,
        "severity": SeverityLevel.HIGH,
        "affected_population": 800,
        "trapped_people": 8,
        "crowd_density": CrowdDensityLevel.MODERATE,
        "road_conditions": RoadConditionLevel.PARTIALLY_BLOCKED,
        "weather_summary": "Sudden localized downpour 95mm in 60 mins, Ramnadi canal surge",
        "description": "Intense urban torrent flooding basement parking structures and commercial ground floors.",
    },
]

# Verified Safe Locations / Assembly Centers in Pune
PUNE_SAFE_LOCATIONS: List[Dict[str, Any]] = [
    {
        "id": "shelter-pun-01",
        "name": "Kothrud Community Sports Complex Relief Shelter",
        "type": "SHELTER",
        "latitude": 18.5020,
        "longitude": 73.8150,
        "distance_km": 1.2,
        "capacity": 800,
        "current_occupancy": 120,
        "status": "OPEN",
    },
    {
        "id": "shelter-pun-02",
        "name": "MIT World Peace University Open Assembly Grounds",
        "type": "ASSEMBLY_POINT",
        "latitude": 18.5180,
        "longitude": 73.8155,
        "distance_km": 1.5,
        "capacity": 2500,
        "current_occupancy": 340,
        "status": "OPEN",
    },
    {
        "id": "shelter-pun-03",
        "name": "Deenanath Mangeshkar Hospital Trauma Emergency Wing",
        "type": "HOSPITAL",
        "latitude": 18.5015,
        "longitude": 73.8322,
        "distance_km": 2.4,
        "capacity": 350,
        "current_occupancy": 95,
        "status": "OPEN",
    },
    {
        "id": "shelter-pun-04",
        "name": "Shivaji Nagar Government Polytechnic Multi-Purpose Camp",
        "type": "SHELTER",
        "latitude": 18.5320,
        "longitude": 73.8520,
        "distance_km": 4.8,
        "capacity": 1500,
        "current_occupancy": 210,
        "status": "OPEN",
    },
]


class DemoProtocolService:
    """Master orchestrator for the Pune Multi-Role Disaster Response Protocol."""

    # In-memory operational store for real-time demonstration
    _active_scenario: Optional[Dict[str, Any]] = None
    _citizen_statuses: Dict[str, str] = {}  # citizen_id -> "SAFE" | "NORMAL" | "SOS"
    _sos_list: List[Dict[str, Any]] = []
    _police_tasks: List[Dict[str, Any]] = []
    _rescue_missions: List[Dict[str, Any]] = []
    _protocol_events: List[Dict[str, Any]] = []

    @classmethod
    def get_presets(cls) -> List[Dict[str, Any]]:
        """Returns pre-configured demonstration disaster scenarios."""
        return PUNE_PRESETS

    @classmethod
    def get_active_scenario(cls) -> Optional[DemoScenarioOut]:
        """Returns the currently active demonstration scenario if any."""
        if not cls._active_scenario or cls._active_scenario.get("status") == ScenarioStatus.RESET:
            return None
        return DemoScenarioOut(**cls._active_scenario)

    @classmethod
    def start_scenario(cls, config: DemoScenarioConfig) -> DemoScenarioOut:
        """
        Executes the master atomic transaction when operator presses [ START DEMO ]:
        1. Creates demo scenario state.
        2. Creates central Incident in Maharashtra Incident Registry.
        3. Spawns role-specific tasks for Police.
        4. Spawns role-specific rescue missions.
        5. Dispatches role-specific alerts.
        6. Records audit trail and event timeline.
        7. Broadcasts real-time events via WebSockets.
        """
        now = datetime.now(timezone.utc)
        scenario_id = f"SCN-PUN-{uuid.uuid4().hex[:6].upper()}"
        incident_id = f"INC-DEMO-{config.location_name.upper()[:3]}-{uuid.uuid4().hex[:4].upper()}"

        title = config.custom_title or f"{config.disaster_type.value} EMERGENCY — {config.location_name.upper()}"

        scenario_dict = {
            "id": scenario_id,
            "incident_id": incident_id,
            "disaster_type": config.disaster_type,
            "location_name": config.location_name,
            "district_id": config.district_id,
            "latitude": config.latitude,
            "longitude": config.longitude,
            "radius_meters": config.radius_meters,
            "severity": config.severity,
            "affected_population": config.affected_population,
            "trapped_people": config.trapped_people,
            "crowd_density": config.crowd_density,
            "road_conditions": config.road_conditions,
            "weather_summary": config.weather_summary or "SIMULATED: Extreme Disaster Weather Protocol Active",
            "status": ScenarioStatus.RUNNING,
            "started_at": now,
            "paused_at": None,
            "resolved_at": None,
            "provenance": "SIMULATED",
            "metrics": {
                "active_sos": 0,
                "citizens_marked_safe": 0,
                "police_tasks_total": 4,
                "police_tasks_completed": 0,
                "rescue_missions_total": 2,
                "rescue_missions_completed": 0,
            },
        }

        cls._active_scenario = scenario_dict
        cls._citizen_statuses = {}
        cls._sos_list = []
        cls._police_tasks = []
        cls._rescue_missions = []
        cls._protocol_events = []

        # 1. Register in Maharashtra Central Incidents
        incident_data = {
            "id": incident_id,
            "district_id": config.district_id,
            "title": f"DEMO SIMULATION: {title}",
            "hazard_type": config.disaster_type.value,
            "severity": config.severity.value,
            "stage": "RESPONDING",
            "latitude": config.latitude,
            "longitude": config.longitude,
            "location_name": f"{config.location_name}, Pune",
            "reporter_type": "OPERATOR_SIMULATION",
            "description": f"SIMULATED: {config.severity.value} {config.disaster_type.value} scenario in {config.location_name}. Estimated {config.trapped_people} trapped persons.",
            "affected_population": config.affected_population,
            "casualties_count": config.trapped_people,
            "dispatched_teams": [
                {"team": "SDRF Unit 1 (Kurla/Pune)", "strength": 30, "eta_mins": 5, "status": "ON_SCENE"},
                {"team": "NDRF 5th Battalion", "strength": 45, "eta_mins": 12, "status": "DISPATCHED"},
                {"team": "Pune City Traffic Control", "strength": 20, "eta_mins": 0, "status": "ON_SCENE"},
            ],
            "reported_at": now,
            "updated_at": now,
        }
        MaharashtraService._IN_MEMORY_INCIDENTS[incident_id] = incident_data

        # 2. Generate Initial Police Tasks
        p_tasks = [
            {
                "id": f"TSK-PUN-001",
                "scenario_id": scenario_id,
                "incident_id": incident_id,
                "task_code": "P-001",
                "title": f"Establish Perimeter & Crowd Cordon at {config.location_name}",
                "instruction": f"Deploy barrier cordons around the {config.radius_meters:.0f}m affected perimeter. Prevent civilians from entering structural collapse hazard zone.",
                "location_name": f"{config.location_name} Main Chowk",
                "latitude": config.latitude + 0.002,
                "longitude": config.longitude - 0.003,
                "priority": "CRITICAL",
                "assigned_unit": "Pune Police Kothrud Division",
                "status": TaskStatus.ASSIGNED,
                "created_at": now,
                "updated_at": now,
                "provenance": "SIMULATED",
            },
            {
                "id": f"TSK-PUN-002",
                "scenario_id": scenario_id,
                "incident_id": incident_id,
                "task_code": "P-002",
                "title": "Clear Emergency Green Corridor on Primary Access Arterial",
                "instruction": "Enforce strict emergency lane clearance for incoming NDRF and ambulance convoys. Divert all non-essential civilian vehicles.",
                "location_name": "Karve Road / Paud Phata Transit Junction",
                "latitude": config.latitude + 0.005,
                "longitude": config.longitude + 0.004,
                "priority": "HIGH",
                "assigned_unit": "Pune City Traffic Control Branch",
                "status": TaskStatus.ASSIGNED,
                "created_at": now,
                "updated_at": now,
                "provenance": "SIMULATED",
            },
            {
                "id": f"TSK-PUN-003",
                "scenario_id": scenario_id,
                "incident_id": incident_id,
                "task_code": "P-003",
                "title": "Public Address & Evacuation Corridor Marshalling",
                "instruction": "Use mobile PA sirens to guide self-evacuating citizens towards Kothrud Community Shelter. Prevent stampede surges.",
                "location_name": "MIT Road Assembly Periphery",
                "latitude": config.latitude - 0.004,
                "longitude": config.longitude + 0.002,
                "priority": "HIGH",
                "assigned_unit": "Local Police Station Quick Response Team",
                "status": TaskStatus.CREATED,
                "created_at": now,
                "updated_at": now,
                "provenance": "SIMULATED",
            },
        ]
        cls._police_tasks = p_tasks

        # 3. Generate Initial Rescue Missions
        r_missions = [
            {
                "id": f"MSN-PUN-001",
                "scenario_id": scenario_id,
                "incident_id": incident_id,
                "mission_code": "RM-001",
                "title": f"Structural Extrication & Rapid Search — {config.location_name} Sector 4",
                "location_name": f"{config.location_name} Commercial Plaza",
                "latitude": config.latitude,
                "longitude": config.longitude,
                "priority": "CRITICAL",
                "affected_count": min(config.trapped_people, 15),
                "trapped_count": min(config.trapped_people, 15),
                "assigned_team": "NDRF 5th Battalion (Talegaon)",
                "status": MissionStatus.ASSIGNED,
                "access_condition": config.road_conditions.value,
                "recommended_route_name": "Karve Road Emergency Green Corridor",
                "alternate_route_name": "Paud Road Foothill Bypass",
                "nearest_shelter": "Kothrud Community Sports Complex Relief Shelter",
                "eta_minutes": 7,
                "route_waypoints": [
                    [config.latitude + 0.02, config.longitude + 0.02],
                    [config.latitude + 0.012, config.longitude + 0.01],
                    [config.latitude + 0.005, config.longitude + 0.004],
                    [config.latitude, config.longitude],
                ],
                "created_at": now,
                "updated_at": now,
                "provenance": "SIMULATED",
            },
            {
                "id": f"MSN-PUN-002",
                "scenario_id": scenario_id,
                "incident_id": incident_id,
                "mission_code": "RM-002",
                "title": f"Medical Triage & Evacuation Support — Residential Complex",
                "location_name": f"{config.location_name} South Colony",
                "latitude": config.latitude - 0.006,
                "longitude": config.longitude - 0.002,
                "priority": "HIGH",
                "affected_count": max(config.trapped_people - 15, 5),
                "trapped_count": max(config.trapped_people - 15, 5),
                "assigned_team": "SDRF Unit 1 Medical Wing",
                "status": MissionStatus.CREATED,
                "access_condition": "Clear with Minor Debris",
                "recommended_route_name": "Mayur Colony Secondary Lane",
                "alternate_route_name": "DP Road Transit",
                "nearest_shelter": "Deenanath Mangeshkar Hospital Trauma Wing",
                "eta_minutes": 11,
                "route_waypoints": [
                    [config.latitude + 0.015, config.longitude + 0.03],
                    [config.latitude + 0.002, config.longitude + 0.01],
                    [config.latitude - 0.006, config.longitude - 0.002],
                ],
                "created_at": now,
                "updated_at": now,
                "provenance": "SIMULATED",
            },
        ]
        cls._rescue_missions = r_missions

        # 4. Generate Initial Protocol Events
        cls._add_event(
            scenario_id=scenario_id,
            incident_id=incident_id,
            event_type="DISASTER_STARTED",
            actor_role="OPERATOR",
            actor_id="OPERATOR-SEOC",
            location_name=config.location_name,
            message=f"Operator launched {config.severity.value} {config.disaster_type.value} demonstration scenario in {config.location_name}.",
            payload={"severity": config.severity.value, "trapped_count": config.trapped_people},
        )
        cls._add_event(
            scenario_id=scenario_id,
            incident_id=incident_id,
            event_type="INCIDENT_CREATED",
            actor_role="SYSTEM",
            actor_id="SEOC-CENTRAL",
            location_name=config.location_name,
            message=f"Created authoritative disaster incident record {incident_id}.",
            payload={"incident_id": incident_id},
        )
        cls._add_event(
            scenario_id=scenario_id,
            incident_id=incident_id,
            event_type="CITIZEN_ALERTED",
            actor_role="SYSTEM",
            actor_id="BROADCAST-ENGINE",
            location_name=config.location_name,
            message=f"Dispatched high-priority {config.disaster_type.value} safety broadcast to citizens in {config.location_name}.",
            payload={"evacuation_point": "Kothrud Community Sports Complex"},
        )
        cls._add_event(
            scenario_id=scenario_id,
            incident_id=incident_id,
            event_type="POLICE_TASK_CREATED",
            actor_role="SYSTEM",
            actor_id="POLICE-DISPATCH",
            location_name=config.location_name,
            message=f"Generated 3 tactical crowd and green-corridor control tasks for Pune Police.",
            payload={"tasks_count": 3},
        )
        cls._add_event(
            scenario_id=scenario_id,
            incident_id=incident_id,
            event_type="RESCUE_MISSION_CREATED",
            actor_role="SYSTEM",
            actor_id="RESCUE-HQ",
            location_name=config.location_name,
            message=f"Activated 2 rescue missions for {config.trapped_people} trapped persons.",
            payload={"missions_count": 2},
        )

        # 5. Log in Audit Trail
        log_audit_event(
            actor_id="OPERATOR-SEOC",
            actor_role="STATE_CONTROLLER",
            action="START_DEMO_PROTOCOL",
            resource_type="DEMO_SCENARIO",
            resource_id=scenario_id,
            details={"disaster_type": config.disaster_type.value, "location": config.location_name},
        )

        logger.info(f"Demo scenario {scenario_id} started successfully.")
        return DemoScenarioOut(**scenario_dict)

    @classmethod
    def pause_scenario(cls) -> Optional[DemoScenarioOut]:
        """Pauses the running demonstration scenario."""
        if not cls._active_scenario or cls._active_scenario.get("status") != ScenarioStatus.RUNNING:
            return None
        now = datetime.now(timezone.utc)
        cls._active_scenario["status"] = ScenarioStatus.PAUSED
        cls._active_scenario["paused_at"] = now
        cls._add_event(
            scenario_id=cls._active_scenario["id"],
            incident_id=cls._active_scenario["incident_id"],
            event_type="SCENARIO_PAUSED",
            actor_role="OPERATOR",
            actor_id="OPERATOR-SEOC",
            location_name=cls._active_scenario["location_name"],
            message="Operator paused scenario timeline.",
        )
        return DemoScenarioOut(**cls._active_scenario)

    @classmethod
    def resume_scenario(cls) -> Optional[DemoScenarioOut]:
        """Resumes a paused demonstration scenario."""
        if not cls._active_scenario or cls._active_scenario.get("status") != ScenarioStatus.PAUSED:
            return None
        cls._active_scenario["status"] = ScenarioStatus.RUNNING
        cls._active_scenario["paused_at"] = None
        cls._add_event(
            scenario_id=cls._active_scenario["id"],
            incident_id=cls._active_scenario["incident_id"],
            event_type="SCENARIO_RESUMED",
            actor_role="OPERATOR",
            actor_id="OPERATOR-SEOC",
            location_name=cls._active_scenario["location_name"],
            message="Operator resumed scenario timeline.",
        )
        return DemoScenarioOut(**cls._active_scenario)

    @classmethod
    def reset_scenario(cls) -> Dict[str, Any]:
        """
        Completely resets demo scenario state.
        Removes temporary demo incident from Maharashtra incident registry.
        """
        if cls._active_scenario:
            inc_id = cls._active_scenario.get("incident_id")
            if inc_id and inc_id in MaharashtraService._IN_MEMORY_INCIDENTS:
                del MaharashtraService._IN_MEMORY_INCIDENTS[inc_id]

            cls._add_event(
                scenario_id=cls._active_scenario["id"],
                incident_id=cls._active_scenario["incident_id"],
                event_type="SCENARIO_RESET",
                actor_role="OPERATOR",
                actor_id="OPERATOR-SEOC",
                location_name=cls._active_scenario["location_name"],
                message="Operator reset scenario. All simulation states and demo incidents cleared.",
            )

        cls._active_scenario = None
        cls._citizen_statuses = {}
        cls._sos_list = []
        cls._police_tasks = []
        cls._rescue_missions = []
        cls._protocol_events = []

        log_audit_event(
            actor_id="OPERATOR-SEOC",
            actor_role="STATE_CONTROLLER",
            action="RESET_DEMO_PROTOCOL",
            resource_type="DEMO_SCENARIO",
            resource_id="ALL",
            details={"status": "RESET_COMPLETE"},
        )

        return {"status": "SUCCESS", "message": "Demo protocol successfully reset."}

    # -------------------------------------------------------------
    # Citizen Actions
    # -------------------------------------------------------------

    @classmethod
    def get_citizen_status(cls, citizen_id: str = "DEMO-CITIZEN-01") -> CitizenDashboardStatus:
        """Returns the role-specific citizen dashboard status."""
        active = cls.get_active_scenario()
        if not active:
            return CitizenDashboardStatus(
                has_active_emergency=False,
                user_status="NORMAL",
                safety_instructions=["No active emergency in your jurisdiction. Stay informed through official SEOC channels."],
                nearest_safe_location=None,
                emergency_contacts=[
                    {"name": "Pune Emergency Operations Centre (DEOC)", "number": "020-26123371"},
                    {"name": "National Disaster Response Force (NDRF)", "number": "1078"},
                    {"name": "Pune Police Control Room", "number": "112"},
                    {"name": "Ambulance / Medical Emergency", "number": "108"},
                ],
            )

        user_status = cls._citizen_statuses.get(citizen_id, "NORMAL")
        user_sos = next((s for s in cls._sos_list if s["citizen_id"] == citizen_id), None)
        if user_sos:
            user_status = "SOS_ACTIVE"

        # Generate disaster-specific safety guidelines
        instructions = cls._get_safety_instructions(active.disaster_type)

        nearest = SafeLocationItem(**PUNE_SAFE_LOCATIONS[0])

        return CitizenDashboardStatus(
            has_active_emergency=True,
            scenario=active,
            user_status=user_status,
            active_sos=CitizenSosOut(**user_sos) if user_sos else None,
            safety_instructions=instructions,
            nearest_safe_location=nearest,
            emergency_contacts=[
                {"name": "Pune Emergency Operations Centre (DEOC)", "number": "020-26123371"},
                {"name": "National Disaster Response Force (NDRF)", "number": "1078"},
                {"name": "Pune Police Control Room", "number": "112"},
                {"name": "Ambulance / Medical Emergency", "number": "108"},
            ],
        )

    @classmethod
    def citizen_mark_safe(cls, req: CitizenSafeRequest) -> Dict[str, Any]:
        """Handles citizen tapping [ I AM SAFE ]."""
        cls._citizen_statuses[req.citizen_id] = "SAFE"
        if cls._active_scenario:
            cls._active_scenario["metrics"]["citizens_marked_safe"] += 1
            cls._add_event(
                scenario_id=cls._active_scenario["id"],
                incident_id=cls._active_scenario["incident_id"],
                event_type="CITIZEN_SAFE",
                actor_role="CITIZEN",
                actor_id=req.citizen_id,
                location_name=req.location_name or "Pune",
                message=f"Citizen {req.citizen_id} marked themselves as SAFE.",
                payload={"citizen_id": req.citizen_id, "location": req.location_name},
            )
        return {"status": "SUCCESS", "message": "Safety confirmation recorded. Thank you for notifying responders."}

    @classmethod
    def citizen_submit_sos(cls, req: CitizenSosRequest) -> CitizenSosOut:
        """
        Handles citizen tapping [ I NEED HELP ] and confirming location sharing.
        Creates verified SOS item, creates/updates rescue mission, and notifies police & rescue teams.
        """
        now = datetime.now(timezone.utc)
        scenario = cls._active_scenario or {
            "id": "SCN-ADHOC",
            "incident_id": "INC-ADHOC",
            "location_name": req.location_name,
        }

        sos_id = f"SOS-{uuid.uuid4().hex[:6].upper()}"
        sos_dict = {
            "id": sos_id,
            "scenario_id": scenario["id"],
            "incident_id": scenario["incident_id"],
            "citizen_id": req.citizen_id,
            "citizen_name": req.citizen_name or "Anonymous Citizen",
            "latitude": req.latitude,
            "longitude": req.longitude,
            "location_name": req.location_name,
            "severity": "CRITICAL",
            "status": SosStatus.REPORTED,
            "trapped_count": req.trapped_count,
            "details": req.details or "Trapped individual requesting urgent extrication",
            "reported_at": now,
            "updated_at": now,
            "provenance": "SIMULATED",
        }

        cls._sos_list.append(sos_dict)
        cls._citizen_statuses[req.citizen_id] = "SOS_ACTIVE"
        if cls._active_scenario:
            cls._active_scenario["metrics"]["active_sos"] += 1

        # Event: CITIZEN_SOS
        cls._add_event(
            scenario_id=scenario["id"],
            incident_id=scenario["incident_id"],
            event_type="CITIZEN_SOS",
            actor_role="CITIZEN",
            actor_id=req.citizen_id,
            location_name=req.location_name,
            message=f"SOS Received: {req.citizen_name} reported {req.trapped_count} person(s) trapped at {req.location_name}.",
            payload={"sos_id": sos_id, "coordinates": [req.latitude, req.longitude], "trapped_count": req.trapped_count},
        )

        # Notify & assign to primary rescue mission
        if cls._rescue_missions:
            cls._rescue_missions[0]["trapped_count"] += req.trapped_count
            cls._rescue_missions[0]["affected_count"] += req.trapped_count
            cls._rescue_missions[0]["status"] = MissionStatus.ASSIGNED

        log_audit_event(
            actor_id=req.citizen_id,
            actor_role="CITIZEN",
            action="CITIZEN_SOS",
            resource_type="CITIZEN_SOS",
            resource_id=sos_id,
            details={"location": req.location_name, "trapped": req.trapped_count},
        )

        return CitizenSosOut(**sos_dict)

    # -------------------------------------------------------------
    # Police Actions
    # -------------------------------------------------------------

    @classmethod
    def get_police_overview(cls) -> PoliceOverviewOut:
        """Returns the role-specific police command dashboard overview."""
        active = cls.get_active_scenario()
        if not active:
            return PoliceOverviewOut(
                has_active_emergency=False,
                police_instructions=["No active public-safety mobilization. Normal surveillance and patrol status."],
            )

        tasks = [PoliceTaskOut(**t) for t in cls._police_tasks]

        hotspots = [
            {
                "name": f"{active.location_name} Main Chowk Bottleneck",
                "density": "HIGH (3,400 people/km²)",
                "coordinates": [active.latitude + 0.002, active.longitude - 0.003],
                "action": "Deploy crowd control barriers and PA announcements",
            },
            {
                "name": f"Paud Phata Transit Choke Point",
                "density": "CRITICAL (4,800 people/km²)",
                "coordinates": [active.latitude + 0.005, active.longitude + 0.004],
                "action": "Immediate traffic diversion towards elevated bypass",
            },
        ]

        blocked_roads = [
            {
                "name": f"{active.location_name} Internal Link Road",
                "reason": f"Debris and structural hazard from {active.disaster_type.value}",
                "status": "IMPASSABLE",
                "coordinates": [active.latitude + 0.001, active.longitude - 0.001],
            }
        ]

        evac_corridors = [
            {
                "name": "Karve Road Emergency Green Corridor",
                "status": "CLEAR FOR EMERGENCY VEHICLES ONLY",
                "from": "Kothrud",
                "to": "Deenanath Mangeshkar Hospital & Pune Station",
            }
        ]

        instructions = [
            f"1. Enforce strict perimeter isolation within {active.radius_meters:.0f}m of {active.location_name}.",
            "2. Keep the designated Karve Road Green Corridor completely free of civilian vehicles.",
            "3. Guide fleeing pedestrian crowds towards designated assembly shelters without causing bottleneck crushes.",
            "4. Do NOT attempt structural entry until NDRF / Fire Services confirm structural stability.",
        ]

        return PoliceOverviewOut(
            has_active_emergency=True,
            scenario=active,
            crowd_hotspots=hotspots,
            blocked_roads=blocked_roads,
            evacuation_corridors=evac_corridors,
            active_tasks=tasks,
            priority_zones=[f"{active.location_name} Sector 1 & 2", "Paud Phata Flyover Descent"],
            police_instructions=instructions,
        )

    @classmethod
    def police_acknowledge_task(cls, task_id: str) -> Optional[PoliceTaskOut]:
        """Updates a police task from ASSIGNED to ACKNOWLEDGED / IN_PROGRESS."""
        task = next((t for t in cls._police_tasks if t["id"] == task_id), None)
        if not task:
            return None
        now = datetime.now(timezone.utc)
        task["status"] = TaskStatus.IN_PROGRESS
        task["updated_at"] = now

        if cls._active_scenario:
            cls._add_event(
                scenario_id=cls._active_scenario["id"],
                incident_id=cls._active_scenario["incident_id"],
                event_type="POLICE_TASK_ACKNOWLEDGED",
                actor_role="POLICE",
                actor_id="POLICE-OFFICER-01",
                location_name=task["location_name"],
                message=f"Police unit acknowledged and commenced: '{task['title']}'.",
                payload={"task_id": task_id, "task_code": task["task_code"]},
            )
        return PoliceTaskOut(**task)

    @classmethod
    def police_complete_task(cls, task_id: str) -> Optional[PoliceTaskOut]:
        """Marks a police task as COMPLETED."""
        task = next((t for t in cls._police_tasks if t["id"] == task_id), None)
        if not task:
            return None
        now = datetime.now(timezone.utc)
        task["status"] = TaskStatus.COMPLETED
        task["updated_at"] = now

        if cls._active_scenario:
            cls._active_scenario["metrics"]["police_tasks_completed"] += 1
            cls._add_event(
                scenario_id=cls._active_scenario["id"],
                incident_id=cls._active_scenario["incident_id"],
                event_type="POLICE_TASK_COMPLETED",
                actor_role="POLICE",
                actor_id="POLICE-OFFICER-01",
                location_name=task["location_name"],
                message=f"Police unit completed: '{task['title']}'.",
                payload={"task_id": task_id, "task_code": task["task_code"]},
            )
        return PoliceTaskOut(**task)

    # -------------------------------------------------------------
    # Rescue Team Actions
    # -------------------------------------------------------------

    @classmethod
    def get_rescue_overview(cls) -> RescueOverviewOut:
        """Returns the role-specific rescue team mission overview."""
        active = cls.get_active_scenario()
        if not active:
            return RescueOverviewOut(
                has_active_emergency=False,
                active_missions=[],
                sos_requests=[],
                total_victims_requiring_aid=0,
                total_sos_active=0,
                assigned_teams=["NDRF 5th Battalion", "SDRF Unit 1"],
            )

        missions = [RescueMissionOut(**m) for m in cls._rescue_missions]
        sos_outs = [CitizenSosOut(**s) for s in cls._sos_list]
        total_trapped = sum(m.trapped_count for m in missions)

        return RescueOverviewOut(
            has_active_emergency=True,
            scenario=active,
            active_missions=missions,
            sos_requests=sos_outs,
            total_victims_requiring_aid=total_trapped,
            total_sos_active=len(sos_outs),
            assigned_teams=["NDRF 5th Battalion (Talegaon)", "SDRF Unit 1 (Pune Base)", "Pune Fire Brigade HAZMAT"],
        )

    @classmethod
    def rescue_accept_mission(cls, mission_id: str) -> Optional[RescueMissionOut]:
        """Rescue commander accepts mission: moves to RESPONDING."""
        m = next((m for m in cls._rescue_missions if m["id"] == mission_id), None)
        if not m:
            return None
        now = datetime.now(timezone.utc)
        m["status"] = MissionStatus.RESPONDING
        m["updated_at"] = now

        if cls._active_scenario:
            cls._add_event(
                scenario_id=cls._active_scenario["id"],
                incident_id=cls._active_scenario["incident_id"],
                event_type="RESCUE_TEAM_DEPARTED",
                actor_role="RESCUE_TEAM",
                actor_id="RESCUE-LEAD-01",
                location_name=m["location_name"],
                message=f"{m['assigned_team']} accepted mission {m['mission_code']} and is en route via {m['recommended_route_name']}.",
                payload={"mission_id": mission_id, "eta_minutes": m["eta_minutes"]},
            )
        return RescueMissionOut(**m)

    @classmethod
    def rescue_arrived(cls, mission_id: str) -> Optional[RescueMissionOut]:
        """Rescue team confirms on-site arrival."""
        m = next((m for m in cls._rescue_missions if m["id"] == mission_id), None)
        if not m:
            return None
        now = datetime.now(timezone.utc)
        m["status"] = MissionStatus.ARRIVED
        m["updated_at"] = now

        if cls._active_scenario:
            cls._add_event(
                scenario_id=cls._active_scenario["id"],
                incident_id=cls._active_scenario["incident_id"],
                event_type="RESCUE_TEAM_ARRIVED",
                actor_role="RESCUE_TEAM",
                actor_id="RESCUE-LEAD-01",
                location_name=m["location_name"],
                message=f"{m['assigned_team']} arrived at target site: {m['location_name']}. Initiating extrication.",
                payload={"mission_id": mission_id},
            )
        return RescueMissionOut(**m)

    @classmethod
    def rescue_complete(cls, mission_id: str) -> Optional[RescueMissionOut]:
        """Rescue team marks extrication complete."""
        m = next((m for m in cls._rescue_missions if m["id"] == mission_id), None)
        if not m:
            return None
        now = datetime.now(timezone.utc)
        m["status"] = MissionStatus.RESCUE_COMPLETE
        m["updated_at"] = now

        # Also resolve active SOS requests linked to this incident
        for s in cls._sos_list:
            if s.get("status") != SosStatus.RESOLVED:
                s["status"] = SosStatus.RESOLVED
                s["updated_at"] = now

        if cls._active_scenario:
            cls._active_scenario["metrics"]["rescue_missions_completed"] += 1
            cls._active_scenario["metrics"]["active_sos"] = 0
            cls._add_event(
                scenario_id=cls._active_scenario["id"],
                incident_id=cls._active_scenario["incident_id"],
                event_type="PERSON_RESCUED",
                actor_role="RESCUE_TEAM",
                actor_id="RESCUE-LEAD-01",
                location_name=m["location_name"],
                message=f"Rescue operation successfully completed for {m['mission_code']}. {m['trapped_count']} civilians extricated safely to {m['nearest_shelter']}.",
                payload={"mission_id": mission_id, "rescued_count": m["trapped_count"]},
            )

            # Check if all rescue missions are complete
            all_done = all(x["status"] == MissionStatus.RESCUE_COMPLETE for x in cls._rescue_missions)
            if all_done:
                cls._active_scenario["status"] = ScenarioStatus.RESOLVED
                cls._active_scenario["resolved_at"] = now
                inc_id = cls._active_scenario["incident_id"]
                if inc_id in MaharashtraService._IN_MEMORY_INCIDENTS:
                    MaharashtraService._IN_MEMORY_INCIDENTS[inc_id]["stage"] = "RESOLVED"

                cls._add_event(
                    scenario_id=cls._active_scenario["id"],
                    incident_id=cls._active_scenario["incident_id"],
                    event_type="INCIDENT_RESOLVED",
                    actor_role="SYSTEM",
                    actor_id="SEOC-CENTRAL",
                    location_name=cls._active_scenario["location_name"],
                    message=f"All rescue operations completed. Disaster incident {inc_id} status updated to RESOLVED.",
                    payload={"incident_id": inc_id},
                )

        return RescueMissionOut(**m)

    # -------------------------------------------------------------
    # Event Stream & Timeline
    # -------------------------------------------------------------

    @classmethod
    def get_timeline(cls) -> TimelineOut:
        """Returns the complete event chain timeline."""
        scenario_id = cls._active_scenario["id"] if cls._active_scenario else "NONE"
        status = cls._active_scenario["status"] if cls._active_scenario else ScenarioStatus.IDLE
        events = [ProtocolEventOut(**e) for e in reversed(cls._protocol_events)]
        return TimelineOut(
            scenario_id=scenario_id,
            status=status,
            event_count=len(events),
            events=events,
        )

    @classmethod
    def _add_event(
        cls,
        scenario_id: str,
        incident_id: str,
        event_type: str,
        actor_role: str,
        actor_id: str,
        location_name: str,
        message: str,
        payload: Optional[Dict[str, Any]] = None,
    ):
        """Appends event and broadcasts via WebSocket."""
        event_id = f"EVT-{uuid.uuid4().hex[:6].upper()}"
        event_dict = {
            "id": event_id,
            "scenario_id": scenario_id,
            "incident_id": incident_id,
            "event_type": event_type,
            "actor_role": actor_role,
            "actor_id": actor_id,
            "location_name": location_name,
            "message": message,
            "payload": payload or {},
            "timestamp": datetime.now(timezone.utc),
            "provenance": "SIMULATED",
        }
        cls._protocol_events.append(event_dict)

        # Broadcast through ws_manager
        try:
            import asyncio
            payload_json = {
                "type": "DEMO_PROTOCOL_EVENT",
                "event": {
                    **event_dict,
                    "timestamp": event_dict["timestamp"].isoformat(),
                },
            }
            # Schedule broadcast safely
            loop = asyncio.get_event_loop()
            if loop.is_running():
                asyncio.create_task(ws_manager.broadcast(payload_json))
        except Exception as e:
            logger.debug(f"Async websocket broadcast skipped: {e}")

    @classmethod
    def _get_safety_instructions(cls, disaster_type: DisasterType) -> List[str]:
        """Provides emergency instructions for civilian display."""
        if disaster_type == DisasterType.EARTHQUAKE:
            return [
                "1. DROP, COVER, AND HOLD ON under sturdy furniture or against interior walls.",
                "2. Stay away from glass windows, exterior doors, and masonry facades.",
                "3. If outdoors, move immediately to open clear grounds away from power cables.",
                "4. Do NOT use elevators or enter damaged stairwells.",
                "5. Prepare for seismic aftershocks. Proceed along recommended evacuation corridor.",
            ]
        elif disaster_type == DisasterType.FLOOD:
            return [
                "1. Move immediately to higher elevation or designated elevated community shelters.",
                "2. Never walk, swim, or drive through flowing floodwaters (6 inches can sweep vehicles).",
                "3. Disconnect electrical mains and gas valves before leaving.",
                "4. Avoid river embankments and low-lying bridge causeways.",
            ]
        elif disaster_type == DisasterType.LANDSLIDE:
            return [
                "1. Evacuate downslope hazard path immediately perpendicular to flow direction.",
                "2. Watch for unusual signs: ground cracks, tilting trees, sudden muddy water trickles.",
                "3. Stay clear of ghat valley bottoms and culverts.",
            ]
        else:
            return [
                "1. Stay calm and follow authorized emergency personnel directives.",
                "2. Move away from hazardous structures towards the nearest assembly shelter.",
                "3. Keep emergency telephone lines clear for life-safety dispatch.",
            ]
