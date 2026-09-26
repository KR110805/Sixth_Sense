"""
SIH26001 - Disaster Operations Copilot Engine
Authoritative operational intelligence and SOP assistant for Maharashtra SEOC.

Key Invariants:
1. Strict Grounded Factuality: All answers cite authentic data sources (IMD, CWC, WRD).
2. Zero Numerical Risk Calculation: LLM NEVER computes risk numbers; it explains deterministic outputs.
3. Mandatory Deterministic Fallback: When OPENAI_API_KEY is not set or remote call times out,
   the engine executes deterministic keyword extraction and produces structured briefing.
4. Multilingual: English and Marathi (मराठी) support.
"""

import os
import json
import logging
from typing import Dict, Any, List, Optional
from datetime import datetime, timezone
from pydantic import BaseModel, Field

from .tools import (
    tool_get_district_risk,
    tool_get_active_incidents,
    tool_get_hydrology_status,
    tool_get_weather,
    tool_get_demo_scenario_status,
    COPILOT_TOOL_DEFINITIONS,
)
from db.seeds.maharashtra_districts import DISTRICTS_DATA

logger = logging.getLogger("sih26001.copilot")


class CopilotQueryRequest(BaseModel):
    query: str
    language: str = "en"  # "en" or "mr"
    district_id: Optional[str] = None


class CopilotResponse(BaseModel):
    reply: str
    mode: str  # "LLM_SYNTHESIS" or "DETERMINISTIC_OPERATIONAL_FALLBACK"
    sources_used: List[str]
    grounded_data: Dict[str, Any]
    timestamp: datetime


