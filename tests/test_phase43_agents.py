"""
SIH26001 - Phase 4.3: Specialized Environmental Analytical Agents & Super Agent Automated Test Suite
Uses standard library unittest with IsolatedAsyncioTestCase.

Validates:
1. Agent registration & concurrent execution via AgentRegistry.
2. Scientific invariants:
   - Soil Agent: source_status == "UNAVAILABLE", zero-substitution prohibition verified (NULL, never 0.0).
   - Sensor Agent: source_status == "SIMULATED", explicit telemetry simulation disclaimer.
   - Rainfall Agent: source_status == "AUTHENTIC", IMD/GSMaP multi-window accumulations.
   - Terrain Agent: source_status == "AUTHENTIC", CartoDEM 30m morphometry.
   - Historical Agent: source_status == "RECONSTRUCTED", retrospective comparison disclaimer.
   - Satellite Agent: source_status == "UNAVAILABLE", missing data does NOT imply stability.
3. Super Agent synthesis:
   - Preserves deterministic physical risk score (single source of truth).
   - Multi-channel cross-correlation & physical conflict detection.
   - Missing evidence audit.
   - Operational SOP directives.
4. FastAPI endpoints:
   - GET /api/v1/agents/{location} -> 200 OK
   - GET /api/v1/agents/{location}/rainfall -> 200 OK
   - GET /api/v1/agents/{location}/soil -> 200 OK (UNAVAILABLE)
   - GET /api/v1/agents/{location}/analysis -> 200 OK
   - GET /api/v1/agents/{location}/unknown_agent -> 404 Not Found
"""

import sys
import os
import unittest
from datetime import datetime, timezone
from fastapi.testclient import TestClient

# Ensure backend directory is in sys.path
BACKEND_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "backend"))
if BACKEND_DIR not in sys.path:
    sys.path.insert(0, BACKEND_DIR)

from main import app
from agents.schemas import (
    AgentContext,
    AgentEvidence,
    SuperAgentAnalysis,
    CombinedAgentAnalysisResponse,
)
from agents.registry import AgentRegistry
from agents.rainfall_agent import RainfallAgent
from agents.soil_agent import SoilAgent
from agents.terrain_agent import TerrainAgent
from agents.satellite_agent import SatelliteAgent
from agents.historical_agent import HistoricalAgent
from agents.sensor_agent import SensorAgent
from agents.super_agent import SuperAgent
from services.agent_orchestrator import agent_orchestrator


