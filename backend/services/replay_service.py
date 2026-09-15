from typing import List, Optional
from schemas.replay import (
    HistoricalScenario,
    ScenarioSummary,
    ReplayStep,
)
from schemas.alert import AlertPayload
from data.replay_scenarios import (
    get_all_scenarios_summary,
    get_scenario_by_id,
)
from services.alert_service import alert_service


class ReplayService:
    def list_scenarios(self) -> List[ScenarioSummary]:
        return get_all_scenarios_summary()

    def get_scenario(self, scenario_id: str) -> HistoricalScenario:
        return get_scenario_by_id(scenario_id)

    def evaluate_step(self, scenario_id: str, step_index: int) -> ReplayStep:
        scenario = self.get_scenario(scenario_id)
        if step_index < 0 or step_index >= len(scenario.steps):
            raise IndexError(f"Step index {step_index} out of range for scenario {scenario_id}")

        step = scenario.steps[step_index]

        # If step triggered an alert, dispatch via AlertService to MQTT
        if step.triggered_alert:
            payload = AlertPayload(
                alert_id=step.triggered_alert.alert_id,
                severity=step.triggered_alert.severity,
                risk_score=step.triggered_alert.risk_score,
                message=step.triggered_alert.message,
                timestamp=step.triggered_alert.timestamp,
                source="historical_replay_engine",
                scenario_id=scenario.id,
                location={
                    "name": scenario.region,
                    "latitude": scenario.coordinates["latitude"],
                    "longitude": scenario.coordinates["longitude"],
                },
                affected_infrastructure=step.triggered_alert.affected_infrastructure,
                recommended_response=step.triggered_alert.recommended_response,
            )
            alert_service.dispatch_alert(payload)

        return step


replay_service = ReplayService()
