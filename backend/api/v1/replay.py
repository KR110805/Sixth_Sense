from typing import List
from fastapi import APIRouter, HTTPException, Query
from schemas.replay import (
    HistoricalScenario,
    ScenarioSummary,
    ReplayStep,
)
from services.replay_service import replay_service

router = APIRouter(prefix="/replay", tags=["Historical Replay"])


@router.get("/scenarios", response_model=List[ScenarioSummary], summary="List available historical replay scenarios")
async def list_scenarios():
    """Returns available historical landslide replay scenarios with explicit data provenance metadata."""
    return replay_service.list_scenarios()


@router.get("/scenarios/{scenario_id}", response_model=HistoricalScenario, summary="Get complete historical scenario timeline")
async def get_scenario(scenario_id: str):
    """Returns the full chronological step timeline, authentic ground truth, and reconstructed telemetry for a scenario."""
    try:
        return replay_service.get_scenario(scenario_id)
    except KeyError:
        raise HTTPException(status_code=404, detail=f"Scenario '{scenario_id}' not found")


@router.post("/evaluate", response_model=ReplayStep, summary="Evaluate a single replay step and trigger alert dispatch if high/critical")
async def evaluate_step(
    scenario_id: str = Query(..., description="ID of the scenario"),
    step_index: int = Query(..., ge=0, description="Step index to evaluate"),
):
    """Executes multi-source data fusion for a specific timeline step, evaluates deterministic risk, and publishes alerts to MQTT if threshold exceeded."""
    try:
        return replay_service.evaluate_step(scenario_id, step_index)
    except KeyError:
        raise HTTPException(status_code=404, detail=f"Scenario '{scenario_id}' not found")
    except IndexError as e:
        raise HTTPException(status_code=400, detail=str(e))