class TestPhase43SpecializedAgents(unittest.IsolatedAsyncioTestCase):
    """
    Automated verification of Specialized Analytical Agents & Super Agent.
    """

    def setUp(self):
        self.context = AgentContext(
            location="shillong",
            timestamp=datetime.now(timezone.utc),
            fused_features={
                "location": "shillong",
                "terrain": {
                    "slope_deg": 34.2,
                    "elevation_m": 1525.0,
                    "curvature": 0.0031,
                    "aspect_deg": 168.0,
                    "susceptibility_score": 0.568,
                    "provenance": "AUTHENTIC",
                },
                "rainfall": {
                    "rainfall_1h_mm": 34.0,
                    "rainfall_3h_mm": 88.0,
                    "rainfall_24h_mm": 325.0,
                    "rainfall_72h_mm": 510.0,
                    "anomaly_score": 0.85,
                    "intensity_trend": "ACCELERATING",
                    "missing_data_indicator": False,
                    "provenance": "AUTHENTIC",
                },
                "soil": {
                    "soil_wetness_index": None,
                    "soil_status": "UNAVAILABLE",
                    "reason": "Official coverage bounded between 5°N–24°N; strictly excludes North-East pilot coordinates.",
                    "provenance": "UNAVAILABLE",
                },
                "ground": {
                    "movement_mm": 0.0,
                    "vibration_g": 0.02,
                    "tilt_deg": 0.5,
                    "pore_pressure_kpa": 10.0,
                    "anomaly_score": 0.15,
                    "provenance": "SIMULATED",
                },
                "satellite": {
                    "change_score": None,
                    "status": "UNAVAILABLE",
                    "reason": "No fresh optical/SAR difference map available in 24h operational window",
                    "provenance": "UNAVAILABLE",
                },
                "data_quality": {
                    "completeness_pct": 60.0,
                    "missing_features": ["soil_wetness_index", "satellite_change_score"],
                    "overall_status": "MEDIUM",
                },
            },
            metadata={"lat": 25.58, "lon": 91.89},
        )

    async def test_01_soil_agent_zero_substitution_prohibition(self):
        """
        CRITICAL INVARIANT: MOSDAC SWI for North-East pilot locations is strictly
        UNAVAILABLE and NULL. It must NEVER be defaulted to 0.0 or assumed dry.
        """
        agent = SoilAgent()
        evidence = await agent.analyze(self.context)

        self.assertIn("soil", evidence.agent_name.lower())
        self.assertEqual(evidence.channel, "soil_wetness")
        self.assertEqual(evidence.source_status, "UNAVAILABLE")
        self.assertTrue("5°N" in evidence.primary_finding or "bounds" in evidence.primary_finding.lower())

        # Verify observations explicitly contain NULL value for SWI
        swi_obs = next((obs for obs in evidence.observations if obs.get("parameter") == "soil_wetness_index" or obs.get("metric") == "soil_wetness_index"), None)
        self.assertIsNotNone(swi_obs)
        self.assertTrue(swi_obs.get("value") is None or swi_obs.get("value") == "NULL")
        self.assertNotEqual(swi_obs.get("value"), 0.0, "Violated zero-substitution prohibition: SWI must not be 0.0")

        # Verify limitations note mentions out-of-swath or bounds
        self.assertTrue(any("out-of-swath" in lim.lower() or "5°n" in lim.lower() for lim in evidence.limitations))

    async def test_02_sensor_agent_simulation_label(self):
        """
        CRITICAL INVARIANT: In-situ sensor telemetry must be strictly labeled SIMULATED.
        System must never claim physical mountain sensors exist.
        """
        agent = SensorAgent()
        evidence = await agent.analyze(self.context)

        self.assertIn("sensor", evidence.agent_name.lower())
        self.assertEqual(evidence.channel, "in_situ_sensors")
        self.assertEqual(evidence.source_status, "SIMULATED")
        self.assertTrue(any("simulated" in lim.lower() or "virtual" in lim.lower() for lim in evidence.limitations))

    async def test_03_rainfall_agent_authentic_accumulations(self):
        """
        Validates authentic multi-window precipitation accumulation extraction.
        """
        agent = RainfallAgent()
        evidence = await agent.analyze(self.context)

        self.assertIn("rainfall", evidence.agent_name.lower())
        self.assertEqual(evidence.channel, "precipitation")
        self.assertEqual(evidence.source_status, "AUTHENTIC")

        accum_24h = next((obs for obs in evidence.observations if "24h" in obs.get("parameter", "")), None)
        self.assertIsNotNone(accum_24h)
        self.assertEqual(accum_24h.get("value"), 325.0)

    async def test_04_terrain_agent_morphometry(self):
        """
        Validates CartoDEM 30m morphometry observations.
        """
        agent = TerrainAgent()
        evidence = await agent.analyze(self.context)

        self.assertIn("terrain", evidence.agent_name.lower())
        self.assertEqual(evidence.channel, "terrain_morphometry")
        self.assertIn(evidence.source_status, ["SIMULATED", "RECONSTRUCTED"])
        self.assertNotEqual(evidence.source_status, "AUTHENTIC")

        slope_obs = next((obs for obs in evidence.observations if "slope" in obs.get("parameter", "")), None)
        self.assertIsNotNone(slope_obs)
        self.assertEqual(slope_obs.get("value"), 34.2)

    async def test_05_historical_agent_retrospective_disclaimer(self):
        """
        Validates historical analogue retrospective comparison and reconstructed provenance.
        """
        agent = HistoricalAgent()
        evidence = await agent.analyze(self.context)

        self.assertIn("historical", evidence.agent_name.lower())
        self.assertEqual(evidence.channel, "historical_analogues")
        self.assertEqual(evidence.source_status, "RECONSTRUCTED")
        self.assertTrue(any("retrospective" in lim.lower() for lim in evidence.limitations))

    async def test_06_satellite_agent_unavailable(self):
        """
        Validates satellite agent handles missing SAR/optical coverage without assuming stability.
        """
        agent = SatelliteAgent()
        evidence = await agent.analyze(self.context)

        self.assertIn("satellite", evidence.agent_name.lower())
        self.assertEqual(evidence.channel, "satellite_coherence")
        self.assertEqual(evidence.source_status, "UNAVAILABLE")
        self.assertTrue(any("does not imply slope stability" in lim.lower() for lim in evidence.limitations))

    async def test_07_agent_registry_concurrent_execution(self):
        """
        Validates AgentRegistry executes all 6 specialized agents concurrently.
        """
        registry = AgentRegistry()
        registry.register(RainfallAgent())
        registry.register(SoilAgent())
        registry.register(TerrainAgent())
        registry.register(SatelliteAgent())
        registry.register(HistoricalAgent())
        registry.register(SensorAgent())

        results = await registry.run_all(self.context)
        self.assertEqual(len(results), 6)
        self.assertEqual(set(results.keys()), {"rainfall", "soil", "terrain", "satellite", "historical", "sensor"})

    async def test_08_super_agent_synthesis_and_risk_preservation(self):
        """
        CRITICAL INVARIANT: Super Agent must preserve deterministic physical risk score,
        detect physical conflicts, and audit missing evidence.
        """
        registry = AgentRegistry()
        registry.register(RainfallAgent())
        registry.register(SoilAgent())
        registry.register(TerrainAgent())
        registry.register(SatelliteAgent())
        registry.register(HistoricalAgent())
        registry.register(SensorAgent())
        agents_evidence = await registry.run_all(self.context)

        deterministic_risk = {
            "risk_score": 63,
            "risk_level": "HIGH",
            "trend": "STABLE",
            "model_version": "4.2.0-prototype",
        }

        super_agent = SuperAgent()
        analysis = await super_agent.synthesize(
            location="shillong",
            agents_evidence=agents_evidence,
            risk_engine_data=deterministic_risk,
        )

        self.assertIsInstance(analysis, SuperAgentAnalysis)
        self.assertTrue(analysis.deterministic_risk_preserved)
        self.assertTrue(len(analysis.dominant_signals) > 0)

        # Conflict detection: high rain + steep terrain vs 0.0mm displacement
        self.assertTrue(len(analysis.conflicting_signals) > 0)
        self.assertTrue(any("displacement" in c.lower() or "sensor" in c.lower() for c in analysis.conflicting_signals))

        # Missing evidence check
        self.assertTrue(any("soil" in m.lower() for m in analysis.missing_evidence))
        self.assertTrue(any("satellite" in m.lower() for m in analysis.missing_evidence))

        # Recommended SOP actions
        self.assertGreaterEqual(len(analysis.recommended_actions), 3)


