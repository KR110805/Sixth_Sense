# SIH26001 — Backend Agents Architecture (Planned)

> **Phase 1 Status**: This directory is reserved for multi-agent analytical services. No agent implementations or heavy AI orchestration frameworks are loaded in Phase 1.

## Planned Specialized Analysis Agents (Phase 3 & 4)

1. **Rainfall Agent** (`agents/rainfall_agent.py` - Planned):
   - Ingests IMD / satellite precipitation anomalies, computes cumulative antecedent rainfall indices (ARI) and threshold exceedances.
2. **Soil Agent** (`agents/soil_agent.py` - Planned):
   - Monitors volumetric water content, pore water pressure dynamics, and shear strength reduction estimates.
3. **Terrain Agent** (`agents/terrain_agent.py` - Planned):
   - Evaluates slope geometry, digital elevation model (DEM) slope stability indices, flow accumulation, and aspect.
4. **Satellite Agent** (`agents/satellite_agent.py` - Planned):
   - InSAR surface deformation, Sentinel-1 radar backscatter moisture variations, and optical NDVI change detection.
5. **Historical Agent** (`agents/historical_agent.py` - Planned):
   - Cross-references Geological Survey of India (GSI) historical landslide catalogs, return-period metrics, and past failure scars.
6. **Sensor Agent** (`agents/sensor_agent.py` - Planned):
   - Processes physical/simulated edge node telemetry (pore pressure sensors, borehole tiltmeters, wire extensometers).

## Planned Super Agent (Phase 4)

- **Super Agent** (`agents/super_agent.py` - Planned):
   - Synthesizes findings across the six specialized agents into a unified, explainable confidence score, priority assessment, and hazard narrative for NDRF / SDRF / District Disaster Management Authorities.

## Architecture Guidelines for Future Phases
- All agents must consume standardized schemas defined in `backend/schemas/`.
- No hard dependencies on external proprietary cloud agent frameworks; keep agent execution modular and testable with standard Python typing.
