"""
SIH26001 - Phase 4.3: Specialized Environmental Analytical Agents & Super Agent API Router
Exposes multi-agent cross-channel observations, evidence correlation,
and deterministic risk explanations.
"""

import logging
from typing import Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession

try:
    from db.session import get_db
    from agents.schemas import (
        CombinedAgentAnalysisResponse,
        AgentEvidence,
        SuperAgentAnalysis,
    )
    from services.agent_orchestrator import agent_orchestrator
except ImportError:
    try:
        from backend.db.session import get_db
        from backend.agents.schemas import (
            CombinedAgentAnalysisResponse,
            AgentEvidence,
            SuperAgentAnalysis,
        )
        from backend.services.agent_orchestrator import agent_orchestrator
    except ImportError:
        from ...db.session import get_db
        from ...agents.schemas import (
            CombinedAgentAnalysisResponse,
            AgentEvidence,
            SuperAgentAnalysis,
        )
        from ...services.agent_orchestrator import agent_orchestrator

logger = logging.getLogger(__name__)

router = APIRouter()

VALID_AGENTS = {"rainfall", "soil", "terrain", "satellite", "historical", "sensor"}


@router.get(
    "/{location}",
    response_model=CombinedAgentAnalysisResponse,
    summary="Get full multi-agent evidence synthesis and authoritative deterministic risk",
)
async def get_multi_agent_assessment(
    location: str,
    force_refresh: bool = Query(
        False, description="Bypass the 10-second cache and re-evaluate all agents"
    ),
    db: Optional[AsyncSession] = Depends(get_db),
):
    """
    Executes all 6 specialized agents and the Super Agent correlation engine.
    Returns:
    - Authoritative deterministic risk assessment (0-100 score & level)
    - 6 Specialized Agent evidence matrices
    - Super Agent correlation, conflict detection, and SOP recommendations
    """
    loc_clean = location.strip().lower()
    try:
        response = await agent_orchestrator.run_orchestration(
            location=loc_clean,
            db=db,
            force_refresh=force_refresh,
        )
        return response
    except Exception as e:
        logger.exception(f"Multi-agent orchestration error for {location}: {e}")
        raise HTTPException(
            status_code=500,
            detail=f"Agent orchestration failed: {str(e)}",
        )


@router.get(
    "/{location}/analysis",
    response_model=SuperAgentAnalysis,
    summary="Get Super Agent correlation and synthesis only",
)
async def get_super_agent_analysis(
    location: str,
    force_refresh: bool = Query(False, description="Bypass the 10-second cache"),
    db: Optional[AsyncSession] = Depends(get_db),
):
    """
    Returns only the Super Agent cross-channel evidence correlation, physical consistency,
    conflict detection, and operational SOP recommendations.
    """
    loc_clean = location.strip().lower()
    try:
        response = await agent_orchestrator.run_orchestration(
            location=loc_clean,
            db=db,
            force_refresh=force_refresh,
        )
        return response.super_agent_synthesis
    except Exception as e:
        logger.exception(f"Super Agent analysis error for {location}: {e}")
        raise HTTPException(
            status_code=500,
            detail=f"Super Agent synthesis failed: {str(e)}",
        )


@router.get(
    "/{location}/{agent_name}",
    response_model=AgentEvidence,
    summary="Get single specialized analytical agent evidence",
)
async def get_single_agent_evidence(
    location: str,
    agent_name: str,
    force_refresh: bool = Query(False, description="Bypass cache"),
    db: Optional[AsyncSession] = Depends(get_db),
):
    """
    Returns evidence, observations, and signals from a single specialized analytical agent:
    - rainfall
    - soil
    - terrain
    - satellite
    - historical
    - sensor
    """
    loc_clean = location.strip().lower()
    agent_clean = agent_name.strip().lower()

    if agent_clean not in VALID_AGENTS:
        raise HTTPException(
            status_code=404,
            detail=f"Agent '{agent_name}' not found. Valid agents are: {', '.join(sorted(VALID_AGENTS))}",
        )

    try:
        response = await agent_orchestrator.run_orchestration(
            location=loc_clean,
            db=db,
            force_refresh=force_refresh,
        )
        agent_data = response.specialized_agents.get(agent_clean)
        if not agent_data:
            raise HTTPException(
                status_code=404,
                detail=f"No output produced by agent '{agent_clean}'",
            )
        return agent_data
    except HTTPException:
        raise
    except Exception as e:
        logger.exception(f"Error fetching agent {agent_clean} for {location}: {e}")
        raise HTTPException(
            status_code=500,
            detail=f"Agent evaluation failed: {str(e)}",
        )
