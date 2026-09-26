from fastapi import APIRouter
from .system import router as system_router
from .telemetry import router as telemetry_router
from .replay import router as replay_router
from .alerts import router as alerts_router
from .environment import router as environment_router
from .risk import router as risk_router
from .live_data import router as live_data_router
from .validation import router as validation_router
from .audit import router as audit_router
from .agents import router as agents_router
from .ml import router as ml_router
from .rsf_ml import router as rsf_ml_router
from .risk_fusion import router as risk_fusion_router
from .maharashtra import router as maharashtra_router
from .response_simulation import router as simulation_router
from .demo_protocol import router as demo_protocol_router
from .mobile_roles import router as mobile_roles_router

api_v1_router = APIRouter(prefix="/api/v1")
api_v1_router.include_router(system_router)
api_v1_router.include_router(telemetry_router)
api_v1_router.include_router(replay_router)
api_v1_router.include_router(alerts_router)
api_v1_router.include_router(environment_router, prefix="/environment", tags=["Environmental Data Foundation"])
api_v1_router.include_router(risk_router, prefix="/risk", tags=["Risk Intelligence Foundation"])
api_v1_router.include_router(live_data_router, prefix="/live", tags=["Live Authentic Data"])
api_v1_router.include_router(validation_router, prefix="/validation", tags=["Retrospective Historical Validation"])
api_v1_router.include_router(audit_router, prefix="/audit", tags=["Evidence & Provenance Audit"])
api_v1_router.include_router(agents_router, prefix="/agents", tags=["Specialized Environmental Analytical Agents"])
api_v1_router.include_router(ml_router, prefix="/ml", tags=["Machine Learning Susceptibility"])
api_v1_router.include_router(rsf_ml_router, prefix="/ml", tags=["RSF Dynamic Early Warning"])
api_v1_router.include_router(risk_fusion_router, prefix="/risk", tags=["Risk Fusion"])
api_v1_router.include_router(maharashtra_router, prefix="/maharashtra", tags=["Maharashtra State Operations"])
api_v1_router.include_router(simulation_router, tags=["Safe Route & Response Simulation"])
api_v1_router.include_router(demo_protocol_router, tags=["Demo Protocol & Disaster Simulation"])
api_v1_router.include_router(mobile_roles_router, tags=["Pune Multi-Role Mobile Response"])

