"""
SIH26001 - Disaster Copilot Tools & Data Retrievers
Strict tool definitions grounded in deterministic state data:
- District multi-hazard risk
- Active incidents & field reports
- River gauges & dam levels
- Live weather & rainfall
"""

from typing import Dict, Any, List, Optional
from services.maharashtra_service import MaharashtraService
from services.maharashtra_risk_service import MaharashtraRiskService


def tool_get_district_risk(district_id: str) -> Dict[str, Any]:
    """Retrieves deterministic multi-hazard risk evaluation for a district."""
    try:
        eval_out = MaharashtraRiskService.evaluate_district_risk(district_id)
        return eval_out.model_dump(mode="json")
    except Exception as e:
        return {"error": f"District '{district_id}' not found: {str(e)}"}


def tool_get_active_incidents(district_id: Optional[str] = None) -> List[Dict[str, Any]]:
    """Retrieves active disaster incidents with stage and dispatched forces."""
    incidents = MaharashtraService.get_incidents(district_id=district_id)
    return [inc.model_dump(mode="json") for inc in incidents]


def tool_get_hydrology_status() -> Dict[str, Any]:
    """Retrieves river gauge warning marks and major dam storage percentages."""
    summary = MaharashtraService.get_hydrology_summary()
    return summary.model_dump(mode="json")


def tool_get_weather(district_id: str) -> Dict[str, Any]:
    """Retrieves 24h rainfall and alert warning colors for a district."""
    obs = MaharashtraService.get_weather_for_district(district_id)
    return obs.model_dump(mode="json")


def tool_get_demo_scenario_status() -> Dict[str, Any]:
    """Retrieves active demonstration disaster scenario, victims, SOS requests, police tasks, and rescue missions."""
    try:
        from services.demo_protocol_service import DemoProtocolService
        scenario = DemoProtocolService.get_active_scenario()
        if not scenario:
            return {"has_active_demo": False}
        rescue = DemoProtocolService.get_rescue_overview()
        police = DemoProtocolService.get_police_overview()
        citizen = DemoProtocolService.get_citizen_status()
        return {
            "has_active_demo": True,
            "scenario": scenario.model_dump(mode="json"),
            "total_trapped": rescue.total_victims_requiring_aid,
            "active_sos_count": rescue.total_sos_active,
            "sos_requests": [s.model_dump(mode="json") for s in rescue.sos_requests],
            "missions": [m.model_dump(mode="json") for m in rescue.active_missions],
            "police_tasks": [t.model_dump(mode="json") for t in police.active_tasks],
            "crowd_hotspots": police.crowd_hotspots,
            "nearest_shelter": citizen.nearest_safe_location.name if citizen.nearest_safe_location else "Kothrud Community Sports Complex",
        }
    except Exception as e:
        return {"has_active_demo": False, "error": str(e)}


COPILOT_TOOL_DEFINITIONS = [
    {
        "type": "function",
        "function": {
            "name": "get_district_risk",
            "description": "Get deterministic multi-hazard risk score and breakdown for a Maharashtra district.",
            "parameters": {
                "type": "object",
                "properties": {
                    "district_id": {"type": "string", "description": "District code, e.g. 'raigad', 'kolhapur', 'satara'"}
                },
                "required": ["district_id"]
            }
        }
    },
    {
        "type": "function",
        "function": {
            "name": "get_active_incidents",
            "description": "List current active disaster incidents across Maharashtra or for a specific district.",
            "parameters": {
                "type": "object",
                "properties": {
                    "district_id": {"type": "string", "description": "Optional district filter"}
                }
            }
        }
    },
    {
        "type": "function",
        "function": {
            "name": "get_hydrology_status",
            "description": "Get state river gauge levels, danger-mark breaches, and dam reservoir capacities.",
            "parameters": {"type": "object", "properties": {}}
        }
    },
    {
        "type": "function",
        "function": {
            "name": "get_weather",
            "description": "Get precipitation, temperature, and warning color for a Maharashtra district.",
            "parameters": {
                "type": "object",
                "properties": {
                    "district_id": {"type": "string", "description": "District code"}
                },
                "required": ["district_id"]
            }
        }
    },
    {
        "type": "function",
        "function": {
            "name": "get_demo_scenario_status",
            "description": "Get status of active Pune disaster demo protocol (Kothrud earthquake/flood, trapped victims, SOS, police tasks, rescue missions).",
            "parameters": {"type": "object", "properties": {}}
        }
    }
]