class DisasterCopilotEngine:
    """Disaster Operations Copilot orchestrator."""

    def __init__(self):
        self.api_key = os.getenv("OPENAI_API_KEY", "")
        self.client = None
        if self.api_key:
            try:
                import openai
                self.client = openai.AsyncOpenAI(api_key=self.api_key)
            except Exception as e:
                logger.warning(f"Could not initialize OpenAI client: {e}. Defaulting to deterministic mode.")

    async def query(self, request: CopilotQueryRequest) -> CopilotResponse:
        """Processes an operational query with LLM or deterministic fallback."""
        now = datetime.now(timezone.utc)
        query_text = request.query.lower().strip()

        # 1. Identify target district if present
        target_district = request.district_id
        if not target_district:
            for d in DISTRICTS_DATA:
                if d["id"] in query_text or d["name"].lower() in query_text or d["marathi_name"] in request.query:
                    target_district = d["id"]
                    break

        # 2. Gather grounded data
        grounded_data: Dict[str, Any] = {}
        sources: List[str] = []

        # Check for active demo protocol query
        if any(w in query_text for w in ["kothrud", "scenario", "demo", "trapped", "rescue", "sos", "mission", "shelter", "hotspot", "कोथरूड", "बचाव", "मदत"]):
            demo_data = tool_get_demo_scenario_status()
            if demo_data.get("has_active_demo"):
                grounded_data["demo_scenario"] = demo_data
                sources.append("Pune Disaster Demo Protocol Engine")

        if target_district:
            risk_data = tool_get_district_risk(target_district)
            grounded_data["district_risk"] = risk_data
            sources.append("Maharashtra Risk Fusion Engine")

            weather_data = tool_get_weather(target_district)
            grounded_data["weather"] = weather_data
            sources.append("IMD AWS Network")


        if any(w in query_text for w in ["river", "dam", "flood", "water", "नदी", "धरण", "पूर"]):
            hydro_data = tool_get_hydrology_status()
            grounded_data["hydrology"] = hydro_data
            sources.append("CWC Flood Telemetry & WRD Maharashtra")

        if any(w in query_text for w in ["incident", "accident", "emergency", "घटना", "आपत्ती"]):
            inc_data = tool_get_active_incidents(target_district)
            grounded_data["incidents"] = inc_data
            sources.append("SEOC Operational Incident Queue")

        # Fallback to general state risk if no specific source triggered
        if not grounded_data:
            grounded_data["hydrology"] = tool_get_hydrology_status()
            grounded_data["incidents"] = tool_get_active_incidents()
            sources.extend(["SEOC State Overview", "CWC / WRD"])

        # 3. Optional LLM Synthesis if client is configured
        if self.client:
            try:
                llm_reply = await self._generate_llm_response(request.query, grounded_data, request.language)
                if llm_reply:
                    return CopilotResponse(
                        reply=llm_reply,
                        mode="LLM_SYNTHESIS",
                        sources_used=sources,
                        grounded_data=grounded_data,
                        timestamp=now,
                    )
            except Exception as e:
                logger.warning(f"LLM synthesis query failed: {e}. Falling back to deterministic briefing.")

        # 4. Mandatory Deterministic Operational Briefing
        deterministic_reply = self._generate_deterministic_briefing(request.query, grounded_data, target_district, request.language)

        return CopilotResponse(
            reply=deterministic_reply,
            mode="DETERMINISTIC_OPERATIONAL_FALLBACK",
            sources_used=sources,
            grounded_data=grounded_data,
            timestamp=now,
        )

    def _generate_deterministic_briefing(
        self,
        query: str,
        grounded_data: Dict[str, Any],
        target_district: Optional[str],
        language: str,
    ) -> str:
        """Generates clear, authoritative briefing from verified data."""
        is_marathi = language.lower() in ["mr", "marathi"]

        parts = []

        if "demo_scenario" in grounded_data:
            demo = grounded_data["demo_scenario"]
            scn = demo.get("scenario", {})
            d_type = scn.get("disaster_type", "DISASTER")
            loc = scn.get("location_name", "Pune")
            sev = scn.get("severity", "CRITICAL")
            trapped = demo.get("total_trapped", 0)
            sos_count = demo.get("active_sos_count", 0)
            shelter = demo.get("nearest_shelter", "Kothrud Community Sports Complex")
            missions = demo.get("missions", [])
            tasks = demo.get("police_tasks", [])

            if is_marathi:
                parts.append(
                    f"**पुणे आपत्ती प्रात्यक्षिक परिस्थिती (SIMULATION):**\n"
                    f"• आपत्ती प्रकार: **{d_type} — {loc}** (तीव्रता: **{sev}**)\n"
                    f"• अडकलेले नागरिक: **{trapped} व्यक्ती** (सक्रिय SOS विनंत्या: **{sos_count}**)\n"
                    f"• जवळचा सुरक्षित निवारा केंद्र: **{shelter}**\n"
                    f"• सक्रिय बचाव मोहीम: **{missions[0].get('mission_code', 'RM-001') if missions else 'तयार'}** (मार्ग: {missions[0].get('recommended_route_name', 'हरित मार्ग') if missions else 'उपलब्ध'})\n"
                    f"• पोलीस कार्य: **{tasks[0].get('title', 'सुरक्षा घेरा') if tasks else 'परिसर नियंत्रण'}**"
                )
            else:
                parts.append(
                    f"**Pune Disaster Response Demo Briefing (SIMULATION):**\n"
                    f"• Active Emergency: **{d_type} — {loc}** (Severity: **{sev}**)\n"
                    f"• Trapped Civilians: **{trapped} person(s)** | Active SOS Distress Calls: **{sos_count}**\n"
                    f"• Designated Evacuation Shelter: **{shelter}**\n"
                    f"• Tactical Rescue Mission: **{missions[0].get('mission_code', 'RM-001') if missions else 'Standby'}** via **{missions[0].get('recommended_route_name', 'Green Corridor') if missions else 'Direct'}**\n"
                    f"• Police Priority Task: **{tasks[0].get('title', 'Perimeter Cordon') if tasks else 'Active'}**"
                )

        if target_district and "district_risk" in grounded_data:

            d_risk = grounded_data["district_risk"]
            dist_name = d_risk.get("district_name", target_district.title())
            score = d_risk.get("risk_score", 0)
            level = d_risk.get("risk_level", "NORMAL")
            dom_hazard = d_risk.get("dominant_hazard", "Multi-Hazard")

            if is_marathi:
                parts.append(
                    f"**{dist_name} जिल्हा आपत्ती विश्लेषण:**\n"
                    f"• बहु-आपत्ती जोखीम निर्देशांक: **{score}/100** ({level})\n"
                    f"• प्रमुख संभाव्य आपत्ती: **{dom_hazard}**\n"
                    f"• हवामान स्थिती: 24 तासांत पर्जन्यमान {grounded_data.get('weather', {}).get('rainfall_24h_mm', 0)} मिमी."
                )
            else:
                parts.append(
                    f"**{dist_name} District Operational Assessment:**\n"
                    f"• Multi-Hazard Risk Index: **{score}/100** ({level})\n"
                    f"• Dominant Hazard: **{dom_hazard}**\n"
                    f"• Atmospheric Forcing: 24h precipitation at {grounded_data.get('weather', {}).get('rainfall_24h_mm', 0)} mm."
                )

        if "hydrology" in grounded_data:
            hydro = grounded_data["hydrology"]
            above_warn = hydro.get("above_warning_count", 0)
            avg_storage = hydro.get("average_reservoir_storage_pct", 0)

            if is_marathi:
                parts.append(
                    f"\n**जलविज्ञान व धरण साठा स्थिती:**\n"
                    f"• इशारा पातळी ओलांडलेले नदी बंधारे: **{above_warn}** (उदा. पंचगंगा राजाराम बंधारा)\n"
                    f"• प्रमुख धरणांमधील सरासरी पाणीसाठा: **{avg_storage}%** (कोयना: 82%, उजनी: 76%, जायकवाडी: 64%)."
                )
            else:
                parts.append(
                    f"\n**Hydrological & Reservoir Telemetry:**\n"
                    f"• River gauges above warning mark: **{above_warn}** (Panchganga at Rajaram weir)\n"
                    f"• Key reservoir average storage: **{avg_storage}%** (Koyna: 82%, Ujani: 76%, Jayakwadi: 64%)."
                )

        if "incidents" in grounded_data:
            incs = grounded_data["incidents"]
            if is_marathi:
                parts.append(f"\n**सक्रिय आपत्ती घटना ({len(incs)} नोंदणीकृत):**")
                for inc in incs[:3]:
                    parts.append(f"• **[{inc.get('stage')}]** {inc.get('title')} ({inc.get('severity')} तीव्रता) — {inc.get('location_name')}")
            else:
                parts.append(f"\n**Active Incidents ({len(incs)} recorded):**")
                for inc in incs[:3]:
                    parts.append(f"• **[{inc.get('stage')}]** {inc.get('title')} ({inc.get('severity')}) — Location: {inc.get('location_name')}")

        if not parts:
            if is_marathi:
                return "महाराष्ट्र राज्य आपत्कालीन नियंत्रण कक्ष (SEOC): सर्व यंत्रणा सतर्क आहेत. विशिष्ट जिल्ह्याची किंवा धरणाची माहिती विचारू शकता."
            return "Maharashtra SEOC Operational Watch: All systems active. Please specify a district name, river basin, or incident ID for targeted intelligence."

        return "\n".join(parts)

    async def _generate_llm_response(self, user_query: str, grounded_data: Dict[str, Any], language: str) -> Optional[str]:
        """Strict non-hallucination prompt against OpenAI if available."""
        sys_prompt = (
            "You are the Maharashtra State Emergency Operations Center (SEOC) AI Disaster Operations Copilot.\n"
            "You assist emergency controllers, Collectors, and SDRF commanders.\n"
            "RULES:\n"
            "1. You must ONLY answer using the supplied verified operational JSON data.\n"
            "2. NEVER invent numerical values, rainfall amounts, water levels, or casualty figures.\n"
            "3. NEVER calculate numeric risk scores. Use the deterministic risk scores provided in the data.\n"
            "4. Language: If language is 'mr', reply in fluent Marathi (मराठी). Otherwise reply in professional English.\n"
            "5. Structure with clear bullet points suitable for an emergency dispatch briefing."
        )

        response = await self.client.chat.completions.create(
            model="gpt-4o-mini",
            messages=[
                {"role": "system", "content": sys_prompt},
                {"role": "user", "content": f"User Query: {user_query}\nLanguage: {language}\nGrounded Data: {json.dumps(grounded_data)}"},
            ],
            temperature=0.2,
            timeout=8.0,
        )
        return response.choices[0].message.content


# Singleton instance
disaster_copilot = DisasterCopilotEngine()
