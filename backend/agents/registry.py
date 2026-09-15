"""
SIH26001 - Phase 4.3: Agent Registry
Coordinates specialized environmental agents with concurrent execution
and graceful partial-failure isolation.
"""

import asyncio
import logging
from typing import Dict, Any, List, Optional
from .base import BaseEnvironmentalAgent
from .schemas import AgentEvidence, AgentContext

logger = logging.getLogger("sih26001.agents.registry")


class AgentRegistry:
    """
    Thread-safe registry for specialized environmental analytical agents.
    """

    def __init__(self):
        self._agents: Dict[str, BaseEnvironmentalAgent] = {}

    def register(self, agent: BaseEnvironmentalAgent) -> None:
        """Registers an environmental agent by canonical key."""
        key = self._canonical_key(agent.name)
        self._agents[key] = agent
        logger.info(f"Registered environmental agent: {agent.name} [key={key}]")

    def get(self, name: str) -> Optional[BaseEnvironmentalAgent]:
        """Retrieves an agent by name or canonical key."""
        return self._agents.get(self._canonical_key(name))

    def list_agents(self) -> List[str]:
        """Returns list of registered agent keys."""
        return list(self._agents.keys())

    async def run_agent(self, name: str, context: AgentContext) -> AgentEvidence:
        """
        Executes a single agent safely with error containment.
        """
        agent = self.get(name)
        if not agent:
            return AgentEvidence(
                agent_name=name,
                status="ERROR",
                location=context.location,
                source_status="UNAVAILABLE",
                observations=[],
                derived_features=[],
                signals=[],
                evidence_strength="NONE",
                data_completeness=0.0,
                limitations=[f"Agent '{name}' is not registered."],
                provenance={"source": "UNKNOWN", "processing": "agent_not_found"},
            )

        try:
            return await agent.analyze(context)
        except Exception as exc:
            logger.error(f"Agent '{name}' failed during analysis: {exc}", exc_info=True)
            return AgentEvidence(
                agent_name=agent.name,
                status="ERROR",
                location=context.location,
                source_status="UNAVAILABLE",
                observations=[],
                derived_features=[],
                signals=[],
                evidence_strength="NONE",
                data_completeness=0.0,
                limitations=[f"Agent execution encountered internal error: {str(exc)}"],
                provenance={"source": agent.name, "processing": "unhandled_exception"},
            )

    async def run_all(self, context: AgentContext) -> Dict[str, AgentEvidence]:
        """
        Executes all registered specialized agents concurrently.
        Isolated failures in one agent do NOT terminate execution of others.
        """
        keys = list(self._agents.keys())
        tasks = [self.run_agent(k, context) for k in keys]
        results = await asyncio.gather(*tasks, return_exceptions=False)

        evidence_dict: Dict[str, AgentEvidence] = {}
        for k, ev in zip(keys, results):
            evidence_dict[k] = ev

        return evidence_dict

    def _canonical_key(self, name: str) -> str:
        """Normalizes agent names to lowercase keys (e.g. 'Rainfall Agent' -> 'rainfall')."""
        return name.lower().replace("agent", "").strip().replace(" ", "_")
