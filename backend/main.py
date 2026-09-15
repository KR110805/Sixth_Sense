import json
import os
from contextlib import asynccontextmanager
from typing import List

from dotenv import load_dotenv
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

# Load local .env if present
load_dotenv()

from api.v1.router import api_v1_router
from api.v1.websocket import router as ws_router
from db.session import engine
from schemas.system import HealthResponse


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup phase
    yield
    # Shutdown phase: dispose database engine pool
    await engine.dispose()


app = FastAPI(
    title="SIH26001 — Landslide Risk Monitoring System Backend",
    description="Backend API and intelligence coordinator for Landslide Early Warning in the North Eastern Region (NER).",
    version="0.1.0",
    lifespan=lifespan,
)

# Parse CORS origins
cors_origins_env = os.getenv("BACKEND_CORS_ORIGINS", '["http://localhost:3000", "http://127.0.0.1:3000"]')
try:
    allow_origins: List[str] = json.loads(cors_origins_env)
except Exception:
    allow_origins = [orig.strip() for orig in cors_origins_env.split(",") if orig.strip()]

app.add_middleware(
    CORSMiddleware,
    allow_origins=allow_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Root health check endpoint
@app.get(
    "/health",
    response_model=HealthResponse,
    tags=["Health"],
    summary="Basic Service Health Check",
)
async def health_check():
    """Returns basic service health status for load balancers and orchestrators."""
    return HealthResponse(
        status="ok",
        service="sih26001-backend",
    )


# Mount API v1 and WebSocket router
app.include_router(api_v1_router)
app.include_router(ws_router)


if __name__ == "__main__":
    import uvicorn

    host = os.getenv("BACKEND_HOST", "0.0.0.0")
    port = int(os.getenv("BACKEND_PORT", "8000"))
    uvicorn.run("main:app", host=host, port=port, reload=True)
