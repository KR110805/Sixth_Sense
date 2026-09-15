# SIH26001 System Architecture

## Overview
**SIH26001 — AI-Based Early Warning and Landslide Risk Monitoring System in NER** is an environmental intelligence platform designed to forecast, monitor, and alert against precipitation-induced and geotechnically-triggered slope failures in the North Eastern Region of India.

---

## Current Architecture: Phase 2 (Real-Time Telemetry Pipeline)

Phase 2 establishes the end-to-end data ingestion, normalization, storage, and visualization flow for environmental sensors.

```mermaid
graph TD
    User["Dashboard Operator / Client"] -->|HTTPS / Next.js| Frontend["Frontend UI (Next.js 15, App Router, Tailwind)"]
    Frontend -->|REST JSON| Backend["FastAPI Backend (Python 3.11/3.13)"]
    Frontend -.->|WebSocket /ws/telemetry| Backend
    
    subgraph Ingestion["Ingestion Layer"]
        Simulator["Python Sensor Simulator"] -->|MQTT| Mosquitto["Mosquitto Broker (Port 1883)"]
        Mosquitto -->|MQTT| NodeRED["Node-RED IoT Normalizer"]
    end
    
    NodeRED -->|HTTP POST /api/v1/telemetry| Backend

    subgraph Backend_Services["Backend Core"]
        Backend --> API["API Layer (api/v1)"]
        API --> SystemService["System & Telemetry Services"]
        SystemService --> DB_Session["DB Session / Connectivity Layer"]
    end
    
    DB_Session -.->|Asyncpg / TCP 5432| PostGIS[("PostgreSQL 16 + PostGIS 3.4 (ARM64 Native)")]

    classDef active fill:#1e293b,stroke:#0ea5e9,stroke-width:2px,color:#f8fafc;
    classDef highlight fill:#064e3b,stroke:#10b981,stroke-width:2px,color:#f8fafc;
    
    class User,Frontend,Backend,API,SystemService,DB_Session,PostGIS active;
    class Simulator,Mosquitto,NodeRED highlight;
```

### Phase 2 Components:
1. **Frontend**: Next.js App Router dashboard featuring a **Simulation Lab** with a live React Flow node graph driven by WebSockets.
2. **Telemetry Ingestion**: `python_simulator` generating deterministic environmental scenarios, publishing to `Mosquitto`, normalized by `Node-RED`, and ingested via FastAPI.
3. **Backend**: FastAPI REST service handling telemetry validation, PostGIS spatial insertion, and WebSocket broadasting.
4. **Database**: PostgreSQL 16 with PostGIS spatial extensions configured via `docker-compose.yml` (custom ARM64 build).

---

## Planned Architecture: Full Production System (Phases 2 – 5)

The planned target architecture expands into an end-to-end multi-agent risk fusion and alert dissemination engine:

```mermaid
graph TD
    subgraph DataSources["Multi-Source Environmental Inputs (Planned Phase 2)"]
        Sensors["IoT Sensors (Tilt, Pore Water, Rain Gauges)"]
        Simulator["Python Sensor Simulator"]
        Wokwi["Wokwi ESP32 Virtual Nodes"]
        IMD["IMD Rainfall Grids & Forecasts"]
        Satellite["Sentinel-1 SAR / InSAR & NDVI"]
        Historical["GSI Historical Landslide Catalog"]
        FieldReports["Citizen / Field Observer Mobile Reports"]
    end

    subgraph Ingestion["Modular Ingestion Layer (Planned Phase 2)"]
        NodeRED["Node-RED Edge Broker / Protocol Normalizer"]
        TelemetryAPI["Standardized Telemetry Ingestion (POST /api/v1/telemetry)"]
    end

    Sensors --> NodeRED
    Wokwi --> NodeRED
    NodeRED --> TelemetryAPI
    Simulator --> TelemetryAPI
    IMD --> TelemetryAPI
    FieldReports --> TelemetryAPI

    subgraph Storage["Persistent Spatial & Time-Series DB (Planned Phase 2)"]
        SpatialDB[("PostgreSQL 16 + PostGIS")]
    end

    TelemetryAPI --> SpatialDB

    subgraph AnalyticalAgents["Specialized Analysis Agents (Planned Phase 3)"]
        RainAgent["Rainfall Agent"]
        SoilAgent["Soil Moisture & Piezometer Agent"]
        TerrainAgent["Terrain & Slope Stability Agent"]
        SatAgent["Satellite InSAR Agent"]
        HistAgent["Historical Analogs Agent"]
        SensorAgent["Sensor Anomaly & Edge Agent"]
    end

    SpatialDB --> AnalyticalAgents

    subgraph Correlation["Synthesis & Decision Engine (Planned Phase 4)"]
        SuperAgent["Super Agent (Reasoning, Spatial Fusion & Synthesis)"]
        RiskEngine["Landslide Hazard Index Calculation"]
    end

    AnalyticalAgents --> SuperAgent
    SuperAgent --> RiskEngine

    subgraph Dissemination["Alert & Visualization Layer (Planned Phase 4/5)"]
        GISMap["GIS 3D/2D Topographic Risk Map"]
        n8n["n8n Workflow Engine"]
        Alerts["Multilingual SMS / CAP Broadcasts / Webhooks"]
    end

    RiskEngine --> GISMap
    RiskEngine --> n8n
    n8n --> Alerts

    classDef active fill:#1e293b,stroke:#0ea5e9,stroke-width:2px,color:#f8fafc;
    classDef planned fill:#0f172a,stroke:#64748b,stroke-dasharray: 5 5,stroke-width:1px,color:#94a3b8;
    class Sensors,Simulator,Wokwi,IMD,Satellite,Historical,FieldReports,NodeRED,TelemetryAPI,RainAgent,SoilAgent,TerrainAgent,SatAgent,HistAgent,SensorAgent,SuperAgent,RiskEngine,GISMap,n8n,Alerts planned;
    class SpatialDB active;
```

---

## Architectural Principles
1. **Decoupled Telemetry**:
   - Backend APIs never depend directly on specific hardware devices, Wokwi, or Node-RED runtime environments.
   - Any client that sends valid JSON matching the telemetry schema can feed the system.
2. **Graceful Degradation**:
   - The dashboard and API gracefully display component availability rather than cascading failures when external databases or sensor streams are unreachable.
3. **Honest System Status**:
   - Subsystems return explicit statuses (`ok`, `not_initialized`, `unavailable`) without synthetic or fake risk scores.
4. **Spatial First**:
   - All spatial coordinates and catchments use standard SRID 4326 (WGS 84) with PostGIS spatial geometry for topological indexing.