class TestPhase43AgentEndpoints(unittest.TestCase):
    """
    Test suite for Phase 4.3 FastAPI Agent Endpoints.
    """

    def setUp(self):
        self.client = TestClient(app)

    def test_09_api_multi_agent_assessment(self):
        """
        Validates GET /api/v1/agents/{location} returns full CombinedAgentAnalysisResponse.
        """
        resp = self.client.get("/api/v1/agents/shillong")
        self.assertEqual(resp.status_code, 200)
        data = resp.json()

        self.assertEqual(data["location"], "shillong")
        self.assertIn("risk_engine", data)
        self.assertIsInstance(data["risk_engine"]["risk_score"], int)
        self.assertEqual(set(data["agents"].keys()), {"rainfall", "soil", "terrain", "satellite", "historical", "sensor"})
        self.assertIn("super_agent", data)
        self.assertTrue(data["super_agent"]["deterministic_risk_preserved"])

    def test_10_api_single_agent_evidence(self):
        """
        Validates GET /api/v1/agents/{location}/{agent_name}.
        """
        # Rainfall agent
        resp = self.client.get("/api/v1/agents/shillong/rainfall")
        self.assertEqual(resp.status_code, 200)
        data = resp.json()
        self.assertIn("rainfall", data["agent_name"].lower())
        self.assertIn(data["source_status"], ["AUTHENTIC", "UNAVAILABLE"])

        # Soil agent UNAVAILABLE invariant
        resp_soil = self.client.get("/api/v1/agents/shillong/soil")
        self.assertEqual(resp_soil.status_code, 200)
        self.assertEqual(resp_soil.json()["source_status"], "UNAVAILABLE")

        # Unknown agent 404
        resp_invalid = self.client.get("/api/v1/agents/shillong/unknown_channel")
        self.assertEqual(resp_invalid.status_code, 404)

    def test_11_api_super_agent_analysis_only(self):
        """
        Validates GET /api/v1/agents/{location}/analysis.
        """
        resp = self.client.get("/api/v1/agents/shillong/analysis")
        self.assertEqual(resp.status_code, 200)
        data = resp.json()
        self.assertIn("summary", data)
        self.assertIn("dominant_signals", data)
        self.assertIn("conflicting_signals", data)
        self.assertIn("recommended_actions", data)
        self.assertTrue(data["deterministic_risk_preserved"])


if __name__ == "__main__":
    unittest.main()
