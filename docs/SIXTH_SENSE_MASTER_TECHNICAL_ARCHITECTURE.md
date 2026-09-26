# SIXTH SENSE — MASTER TECHNICAL ARCHITECTURE
## Maharashtra State & District Disaster Intelligence and Operations Platform
### SIH Problem Statement 26206 | Theme: Disaster Management | As-Built Technical Audit & Architecture

```
====================================================================================================
DOCUMENT METADATA
====================================================================================================
Platform:              SIXTH SENSE
Operational Mandate:   Multi-Hazard Disaster Intelligence, Risk Prediction, Early Warning,
                       Authority Command, and Safe Route Evacuation Simulation
Geographic Coverage:   State of Maharashtra (36 Districts, 6 Administrative Divisions)
Pilot Demonstration:   Pune District (14 Talukas, Sahyadri Mountain Passes & Ghat Corridors)
Document Status:       VERIFIED AS-BUILT SYSTEM SPECIFICATION (Source of Truth Audit)
Last Codebase Audit:   September 2026
Verified Baseline:     Git commit fa7a589 (Tag: v0.0-baseline + Post-Baseline Additive Layers)
====================================================================================================
```

---

## 1. EXECUTIVE ARCHITECTURE & PRODUCT MANDATE

**SIXTH SENSE** is an end-to-end, multi-hazard disaster intelligence and emergency operations platform engineered for the **Maharashtra State Emergency Operations Centre (SEOC)** and **District Emergency Operations Centres (DEOCs)**. 

Initially prototyped to address precipitation-induced and geotechnically-triggered slope failures in steep terrain, the platform has grown into a comprehensive, multi-tiered command system spanning state-level macro situational awareness, district-level operations, and field-level verification.

```
       ┌────────────────────────────────────────────────────────────────────────┐
       │                 STATE EMERGENCY OPERATIONS CENTRE (SEOC)               │
       │           Macro Posture • 36 Districts • Cross-Corridor Logistics       │
       └───────────────────────────────────┬────────────────────────────────────┘
                                           │
       ┌───────────────────────────────────▼────────────────────────────────────┐
       │                DISTRICT EMERGENCY OPERATIONS CENTRE (DEOC)             │
       │       Taluka Management • Local Incident Cordon • Resource Dispatch     │
       └───────────────────────────────────┬────────────────────────────────────┘
                                           │
       ┌───────────────────────────────────▼────────────────────────────────────┐
       │                    FIELD-LEVEL GROUND INTELLIGENCE                     │
       │        First Responders (SDRF/NDRF) • IoT Sensors • Citizen Observers  │
       └────────────────────────────────────────────────────────────────────────┘
```

### 1.1 Core Operational Invariants
1. **Source of Truth Integrity:** The platform strictly enforces explicit **Data Provenance** (`LIVE`, `AUTHENTIC`, `SIMULATED`, `RECONSTRUCTED`, `UNAVAILABLE`) across all visualization cards, API payloads, and AI outputs.
2. **Deterministic Risk Precedence:** Generative AI models are strictly prohibited from calculating numerical risk scores. Risk scoring is computed deterministically via physics-informed feature fusion and calibrated ML classifiers.
3. **No Absolute Public Safety Guarantees:** In accordance with emergency operations protocols, all routing systems output `RECOMMENDED LOWER-RISK ROUTE` or `ALTERNATE ROUTE`, never absolute `SAFE ROUTE` or `SAFE AREA`.
4. **Resilient Offline / Hardware-Agnostic Execution:** If external APIs (such as Google Maps 3D Platform or remote satellite feeds) are unreachable or lack API keys, the system gracefully shifts to deterministic local GIS and 2.5D vector relief fallbacks without crashing.

---

## 2. TECHNOLOGY STACK

This table documents the **actual technologies found in the codebase and configuration files**, distinguishing between working, partial, simulated, and planned components.

| Layer | Technology | Version | Purpose in Codebase | Implementation Status |
| :--- | :--- | :--- | :--- | :---: |
| **Frontend Framework** | **Next.js (App Router)** | `15.2.0` (15.5.25 lock) | Server/Client rendering, 55 prerendered routes, dynamic layout | **IMPLEMENTED** |
| **Frontend Core** | **React / React-DOM** | `^19.0.0` | Declarative UI state, reactive component tree, context providers | **IMPLEMENTED** |
| **Language (Web)** | **TypeScript** | `^5.7.3` | End-to-end static typing, schema synchronization, strict validation | **IMPLEMENTED** |
| **Styling & Design** | **Tailwind CSS** | `^3.4.17` | Utility-first government EOC styling (`#171A1F`, `#5F6670`, `#D9DDE3`) | **IMPLEMENTED** |
| **GIS / 2D Mapping** | **Leaflet** | `^1.9.4` | Interactive 2D operational map, vector polygons, incident markers | **IMPLEMENTED** |
| **3D Graphics** | **Three.js** | `^0.185.1` | WebGL 3D Sahyadri mountain relief, extruded crowd density pillars | **IMPLEMENTED** |
| **3D Photorealistic** | **Google Maps 3D Platform** | `maps3d (alpha)` | Photorealistic 3D camera angles and terrain presets for Sahyadri Ghats | **IMPLEMENTED** *(Keys Optional / Graceful Fallback)* |
| **Node Graph** | **@xyflow/react** | `^12.11.6` | Interactive pipeline node graph visualization in Scenario Lab | **IMPLEMENTED** |
| **Iconography** | **Lucide React & Material Symbols** | `^0.475.0` | Standardized emergency and operational tactical icons | **IMPLEMENTED** |
| **Backend Framework**| **FastAPI** | `>=0.115.0` | Asynchronous REST gateway, OpenAPI auto-docs, dependency injection | **IMPLEMENTED** |
| **ASGI Server** | **Uvicorn (Standard)** | `>=0.32.0` | High-throughput asynchronous HTTP/WebSocket server | **IMPLEMENTED** |
| **Data Validation** | **Pydantic / Settings** | `>=2.10.0` / `>=2.6.0` | Schema contract enforcement, data model serialization | **IMPLEMENTED** |
| **Database ORM** | **SQLAlchemy** | `>=2.0.36` | Async ORM models, session factories, PostGIS SQL abstraction | **IMPLEMENTED** |
| **Database Driver** | **Asyncpg & Psycopg3** | `>=0.30.0` / `>=3.2.3`| Native asynchronous PostgreSQL connection driver | **IMPLEMENTED** |
| **Spatial Database** | **PostgreSQL + PostGIS** | `16` / `3.4` (ARM64) | Relational storage, PostGIS spatial indexing (GIST), distance queries | **IMPLEMENTED** *(Dockerized)* |
| **IoT / Messaging** | **Eclipse Mosquitto** | `2.0.x (latest)` | MQTT v3.1.1/v5 broker for telemetry topics and siren activation | **IMPLEMENTED** *(Dockerized)* |
| **IoT Protocol Client**| **Paho-MQTT** | `>=2.0.0` | Python MQTT client for subscribing to sensor telemetry | **IMPLEMENTED** |
| **Edge Router** | **Node-RED** | `latest` | IoT message routing, payload normalization, MQTT-to-WebSocket bridge | **IMPLEMENTED** *(Dockerized)* |
| **Real-Time Push** | **WebSockets** | `>=14.0` | Bi-directional streaming of telemetry and incident broadcasts | **IMPLEMENTED** |
| **Push Notifications**| **Firebase Admin SDK (FCM)** | `>=6.5.0` | Dispatches data-only push notifications to `sih26001_alerts` topic | **PARTIAL** *(Backend only; mobile app not in repo)* |
| **Task Scheduling** | **APScheduler** | `>=3.10.0` | Periodic background data fetchers for government connectors | **IMPLEMENTED** |
| **Authentication** | **PyJWT** | `>=2.8.0` | HS256 signed JWT tokens with RBAC claims (`STATE_CONTROLLER`, etc.) | **IMPLEMENTED** |
| **Scientific ML** | **Scikit-Learn** | `>=1.4.0` | Random Forest classifiers, spatial cross-validation, feature metrics | **IMPLEMENTED** |
| **Numerical Arrays** | **NumPy** | `>=1.26.0` | Vectorized matrix operations, coordinate transformations | **IMPLEMENTED** |
| **Geospatial Formats**| **GeoPandas & H5Py** | `>=3.11.0` | Handling GeoPackage (`.gpkg`) training sets and HDF5 rasters | **IMPLEMENTED** |
| **Raster Processing** | **TiffFile** | `>=2024.0.0` | High-resolution DEM and satellite geotiff extraction | **IMPLEMENTED** |
| **Physical IoT** | **ESP32 Microcontroller (C++)** | Arduino IDE / Wokwi | Embedded siren sketch with WiFi, MQTT subscriber, buzzer/LED pins | **IMPLEMENTED** *(Hardware Firmware)* |
| **Synthetic Sensor** | **Python Sensor Simulator** | Custom Python script | Generates synthetic rainfall, tilt, pore-water pressure telemetry | **SIMULATED** |
| **Cloud Computing** | **Google Cloud Platform** | Compute Engine / Run | Cloud deployment target specified in architecture blueprints | **PLANNED / NOT CURRENTLY ACTIVE** *(Local Docker active)* |
| **Testing Engine** | **Pytest / AnyIO** | `9.1.1` / `4.15.1` | Unit, integration, and asynchronous API testing (30 test suites) | **IMPLEMENTED** |
| **Browser Testing** | **Chrome DevTools Protocol (CDP)**| Custom Python CDP | Automated headless browser visual QA and screenshot capture | **IMPLEMENTED** |

---

## 3. REPOSITORY STRUCTURE

```
SIH26001/
├── .env.example                                # Master environment template
├── docker-compose.yml                          # 4-tier infrastructure orchestration
├── package.json                                # Top-level workspace script configurations
│
├── backend/                                    # FastAPI Core Service
│   ├── api/
│   │   └── v1/                                 # 15 Versioned REST & WebSocket Routers
│   │       ├── router.py                       # Master API aggregator (prefix: /api/v1)
│   │       ├── maharashtra.py                  # State SEOC operations & district management
│   │       ├── response_simulation.py          # Multi-hazard routing & team dispatch
│   │       ├── risk.py & risk_fusion.py        # Multi-factor physics & hazard fusion
│   │       ├── telemetry.py & websocket.py     # Sensor ingestion & real-time broadcasting
│   │       ├── alerts.py                       # Alert lifecycle & deduplication
│   │       ├── ml.py & rsf_ml.py               # ML susceptibility & early warning inference
│   │       ├── live_data.py & environment.py   # Authentic external observations & DEM
│   │       ├── audit.py & validation.py        # Historical replay & provenance verification
│   │       └── system.py                       # Gateway health & service diagnostics
│   ├── db/
│   │   ├── init.sql                            # Spatial healthcheck & telemetry schemas
│   │   ├── session.py                          # Async SQLAlchemy connection engine
│   │   ├── migrations/                         # Versioned SQL migrations (001 to 004)
│   │   │   ├── 002_create_environmental_features.sql
│   │   │   ├── 003_create_risk_assessments.sql
│   │   │   └── 004_create_maharashtra_tables.sql
│   │   └── seeds/
│   │       └── maharashtra_districts.py        # 36 official district baseline data
│   ├── models/                                 # SQLAlchemy ORM Data Models
│   │   ├── maharashtra.py                      # 10 State & District entity tables
│   │   ├── sensor_reading.py                   # PostGIS spatial telemetry table
│   │   ├── environmental_feature.py            # Static physical slope unit features
│   │   └── risk_assessment.py                  # Evaluated hazard risk records
│   ├── schemas/                                # Pydantic Request/Response Schemas
│   │   ├── maharashtra.py                      # District, Weather, Reservoir schemas
│   │   ├── response_planning.py                # Candidate routes, crowd zones, simulation
│   │   ├── risk_fusion.py & risk.py            # Multi-source hazard weights & thresholds
│   │   ├── telemetry.py & alert.py             # Sensor frames & alert payloads
│   │   └── system.py                           # Health status contracts
│   ├── services/                               # Business Logic & Analytical Engines
│   │   ├── maharashtra_service.py              # District inventories & incident queries
│   │   ├── maharashtra_risk_service.py         # Multi-hazard deterministic scoring
│   │   ├── incident_service.py                 # 5-stage incident verification lifecycle
│   │   ├── operations_service.py               # Resource deployment & logistics tracking
│   │   ├── alert_service.py                    # Multi-severity alert dispatch & sirens
│   │   ├── alert_decision_service.py           # Single-owner concurrency-safe alert evaluator
│   │   ├── fcm_dispatcher.py                   # Firebase Cloud Messaging push service
│   │   ├── ws_manager.py                       # WebSocket client broadcast pool
│   │   ├── telemetry_service.py                # Sensor normalization & quality flagger
│   │   ├── response_planning/                  # Simulation Subsystem
│   │   │   ├── scenario_engine.py              # What-if scenario orchestrator
│   │   │   ├── route_engine.py                 # Multi-factor penalty routing algorithm
│   │   │   ├── team_assignment.py              # Force capability & proximity optimization
│   │   │   └── crowd_model.py                  # Ray-casting spatial crowd polygon engine
│   │   ├── copilot/                            # AI Disaster Operations Copilot
│   │   │   ├── engine.py                       # Tool calling & deterministic fallback
│   │   │   └── tools.py                        # Grounded data retriever functions
│   │   ├── auth/                               # Security & Access Control
│   │   │   ├── jwt_handler.py                  # HS256 token encoding & decoding
│   │   │   ├── dependencies.py                 # FastAPI RBAC role validation guards
│   │   │   └── audit.py                        # Operational audit trail logger
│   │   ├── connectors/                         # External Ingestion Pipeline
│   │   │   ├── base.py                         # Abstract connector with provenance
│   │   │   ├── imd_connector.py                # IMD rainfall grids & color watches
│   │   │   ├── cwc_connector.py                # Central Water Commission river stages
│   │   │   ├── wrd_connector.py                # Maharashtra WRD dam reservoir volumes
│   │   │   ├── incois_connector.py             # INCOIS high-wave & coastal alerts
│   │   │   ├── sachet_connector.py             # NDMA SACHET CAP alert parser
│   │   │   └── scheduler.py                    # APScheduler background fetch jobs
│   │   ├── risk/                               # Risk Fusion Engines
│   │   │   ├── dynamic_hazard.py               # Antecedent precipitation & soil saturation
│   │   │   ├── susceptibility.py               # Static terrain slope stability scoring
│   │   │   └── anomaly_detector.py             # Isolation forest kinematic spike detector
│   │   └── live_data/                          # Live Ingestion Interfaces
│   │       ├── source_registry.py              # Authenticity & status tracking
│   │       ├── imd_client.py                   # Direct IMD weather client
│   │       └── mosdac_client.py                # ISRO MOSDAC satellite client
│   ├── Dockerfile                              # Backend container image build
│   └── requirements.txt                        # Pinned backend Python dependencies
│
├── frontend/                                   # Next.js 15 Command Center Interface
│   ├── app/                                    # 55 Pre-rendered Static/Dynamic Routes
│   │   ├── page.tsx                            # Root application landing & redirect
│   │   ├── state/page.tsx                      # Maharashtra State SEOC Command Center
│   │   ├── district/[districtId]/page.tsx      # District Operations Dashboard (e.g., Pune)
│   │   ├── scenario-lab/                       # Simulation Labs
│   │   │   ├── page.tsx                        # Scenario builder & telemetry node graph
│   │   │   └── response-simulation/page.tsx    # Safe Route & Response Simulation
│   │   ├── incidents/page.tsx                  # Incident command & ground truth verification
│   │   ├── resources/page.tsx                  # SDRF/NDRF force logistics & deployment
│   │   ├── alerts/page.tsx                     # Alert broadcast & acknowledgement console
│   │   ├── weather/page.tsx                    # IMD rainfall & cyclone radar feeds
│   │   ├── system/                             # System Administration & Diagnostics
│   │   │   ├── status/page.tsx                 # Core health checks & database latency
│   │   │   ├── data-health/page.tsx            # External connector health & sync status
│   │   │   └── provenance/page.tsx             # Scientific data lineage audit matrix
│   │   └── ...                                 # Specialized intelligence pages
│   ├── components/                             # Modular Component System
│   │   ├── state-command/                      # SEOC Top-Level Components
│   │   │   ├── StateCommandHeader.tsx          # Compact breadcrumb & live clock header
│   │   │   ├── StateSituationStrip.tsx         # Inline KPI operational indicators
│   │   │   ├── StateMap.tsx                    # Full-screen 2D Leaflet state GIS map
│   │   │   ├── StateMapControls.tsx            # 11-layer GIS filter menu & taluka jump
│   │   │   └── CopilotDrawer.tsx               # AI Disaster Copilot chat interface
│   │   ├── district-command/                   # DEOC Local Authority Components
│   │   │   ├── DistrictCommandHeader.tsx       # District Collector operational header
│   │   │   ├── DistrictMap.tsx                 # Taluka-level GIS map with 2D/3D toggle
│   │   │   ├── TalukaCardGrid.tsx              # Risk cards for all district talukas
│   │   │   └── DamWaterLevelTable.tsx          # Real-time dam storage & discharge tracking
│   │   ├── response-planning/                  # Safe Route & 3D Simulation
│   │   │   ├── SafeRouteSimulation.tsx         # Main simulation workspace container
│   │   │   ├── SimulationMap.tsx               # 2D route map with time slider & bottlenecks
│   │   │   ├── Google3DMap.tsx                 # Photorealistic 3D / 2.5D vector relief view
│   │   │   ├── CrowdManagementPanel.tsx        # Spatial crowd density & zone mitigation
│   │   │   ├── RouteComparisonCard.tsx         # Evaluated candidate routes with risk/ETA
│   │   │   └── TeamAssignmentPanel.tsx         # Optimized force dispatch recommendations
│   │   └── layout/
│   │       ├── AppShell.tsx                    # Master layout shell with sidebar navigation
│   │       └── Sidebar.tsx                     # Hierarchical navigation menu
│   ├── lib/                                    # Frontend Business Logic & Data Stores
│   │   ├── maharashtraData.ts                  # Baseline district & divisional metadata
│   │   ├── districtData.ts                     # Pune DEOC talukas, dams, roads, & forces
│   │   ├── responseSimulationData.ts           # Route coordinates, crowd zones, fallback data
│   │   ├── sourceRegistry.ts                   # Data provenance & authenticity registry
│   │   └── gis/                                # GeoJSON Boundary Files
│   │       ├── maharashtra_districts.geojson   # 36 official district polygon boundaries
│   │       ├── maharashtra_rivers.geojson      # Major river network lines
│   │       └── osmTraceableRoads.json          # OpenStreetMap arterial road vectors
│   ├── package.json                            # Frontend Node dependencies & build scripts
│   ├── next.config.mjs                         # Next.js compilation settings
│   └── tailwind.config.ts                      # Custom color tokens & fonts
│
├── ml/                                         # Machine Learning Subsystem
│   ├── models/                                 # Trained Model Binary Artifacts
│   │   ├── landslide_random_forest.pkl         # Static Susceptibility Model (256 MB)
│   │   ├── xgboost_landslide_model.pkl         # Gradient Boosted Comparison Model (1.04 MB)
│   │   ├── rsf_early_warning_model.pkl         # Rate-and-State Friction Model (216 KB)
│   │   ├── feature_schema.json                 # 33 features required for static model
│   │   └── rsf_feature_schema.json             # 32 features required for RSF early warning
│   ├── outputs/                                # Model Evaluation Metrics & JSON Audits
│   │   ├── random_forest_metrics.json          # 5-fold CV metrics (ROC-AUC: 0.7599)
│   │   ├── xgboost_metrics.json                # 5-fold CV metrics (ROC-AUC: 0.7424)
│   │   └── rsf_training_metrics.json           # Time-to-failure early warning metrics
│   ├── train.py & rsf_train.py                 # Reproducible training pipelines
│   └── predict.py & rsf_predict.py             # Inference wrappers with provenance metadata
│
├── simulator/                                  # Telemetry & Sensor Simulation
│   ├── simulator.py                            # Paho-MQTT publisher for synthetic sensors
│   ├── scenarios.py                            # Pre-configured monsoon disaster scenarios
│   ├── virtual_alarm.py                        # Software siren subscriber listening to MQTT
│   └── demo_e2e_pipeline.py                    # End-to-end integration test runner
│
├── hardware/                                   # Physical IoT & Siren Firmware
│   └── esp32_alarm/
│       ├── esp32_alarm.ino                     # C++ Arduino sketch for ESP32 alarm node
│       └── README.md                           # Pinout wiring & MQTT topic documentation
│
├── docker/                                     # Containerization Assets
│   └── postgis/
│       └── Dockerfile                          # ARM64-compatible PostgreSQL + PostGIS image
│
├── workflows/                                  # Middleware Orchestration
│   ├── mosquitto/
│   │   └── mosquitto.conf                      # MQTT broker listener & logging rules
│   └── node-red/
│       ├── flows.json                          # Ingestion & normalization node pipelines
│       └── settings.js                         # Edge security & execution settings
│
├── tests/                                      # Automated Test Suites (30 Test Files)
│   ├── test_response_simulation.py             # Route scoring & team dispatch verification
│   ├── test_crowd_spatial_3d.py                # Polygon ray-casting & bottleneck checks
│   ├── test_maharashtra_phase1.py              # District database & seed integrity
│   ├── test_connectors_phase2.py               # External government feed connectors
│   ├── test_maharashtra_risk_phase4.py         # Multi-hazard risk calculation
│   ├── test_copilot_phase7.py                  # Grounded AI Copilot tool calling
│   └── test_auth_rbac_phase9.py                # JWT authentication & role enforcement
│
└── docs/                                       # Technical Architecture Documentation
    ├── SIXTH_SENSE_MASTER_TECHNICAL_ARCHITECTURE.md
    └── SIXTH_SENSE_CURRENT_STATE_AND_NEXT_ROADMAP.md
```

---

## 4. FRONTEND ARCHITECTURE

The frontend is built on **Next.js 15 (App Router)** and **React 19**, designed to deliver real-time situational awareness for emergency operations without layout shifts, visual clutter, or unnecessary redraws.

```mermaid
graph TD
    User["SEOC / DEOC Operator"] -->|Browser Request| NextServer["Next.js 15 Application Server"]
    
    subgraph ClientShell["Client-Side Operational Shell"]
        AppShell["AppShell Layout"]
        Sidebar["Hierarchical Navigation Sidebar"]
        Header["StateCommandHeader / DistrictHeader"]
        DashboardContext["DashboardContext Provider"]
    end
    
    NextServer --> AppShell
    AppShell --> Sidebar
    AppShell --> Header
    AppShell --> DashboardContext
    
    subgraph Views["Operational Workspaces"]
        StateView["State Command Center (/state)"]
        DistrictView["District Operations (/district/[id])"]
        SimView["Response Simulation (/scenario-lab/response-simulation)"]
        IncidentView["Incident Verification Queue (/incidents)"]
    end
    
    DashboardContext --> Views
    
    subgraph DataServices["Frontend Data Layer"]
        APIClient["REST Client (lib/api.ts)"]
        WSClient["WebSocket Client (useWebSocket.ts)"]
        FallbackData["Static Baseline Stores (districtData.ts)"]
    end
    
    Views --> APIClient
    Views --> WSClient
    Views --> FallbackData
```

### 4.1 Component Architecture & State Management
- **DashboardContext (`components/dashboard/DashboardContext.tsx`):** Central client-side context maintaining active map layers, basemap preference (`light` vs `osm`), authority role context, filter queries, and active modal states.
- **Fail-Safe Data Hydration:** Frontend views attempt asynchronous retrieval from the FastAPI backend via `lib/api.ts`. If the backend is unreachable or offline, the interface falls back to authentic baseline datasets (`lib/maharashtraData.ts`, `lib/districtData.ts`), ensuring zero downtime during command center demonstrations.
- **Strict Cartographic Government Design Tokens:**
  - Canvas Background: `#F5F6F8` (Executive Cool Gray)
  - Card Surfaces: `#FFFFFF` with `#D9DDE3` hairline borders
  - Primary Typography: `#171A1F` (High-contrast slate)
  - Secondary Metadata: `#5F6670` (Subdued operational gray)
  - Command Accent: `#1E40AF` (Deep Sovereign Blue)

---

## 5. FRONTEND ROUTES INVENTORY

The Next.js production build compiles **55 pre-rendered static and dynamic routes**. The primary operational routes are documented below:

| Route Path | Operational Purpose | Access Role | Key Components |
| :--- | :--- | :---: | :--- |
| `/state` | State Macro Situational Awareness & Posture | `STATE_CONTROLLER` | `StateMap`, `StateSituationStrip`, `StateMapControls`, `CopilotDrawer` |
| `/district/[districtId]` | District Operations Dashboard (Pune, Satara, Kolhapur, etc.) | `DISTRICT_COLLECTOR` | `DistrictMap`, `TalukaCardGrid`, `DamWaterLevelTable`, `Google3DMap` |
| `/scenario-lab/response-simulation`| Safe Route & Multi-Force Dispatch Simulation | `OPERATIONS_PLANNER` | `SafeRouteSimulation`, `SimulationMap`, `Google3DMap`, `CrowdManagementPanel` |
| `/scenario-lab` | Telemetry Scenario Builder & Sensor Node Graph | `OPERATIONS_PLANNER` | `@xyflow/react` Node Graph, Scenario Preset Selector |
| `/incidents` | 5-Stage Incident Verification & Cordon Queue | `INCIDENT_COMMANDER` | Incident Triage List, Verification Modals, Field Evidence Viewer |
| `/resources` | SDRF / NDRF Battalion Deployment & Readiness | `LOGISTICS_OFFICER` | Force Inventory Table, Equipment Allocation Cards |
| `/alerts` | Multi-Severity Alert Broadcast & Acknowledgement | `SEOC_OPERATOR` | Active Alert Feed, Siren Heartbeat Tracker, Dispatch Form |
| `/weather` | IMD Radar, Satellite Precipitation, Cyclone Tracks | `MET_OFFICER` | Doppler Radar Tiles, 24h Accumulation Grids |
| `/system/status` | Core Gateway Diagnostics & Database Health | `SYSTEM_ADMIN` | PostGIS Latency Card, Pipeline Throughput Meters |
| `/system/data-health` | External Government Connector Synchronization | `SYSTEM_ADMIN` | IMD/CWC/WRD Live Sync Status Table, Latency Indicators |
| `/system/provenance` | Scientific Data Provenance & Lineage Audit | `AUDIT_OFFICER` | Evidence Matrix, Grounded Source Cross-Reference Table |

---

## 6. BACKEND ARCHITECTURE

The backend is built with **FastAPI** on **Python 3.13**, structured around a decoupled service-oriented architecture with asynchronous database access, single-owner alert evaluation, and deterministic risk modeling.

```
       ┌────────────────────────────────────────────────────────┐
       │                 CLIENT / DASHBOARD / IoT               │
       │           HTTPS REST Requests • WebSockets • MQTT       │
       └───────────────────────────┬────────────────────────────┘
                                   │
       ┌───────────────────────────▼────────────────────────────┐
       │                   FASTAPI GATEWAY                      │
       │         CORS Middleware • JWT RBAC Auth Guards         │
       │                Prefix: /api/v1 (router.py)             │
       └───────────────────────────┬────────────────────────────┘
                                   │
              ┌────────────────────┼────────────────────┐
              │                    │                    │
 ┌────────────▼──────────┐ ┌───────▼──────────┐ ┌───────▼──────────┐
 │ Operational Services  │ │ Analytical Engines│ │ External Feeds   │
 │ • maharashtra_service │ │ • risk_fusion     │ │ • imd_connector  │
 │ • incident_service    │ │ • route_engine    │ │ • cwc_connector  │
 │ • alert_service       │ │ • crowd_model     │ │ • wrd_connector  │
 │ • operations_service  │ │ • copilot_engine  │ │ • incois_connect │
 └────────────┬──────────┘ └───────┬──────────┘ └───────┬──────────┘
              │                    │                    │
              └────────────────────┼────────────────────┘
                                   │
       ┌───────────────────────────▼────────────────────────────┐
       │              PERSISTENCE & SCIENTIFIC ARTIFACTS        │
       │      PostgreSQL 16 + PostGIS • ML Models (PKL/H5)       │
       └────────────────────────────────────────────────────────┘
```

### 6.1 Major Backend Services
- **`maharashtra_service.py`:** Core state operational service providing district inventories, active taluka counts, river basin stages, and dam storage metrics.
- **`maharashtra_risk_service.py`:** Deterministic multi-hazard risk engine computing composite scores ($0\text{--}100$) by fusing weather alerts, reservoir discharge, historical vulnerability, and road accessibility.
- **`incident_service.py`:** Manages the strict 5-stage lifecycle (`REPORTED` $\to$ `VERIFYING` $\to$ `CONFIRMED` $\to$ `RESPONDING` $\to$ `RESOLVED`).
- **`route_engine.py`:** Calculates multi-factor penalty-weighted evacuation and response corridors over OpenStreetMap vector networks.
- **`crowd_model.py`:** Evaluates spatial crowd polygons, ray-casting containment, and road capacity bottlenecks.
- **`copilot/engine.py`:** Translates operational questions into structured tool invocations against deterministic backend services, with bilingual (English/Marathi) deterministic fallbacks.

---

## 7. BACKEND DIRECTORY & SERVICE MATRIX

```
backend/
├── api/v1/                   # 15 Versioned API Routers
│   ├── alerts.py             # Alert lifecycle, broadcasts, and siren triggers
│   ├── audit.py              # Operational audit logs and event history
│   ├── copilot.py            # AI Disaster Copilot query endpoint
│   ├── environment.py        # Environmental features and DEM slope units
│   ├── incidents.py          # Incident verification, escalation, and resolution
│   ├── live_data.py          # Ingestion endpoints for authentic live observations
│   ├── maharashtra.py        # 36 districts, divisions, hydrology, and dams
│   ├── ml.py & rsf_ml.py     # Random forest static and RSF failure inference
│   ├── replay.py             # Historical event re-simulation (e.g., Malin 2014)
│   ├── response_simulation.py# Multi-hazard route planning & force dispatch
│   ├── risk.py & risk_fusion.py # Multi-hazard risk evaluation endpoints
│   ├── system.py             # Gateway health, DB latency, and uptime
│   ├── telemetry.py          # Real-time sensor readings ingestion
│   └── websocket.py          # Bi-directional WebSocket streaming
├── services/                 # 22 Core Business Logic Engines
└── models/                   # 4 SQLAlchemy ORM Schema Modules
```

### Service Responsibility Table:
| Service File | Responsibility | Key Dependencies | Output Contract |
| :--- | :--- | :--- | :--- |
| `maharashtra_service.py` | State/District entity queries, reservoir volumes, weather observations | `db/session.py`, `models/maharashtra.py` | `DistrictOut`, `HydrologySummary` |
| `maharashtra_risk_service.py`| Multi-hazard weighted risk scoring ($0\text{--}100$) | `models/maharashtra.py` | `DistrictRiskEvaluation` |
| `route_engine.py` | Multi-hazard routing penalty calculation | `schemas/response_planning.py` | `CandidateRoute[]` |
| `crowd_model.py` | Ray-casting point-in-polygon & bottleneck analytics | `numpy`, `schemas/response_planning.py`| `CrowdZone[]`, bottleneck flags |
| `team_assignment.py` | Force proximity & capability optimization | Static HQ rosters, route engine | `DispatchedTeam[]` |
| `copilot/engine.py` | Grounded AI query answering & tool execution | `copilot/tools.py`, `openai` (optional) | `CopilotResponse` |
| `alert_decision_service.py` | Concurrency-safe alert evaluation & deduplication | `models/risk_assessment.py` | `AlertBroadcast` |

---

## 8. DATABASE ARCHITECTURE

The persistence tier relies on **PostgreSQL 16** with the **PostGIS 3.4** spatial extension.

```
       ┌────────────────────────────────────────────────────────┐
       │                   FastAPI Application                  │
       └───────────────────────────┬────────────────────────────┘
                                   │ SQLAlchemy 2.0 (Asyncpg)
       ┌───────────────────────────▼────────────────────────────┐
       │                 PostgreSQL 16 + PostGIS                │
       ├────────────────────────────────────────────────────────┤
       │ • Spatial Indexing: GIST (geom)                        │
       │ • Geometry Model:   EPSG:4326 (WGS 84 Lat/Lng)         │
       │ • Storage Engines:  Relational Tables + JSONB          │
       └────────────────────────────────────────────────────────┘
```

### 8.1 Confirmed Database Tables
Derived directly from SQL migrations (`backend/db/migrations/001_initial.sql` through `004_create_maharashtra_tables.sql`):

1. **`divisions`:** 6 administrative divisions of Maharashtra (`id`, `name`, `headquarters`).
2. **`districts`:** 36 administrative districts with PostGIS centroid points, areas, population estimates, and baseline hazard vulnerability.
3. **`data_sources`:** External connector registry tracking feed status (`AUTHENTIC`, `UNAVAILABLE`, `DEGRADED`), last sync timestamp, and failure logs.
4. **`weather_observations`:** Timeseries observations of 1h/24h rainfall, wind, temperature, and IMD alert colors (`GREEN_NORMAL`, `YELLOW_WATCH`, `ORANGE_ALERT`, `RED_WARNING`).
5. **`river_gauges`:** Central Water Commission river monitoring stations with warning levels, danger levels, and current discharge status.
6. **`reservoirs`:** Major Maharashtra dams (Khadakwasla, Koyna, Jayakwadi, Panshet) tracking gross capacity, storage percentage, inflow, and discharge in cusecs.
7. **`incidents`:** 5-stage incident tracking table (`REPORTED` $\to$ `VERIFYING` $\to$ `CONFIRMED` $\to$ `RESPONDING` $\to$ `RESOLVED`) with PostGIS coordinates, casualties, and JSONB dispatched forces.
8. **`field_reports`:** Ground-truth verification queue submitted by field officers, police, or responders.
9. **`maharashtra_risk_evaluations`:** Deterministic multi-hazard risk logs recording composite scores, trends, contributing factors, and provenance metadata.
10. **`audit_logs`:** Non-repudiation audit trail recording actor ID, role, action taken, resource affected, client IP, and UTC timestamp.
11. **`sensor_readings`:** Timeseries telemetry storage for rainfall, pore-water pressure, tilt, displacement, vibration, and temperature with PostGIS Point geometries.
12. **`spatial_healthcheck`:** Healthcheck verification table holding spatial reference datums.

---

## 9. GIS ARCHITECTURE

The GIS layer integrates 2D operational mapping with 3D elevation modeling, clearly distinguishing between verified boundaries, authentic road networks, and simulated crowd footprints.

```
       ┌────────────────────────────────────────────────────────┐
       │                   GIS DISPLAY ENGINE                   │
       ├───────────────────────────┬────────────────────────────┤
       │ 2D Operational GIS        │ 3D Photorealistic / Relief │
       │ • Leaflet 1.9.4           │ • Google Maps 3D Platform  │
       │ • Esri World Light Canvas │ • Three.js Sahyadri Mesh   │
       │ • OpenStreetMap Vector    │ • 2.5D Isometric Fallback  │
       └───────────────────────────┴────────────────────────────┘
```

### 9.1 Data Lineage & Integrity Classification
- **District & Division Boundaries (`AUTHENTIC`):** Sourced from official Maharashtra administrative boundaries (`frontend/lib/gis/maharashtra_districts.geojson`).
- **River Networks (`AUTHENTIC`):** Accurate spatial centerlines for Krishna, Godavari, Bhima, and Panchganga rivers (`frontend/lib/gis/maharashtra_rivers.geojson`).
- **Road Network & Highway Corridors (`AUTHENTIC`):** 1.16 MB OpenStreetMap vector dataset representing NH-48, NH-66, SH-65, and Mumbai-Pune Expressway corridors (`frontend/lib/gis/osmTraceableRoads.json`).
- **Crowd Density Polygons (`SIMULATED`):** 9 authentic polygonal bounding corridors covering Pune ghat passes and urban hubs, dynamically populated with synthetic evacuation density.

---

## 10. AI / MACHINE LEARNING ARCHITECTURE

The platform incorporates **three distinct machine learning models**, strictly isolated from raw heuristic risk calculations.

```
       ┌────────────────────────────────────────────────────────┐
       │              SCIENTIFIC MACHINE LEARNING               │
       ├────────────────────────────────────────────────────────┤
       │ 1. Static Susceptibility Model (RandomForestClassifier) │
       │ 2. Comparison Baseline Model (XGBClassifier)           │
       │ 3. Rate-and-State Friction (RSF) Early Warning Model   │
       └────────────────────────────────────────────────────────┘
```

### 10.1 Detailed Model Specifications

#### Model 1: Static Landslide Susceptibility Classifier
- **Model Architecture:** `RandomForestClassifier` (`n_estimators=300`, `class_weight='balanced'`, `random_state=42`)
- **Binary Artifact:** `ml/models/landslide_random_forest.pkl` (256 MB)
- **Task:** Predicts spatial landslide susceptibility across slope units.
- **Training Dataset:** `India_dataset/India_dataset.gpkg` (Layer: `fit lr`, 124,553 total samples, 3,078 positive landslide occurrences; class imbalance ratio: `39.46:1`).
- **Validation Strategy:** 5-Fold Spatial Cross-Validation using KMeans centroid clustering to prevent spatial data leakage.
- **Validated Performance:**
  - Spatial Cross-Validation Out-of-Fold ROC-AUC: **0.7599** (76.0%)
  - Out-of-Fold PR-AUC: **0.0694**
  - Brier Calibration Score: **0.0261**
  - Optimal Threshold: `0.15` (Precision: 8.8%, Recall: 27.4%, F1: 0.133)
- **Production Usage:** `POST /api/v1/ml/susceptibility`

#### Model 2: Gradient Boosted Susceptibility Comparison Model
- **Model Architecture:** `XGBClassifier` (`max_depth=6`, `learning_rate=0.05`, `scale_pos_weight=39.47`)
- **Binary Artifact:** `ml/models/xgboost_landslide_model.pkl` (1.04 MB)
- **Task:** Comparative benchmark against Random Forest to evaluate non-linear feature interactions.
- **Validated Performance:** Out-of-fold ROC-AUC: **0.7424** (Random Forest proved superior by +0.0176 ROC-AUC).

#### Model 3: Dynamic Rate-and-State Friction (RSF) Early Warning Model
- **Model Architecture:** `RandomForestClassifier` trained on causal hydromechanical timeseries.
- **Binary Artifact:** `ml/models/rsf_early_warning_model.pkl` (216 KB)
- **Task:** Multi-horizon early warning ($30\text{m}$, $1\text{h}$, $3\text{h}$, $6\text{h}$, $12\text{h}$, $24\text{h}$) based on pore pressure, rainfall intensity, and shear strain rates.
- **Training Dataset:** 11 canonical slope failure events comprising 32 engineered features.
- **Production Usage:** `POST /api/v1/ml/rsf-predict`

---

## 11. EARLY WARNING ARCHITECTURE

```
    🌧️ SENSORS & WEATHER  ──>  📊 FEATURE FUSION  ──>  🧠 RSF / ML MODEL
                                                              │
                                                              ▼
    🚨 SIREN / ALARM      <──  👤 AUTHORITY VERIFY  <──  ⚠️ DYNAMIC RISK
```

1. **Prediction:** Forecasts baseline spatial vulnerability and impending slope instability hours in advance.
2. **Detection:** Senses immediate physical triggers (e.g., rainfall rate $> 40\,\text{mm/hr}$, pore-water pressure spikes, or dam outflow $> 4,000\,\text{cusecs}$).
3. **Verification:** Requires human ground-truth confirmation (field reports from local police, tahsildar, or SDRF scouts) before public dissemination.
4. **Response:** Coordinates automated siren activation (`ner/alerts/{severity}`) and multi-agency team dispatch.

---

## 12. AI DISASTER COPILOT ("ASK SIXTH SENSE")

The AI Copilot provides operational decision support grounded exclusively in verified state data.

```
       ┌────────────────────────────────────────────────────────┐
       │           User Operational Query (English / Marathi)   │
       └───────────────────────────┬────────────────────────────┘
                                   │
       ┌───────────────────────────▼────────────────────────────┐
       │             DisasterCopilotEngine (engine.py)          │
       ├────────────────────────────────────────────────────────┤
       │ 1. Entity & District Extraction                        │
       │ 2. OpenAI Function Calling (if OPENAI_API_KEY present) │
       │ 3. Deterministic Operational Fallback (if key absent)  │
       └───────────────────────────┬────────────────────────────┘
                                   │
              ┌────────────────────┴────────────────────┐
              │                                         │
 ┌────────────▼──────────┐                 ┌────────────▼──────────┐
 │ Grounded Tools Called │                 │ Deterministic Rules   │
 │ • get_district_risk   │                 │ • Keyword Matching    │
 │ • get_active_incident │                 │ • Exact Metrics Table │
 │ • get_hydrology_status│                 │ • SOP Directives      │
 │ • get_weather         │                 │ • Bilingual Synthesis │
 └────────────┬──────────┘                 └────────────┬──────────┘
              │                                         │
              └────────────────────┬────────────────────┘
                                   │
       ┌───────────────────────────▼────────────────────────────┐
       │    Grounded Operational Answer + Source Lineage Tags   │
       └────────────────────────────────────────────────────────┘
```

### Implemented Tool Definitions:
- `tool_get_district_risk(district_id)`: Fetches multi-hazard score and breakdown.
- `tool_get_active_incidents(district_id)`: Retrieves active incidents, stage, and dispatched teams.
- `tool_get_hydrology_status()`: Retrieves river gauge danger marks and dam capacities.
- `tool_get_weather(district_id)`: Returns 24h rainfall accumulation and IMD alert level.

---

## 13. RESPONSE PLANNING & SAFE ROUTE SIMULATION

Located at `/scenario-lab/response-simulation`, this module evaluates candidate evacuation corridors and optimizes emergency team assignments.

### 13.1 Multi-Factor Route Cost Formula
Every road segment is evaluated using a weighted multi-factor penalty function:

$$C_{\text{route}} = D + w_{\text{eta}} \cdot \Delta t + w_{\text{hazard}} \cdot R_{\text{hazard}} + w_{\text{crowd}} \cdot P_{\text{crowd}} + P_{\text{road}}$$

Where:
- $D$: Physical road distance in kilometers.
- $\Delta t$: Estimated travel time based on road speed limits and terrain slope.
- $R_{\text{hazard}}$: Proximity penalty to active landslides or flood inundation zones.
- $P_{\text{crowd}}$: Crowd density penalty (+15% for Moderate, +35% for High, +60% for Critical).
- $P_{\text{road}}$: Road classification penalty (+0 for 4-lane Highway, +25 for Single-lane Ghat, $+\infty$ for Blocked Crest).

---

## 14. CROWD SPATIAL INTELLIGENCE & 3D TERRAIN

The platform models civilian crowd congestion as **discrete geographic polygons** rather than misleading heatmaps.

### 14.1 Pune Ghat Demonstration Corridors:
1. **Varandha Ghat Mountain Pass (SH-65):** Single-lane rockfall cut (`845m ASL`) subject to 45mm active crest slump; flagged as a **CRITICAL BOTTLENECK** (2,450 evacuees queued).
2. **Bhor Main Bazaar Staging:** Taluka administrative floor; **MODERATE** density (1,820 evacuees).
3. **Shirwal Highway Gateway (NH-48):** 4-lane bypass corridor; **LOW** density, clear access.
4. **Mulshi / Tamhini Fog Cut:** Steep mountain pass subject to cloudburst runoff; **HIGH** density.
5. **Lonavala Bor Ghat Descent:** Heavy transit corridor on Old NH-48; **HIGH** density.

---

## 15. INCIDENT MANAGEMENT LIFECYCLE

```
  ┌──────────────┐     ┌──────────────┐     ┌──────────────┐
  │  REPORTED    │ ──> │  VERIFYING   │ ──> │  CONFIRMED   │
  └──────────────┘     └──────────────┘     └──────┬───────┘
                                                   │
  ┌──────────────┐     ┌──────────────┐            │
  │   RESOLVED   │ <── │  RESPONDING  │ <──────────┘
  └──────────────┘     └──────────────┘
```

- **REPORTED:** Initial notification received from citizen reports, automated IoT triggers, or IMD nowcasts.
- **VERIFYING:** Incident placed in verification queue; local police or revenue officer dispatched for physical validation.
- **CONFIRMED:** Incident validated; severity escalated to DEOC/SEOC command consoles.
- **RESPONDING:** Tactical resources (SDRF battalions, 108 EMS ambulances) deployed with tracked ETAs.
- **RESOLVED:** Hazard cleared, cordons lifted, and comprehensive post-incident audit log sealed.

---

## 16. ALERT SYSTEM ARCHITECTURE

```
  ⚠️ HAZARD TRIGGER  ──>  ⚖️ DECISION ENGINE  ──>  📢 MULTI-CHANNEL DISPATCH
                                                         │
                                    ┌────────────────────┼────────────────────┐
                                    │                    │                    │
                             ┌──────▼─────┐       ┌──────▼─────┐       ┌──────▼─────┐
                             │ MQTT Siren │       │  FCM Push  │       │ UI Pill &  │
                             │ (ESP32/PC) │       │ (Mobile)   │       │ Audio Tone │
                             └────────────┘       └────────────┘       └────────────┘
```

- **Severities:** `NORMAL` (Green), `WARNING` (Amber), `HIGH` (Orange), `CRITICAL` (Red).
- **Concurrency Safety:** Evaluated through `alert_decision_service.py` to prevent duplicate alerts and alert fatigue.
- **Siren Topic:** Publishes JSON payloads over MQTT to `ner/alerts/{severity}` and `sih/siren/control`.

---

## 17. SENSOR & IoT ARCHITECTURE

```
  ┌────────────────────────────────────────────────────────┐
  │                   Telemetry Sources                    │
  │ • Python Sensor Simulator (simulator/simulator.py)     │
  │ • Physical ESP32 Hardware (hardware/esp32_alarm.ino)   │
  └───────────────────────────┬────────────────────────────┘
                              │ MQTT Protocol (Port 1883)
  ┌───────────────────────────▼────────────────────────────┐
  │             Eclipse Mosquitto MQTT Broker              │
  └───────────────────────────┬────────────────────────────┘
                              │
  ┌───────────────────────────▼────────────────────────────┐
  │              Node-RED Normalization Engine             │
  │       (Payload validation & MQTT-to-HTTP mapping)      │
  └───────────────────────────┬────────────────────────────┘
                              │ HTTP POST /api/v1/telemetry
  ┌───────────────────────────▼────────────────────────────┐
  │             FastAPI Backend (Asyncpg/PostGIS)          │
  └────────────────────────────────────────────────────────┘
```

- **Monitored Telemetry Channels:** Rainfall ($mm/hr$), Soil Moisture ($\%$, Pore-Water Pressure ($kPa$), Ground Movement ($mm$), Tilt Angle ($deg$), Vibration ($g$), Ambient Temperature ($^\circ C$).

---

## 18. DATA CONNECTORS & PROVENANCE REGISTRY

| Agency | Feed Name | Protocol | Auth Type | Current Operational Status |
| :--- | :--- | :---: | :---: | :---: |
| **IMD** | District Rainfall Grids & Forecasts | REST / JSON | API Key | **AUTHENTIC / SIMULATED FALLBACK** |
| **CWC** | River Basins & Flood Gauges | REST / XML | Public / None | **AUTHENTIC / STATIC FALLBACK** |
| **WRD** | Maharashtra Dam Reservoir Storage | REST / HTML | Portal Scraping | **AUTHENTIC / STATIC FALLBACK** |
| **INCOIS** | High Wave & Ocean State Warnings | REST | API Key | **AUTHENTIC / SIMULATED FALLBACK** |
| **SACHET** | NDMA Common Alerting Protocol (CAP) | RSS / XML | Public | **AUTHENTIC / STATIC FALLBACK** |
| **MOSDAC** | ISRO Satellite Rain & InSAR | Web Client | Credentials | **AUTHENTIC / OFFLINE FALLBACK** |
| **OSM** | OpenStreetMap Road Vectors | GeoJSON | None | **AUTHENTIC (LOCAL STATIC)** |

---

## 19. DATA PROVENANCE SYSTEM

To guarantee non-repudiation in judicial or post-disaster audits, every data card, route, and alert displays explicit provenance:

- **`LIVE`:** Real-time stream verified within the past 15 minutes.
- **`AUTHENTIC`:** Official government records or historical disaster archives (e.g., DDMP plans).
- **`RECONSTRUCTED`:** Statistically reconstructed data from published peer-reviewed datasets (e.g., Malin 2014 flume tests).
- **`SIMULATED`:** Synthetically generated data for training, exercises, or scenario stress testing.
- **`UNAVAILABLE`:** Upstream provider offline or credentials unconfigured (system fails safely without inventing data).

---

## 20. AUTHENTICATION & ROLE-BASED ACCESS CONTROL (RBAC)

- **Authentication Protocol:** HS256-signed JSON Web Tokens (`jwt_handler.py`).
- **Authorization Enforcement:** FastAPI dependencies (`dependencies.py`) via `require_role([...])`.
- **Operational Roles:**
  - `STATE_CONTROLLER`: Full administrative access to all 36 districts, state overrides, and siren activations.
  - `DISTRICT_COLLECTOR`: Bound to specific `district_id`; authorized to verify incidents and order local evacuations.
  - `FIELD_RESPONDER`: Ground-truth report submission and sensor inspections.
  - `PUBLIC_VIEWER`: Read-only access to published bulletins and advisories.

---

## 21. DOCKER ARCHITECTURE

Defined completely within [docker-compose.yml](file:///Users/kshitijrenge/SIH26001/docker-compose.yml):

```
┌────────────────────────────────────────────────────────┐
│               Docker Compose Network                   │
│                  (sih26001_network)                    │
├──────────────────┬──────────────────┬──────────────────┤
│ Container:       │ Image / Build:   │ Exposed Port:    │
├──────────────────┼──────────────────┼──────────────────┤
│ sih26001_db      │ ./docker/postgis │ 5432:5432        │
│ sih26001_mosquit │ eclipse-mosquitto│ 1883:1883        │
│ sih26001_nodered │ nodered/node-red │ 1880:1880        │
│ sih26001_backend │ ./backend        │ 8000:8000        │
└──────────────────┴──────────────────┴──────────────────┘
```

---

## 22. CLOUD ARCHITECTURE & DEPLOYMENT TARGETS

- **Target Cloud Environment:** Google Cloud Platform (GCP).
- **Compute:** Scalable container execution via **Cloud Run** or a dedicated **Compute Engine VM** (e2-standard-4).
- **Container Registry:** Google Artifact Registry (`gcr.io` / `pkg.dev`).
- **Networking:** Cloud Virtual Private Cloud (VPC) with firewall rules restricting database port `5432` to internal container traffic.
- **Current Operational Status:** **PLANNED / LOCAL DOCKER VERIFIED ACTIVE** (The repository currently runs natively on local developer hardware and Docker Compose).

---

## 23. DEPLOYMENT PIPELINE

```
  💻 DEVELOPER  ──>  📦 GIT REPO  ──>  🔨 DOCKER BUILD  ──>  ☁️ CLOUD / LOCAL HOST
                                                                     │
                                             ┌───────────────────────┴───────────────────────┐
                                             │                                               │
                                      ┌──────▼─────┐                                  ┌──────▼─────┐
                                      │  Frontend  │                                  │  Backend   │
                                      │ (Port 3000)│                                  │ (Port 8000)│
                                      └────────────┘                                  └────────────┘
```

---

## 24. CORE API ENDPOINTS INVENTORY

| Method | Endpoint | Primary Purpose | Required Role | Backing Service |
| :--- | :--- | :--- | :---: | :--- |
| `GET` | `/api/v1/system/status` | Comprehensive health check and PostGIS latency | None | `system_service.py` |
| `GET` | `/api/v1/maharashtra/districts` | Complete inventory of all 36 Maharashtra districts | None | `maharashtra_service.py` |
| `GET` | `/api/v1/maharashtra/districts/{id}`| Detailed district profile, weather, dams, and roads| None | `maharashtra_service.py` |
| `POST`| `/api/v1/simulation/simulate` | Execute Safe Route & Response Simulation | `OPERATIONS_PLANNER` | `scenario_engine.py` |
| `POST`| `/api/v1/copilot/query` | Grounded AI Disaster Copilot operational queries | None | `copilot/engine.py` |
| `GET` | `/api/v1/maharashtra/incidents`| Active disaster incidents across the state | None | `maharashtra_service.py` |
| `POST`| `/api/v1/maharashtra/incidents/{id}/stage`| Escalate or advance incident operational stage | `DISTRICT_COLLECTOR` | `incident_service.py` |
| `POST`| `/api/v1/telemetry/` | High-frequency IoT sensor telemetry ingestion | None | `telemetry_service.py` |
| `POST`| `/api/v1/ml/susceptibility`| Static Random Forest susceptibility prediction | None | `ml/predict.py` |
| `POST`| `/api/v1/ml/rsf-predict` | Dynamic Rate-and-State Friction early warning | None | `ml/rsf_predict.py` |

---

## 25. TESTING ARCHITECTURE

The repository features automated testing spanning unit tests, integration tests, type checks, and headless browser visual audits:

```
  ┌────────────────────────────────────────────────────────┐
  │                 TESTING INFRASTRUCTURE                 │
  ├────────────────────────────────────────────────────────┤
  │ 1. Backend:  Pytest (30 test suites, AnyIO async tests)│
  │ 2. Frontend: TypeScript compiler (tsc --noEmit)        │
  │ 3. Build:    Next.js production build (55 routes)      │
  │ 4. Visual:   Chrome DevTools Protocol (CDP) Screenshots│
  └────────────────────────────────────────────────────────┘
```

- **Verified Backend Coverage:** 15/15 tests passing in `tests/test_response_simulation.py` and `tests/test_crowd_spatial_3d.py`.
- **Verified Type Safety:** 0 errors across 100+ TypeScript modules.
- **Verified Production Compilation:** 55 of 55 static pages successfully generated.

---

## 26. OBSERVABILITY & SYSTEM DIAGNOSTICS

- **Health Endpoints:** `/api/v1/system/status` monitors API uptime, database PostGIS connection latency ($< 3\,\text{ms}$), and ingestion queue depth.
- **Data Health Dashboard (`/system/data-health`):** Real-time monitoring of external government sync jobs (IMD, CWC, WRD), latency metrics, and failure logs.
- **Operational Audit Log (`/system/provenance`):** Immutable event log tracking every operational stage advancement, alert dispatch, and role elevation.

---

## 27. SECURITY SPECIFICATION

- **Authentication:** Stateless signed JSON Web Tokens (HS256) with strict 24-hour expiration.
- **Input Validation:** Strict Pydantic parsing preventing SQL injection and memory buffer overruns.
- **CORS Hardening:** Configured strictly for authorized frontend hosts (`http://localhost:3000`, `http://127.0.0.1:3000`).
- **Fail-Safe Identity Default:** In non-authenticated developer environments, requests default to local operational identities with logged attribution.

---

# COMPACT OPERATIONAL FLOWCHARTS

```
====================================================================================================
FLOWCHART INSTRUCTIONS:
The following flowcharts use ONLY bold words, shapes, icons, and arrows to convey direct
operational sequences without paragraph-heavy clutter.
====================================================================================================
```

---

## 28. END-TO-END DISASTER RESPONSE FLOW

```
                ┌───────────────────────────┐
                │ 🌧️ 🛰️ 📡 **DATA INGESTION**│
                │ **WEATHER • SENSORS • SAT**│
                └─────────────┬─────────────┘
                              │
                              ▼
                ┌───────────────────────────┐
                │ 🗄️ **SPATIAL DATA LAYER** │
                │ **POSTGRESQL • POSTGIS**  │
                └─────────────┬─────────────┘
                              │
                              ▼
                ┌───────────────────────────┐
                │ 🧠 **INTELLIGENCE FUSION** │
                │ **PHYSICS • AI • ML**     │
                └─────────────┬─────────────┘
                              │
                              ▼
                ┌───────────────────────────┐
                │ ⚠️ **MULTI-HAZARD RISK**  │
                │ **PREDICTION & DETECTION**│
                └─────────────┬─────────────┘
                              │
                              ▼
                ┌───────────────────────────┐
                │ 👤 **HUMAN VERIFICATION** │
                │ **AUTHORITY SIGN-OFF**    │
                └─────────────┬─────────────┘
                              │
                              ▼
                ┌───────────────────────────┐
                │ 🗺️ **RESPONSE PLANNING**  │
                │ **ROUTE • FORCE DISPATCH**│
                └─────────────┬─────────────┘
                              │
                              ▼
                ┌───────────────────────────┐
                │ 🚒 🚑 👮 **RESPOND**      │
                │ **SDRF • NDRF • EMS**     │
                └─────────────┬─────────────┘
                              │
                              ▼
                ┌───────────────────────────┐
                │ 📢 🚨 **ALERT BROADCAST** │
                │ **SIREN • CITIZEN CAP**   │
                └─────────────┬─────────────┘
                              │
                              ▼
                ┌───────────────────────────┐
                │ 📊 **OPERATIONAL AUDIT**  │
                │ **TRACEABILITY & LEARNING**│
                └─────────────┬─────────────┘
                              │
                              └────────↺
```

---

## 29. STATE TO FIELD COMMAND FLOW

```
                ┌───────────────────────────┐
                │ 🏛️ **STATE SEOC**         │
                │ **MACRO STRATEGY**        │
                └─────────────┬─────────────┘
                              │
                              ▼
                ┌───────────────────────────┐
                │ 🗺️ **DISTRICT DEOC**       │
                │ **LOCAL TACTICAL COMMAND**│
                └─────────────┬─────────────┘
                              │
                              ▼
                ┌───────────────────────────┐
                │ 📍 **INCIDENT REPORT**    │
                │ **GROUND SIGNAL IDENTIFIED│
                └─────────────┬─────────────┘
                              │
                              ▼
                ┌───────────────────────────┐
                │ 👤 **GROUND RECON VERIFY**│
                │ **POLICE • FIELD OFFICER**│
                └─────────────┬─────────────┘
                              │
                              ▼
                ┌───────────────────────────┐
                │ 🧠 **AI & ML RISK CHECK** │
                │ **SUSCEPTIBILITY & CROWD**│
                └─────────────┬─────────────┘
                              │
                              ▼
                ┌───────────────────────────┐
                │ 🗺️ **EVACUATION ROUTE**   │
                │ **LOWER-RISK CORRIDOR**   │
                └─────────────┬─────────────┘
                              │
                              ▼
                ┌───────────────────────────┐
                │ 🚒 🚑 **TACTICAL DISPATCH**│
                │ **DEPLOY ON SCENE**       │
                └─────────────┬─────────────┘
                              │
                              ▼
                ┌───────────────────────────┐
                │ 🏠 **SHELTER & STAGING**  │
                │ **CIVILIAN PROTECTION**   │
                └─────────────┬─────────────┘
                              │
                              ▼
                ┌───────────────────────────┐
                │ 🔄 **STATUS FEEDBACK**    │
                │ **INCIDENT RESOLVED**     │
                └───────────────────────────┘
```

---

## 30. AI COPILOT INTERACTION FLOW

```
                ┌───────────────────────────┐
                │ 👤 **USER QUERY**         │
                │ **OPERATIONAL QUESTION**  │
                └─────────────┬─────────────┘
                              │
                              ▼
                ┌───────────────────────────┐
                │ 🧠 **INTENT EXTRACTION**  │
                │ **DISTRICT & HAZARD CODE**│
                └─────────────┬─────────────┘
                              │
                              ▼
                ┌───────────────────────────┐
                │ 🔧 **TOOL CALLING**       │
                │ **RETRIEVE EXACT METRICS**│
                └─────────────┬─────────────┘
                              │
                              ▼
                ┌───────────────────────────┐
                │ 📊 **DETERMINISTIC DATA** │
                │ **WEATHER • DAMS • RISK** │
                └─────────────┬─────────────┘
                              │
                              ▼
                ┌───────────────────────────┐
                │ 🧠 **LLM / RULE SYNTHESIS**│
                │ **ZERO RISK CALCULATION** │
                └─────────────┬─────────────┘
                              │
                              ▼
                ┌───────────────────────────┐
                │ ✅ **GROUNDED BRIEFING**   │
                │ **ACTIONABLE EXPLANATION**│
                └─────────────┬─────────────┘
                              │
                              ▼
                ┌───────────────────────────┐
                │ 📚 **PROVENANCE ATTACHED** │
                │ **SOURCE & TIMESTAMP CITED│
                └───────────────────────────┘
```

---

## 31. SAFE ROUTE & RESPONSE SIMULATION FLOW

```
                ┌───────────────────────────┐
                │ 🚨 **INCIDENT & DESTINATION│
                │ **BLOCKED ROAD REPORTED** │
                └─────────────┬─────────────┘
                              │
                              ▼
                ┌───────────────────────────┐
                │ 🗺️ **ROAD NETWORK GRAPH**  │
                │ **OSM HIGHWAYS & BRIDGES**│
                └─────────────┬─────────────┘
                              │
                              ▼
                ┌───────────────────────────┐
                │ 👥 **CROWD SPATIAL DENSITY│
                │ **POLYGONS & BOTTLENECKS**│
                └─────────────┬─────────────┘
                              │
                              ▼
                ┌───────────────────────────┐
                │ ⚠️ **HAZARD EXPOSURE**    │
                │ **SLOPE FAILURE & FLOOD** │
                └─────────────┬─────────────┘
                              │
                              ▼
                ┌───────────────────────────┐
                │ 🧮 **MULTI-FACTOR SCORING**│
                │ **DISTANCE • RISK • DELAY│
                └─────────────┬─────────────┘
                              │
                              ▼
                ┌───────────────────────────┐
                │ 🛣️ **CANDIDATE CORRIDORS** │
                │ **RECOMMENDED & ALTERNATE│
                └─────────────┬─────────────┘
                              │
                              ▼
                ┌───────────────────────────┐
                │ 🚒 **FORCE OPTIMIZATION** │
                │ **PROXIMITY & CAPABILITY**│
                └─────────────┬─────────────┘
                              │
                              ▼
                ┌───────────────────────────┐
                │ 🔄 **WHAT-IF RE-ROUTING** │
                │ **SIMULATE NEW BLOCKAGES**│
                └─────────────┬─────────────┘
                              │
                              ▼
                ┌───────────────────────────┐
                │ ✅ **EXECUTE LOWER-RISK** │
                │ **CLEAR CONVOY ADVANCE**  │
                └───────────────────────────┘
```

---

## 32. MASTER SYSTEM ARCHITECTURE DIAGRAM

```
====================================================================================================
SIXTH SENSE MASTER SYSTEM ARCHITECTURE
====================================================================================================

      👤 STATE CONTROLLER / DISTRICT COLLECTOR / RESCUE FORCES / CITIZENS
                                    │
                                    ▼
┌────────────────────────────────────────────────────────────────────────┐
│                   FRONTEND COMMAND & LAB WORKSPACE                     │
│                        (Next.js 15 + React 19)                         │
│                                                                        │
│ • State Command Center (/state)      • District Operations (/district) │
│ • Safe Route Simulation (/lab)       • Leaflet 2D GIS + Three.js 3D    │
│ • Incident Verification Console      • AI Disaster Copilot Drawer      │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │ HTTPS REST / WebSockets
                                    ▼
┌────────────────────────────────────────────────────────────────────────┐
│                        FASTAPI GATEWAY ROUTER                          │
│                            (Python 3.13)                               │
│                                                                        │
│ • JWT RBAC Auth Guards               • Dynamic Route Scoring           │
│ • Deterministic Risk Fusion          • 5-Stage Incident Lifecycles     │
│ • Copilot Tool Calling Orchestrator  • WebSocket Connection Pools      │
└─────────┬─────────────────────────┬──────────────────────────┬─────────┘
          │                         │                          │
          ▼                         ▼                          ▼
┌──────────────────┐      ┌──────────────────┐      ┌──────────────────┐
│   ML INFERENCE   │      │ DATA CONNECTORS  │      │ IoT & TELEMETRY  │
│                  │      │                  │      │                  │
│ • Random Forest  │      │ • IMD Weather    │      │ • Mosquitto MQTT │
│   Susceptibility │      │ • CWC River Weir │      │ • Node-RED Edge  │
│ • RSF Early      │      │ • WRD Dam Levels │      │ • ESP32 Sirens   │
│   Warning Engine │      │ • INCOIS Wave    │      │ • Sensor Sim     │
└─────────┬────────┘      └─────────┬────────┘      └─────────┬────────┘
          │                         │                         │
          └─────────────────────────┼─────────────────────────┘
                                    │
                                    ▼
┌────────────────────────────────────────────────────────────────────────┐
│                      PERSISTENCE & SPATIAL ENGINE                      │
│                       (PostgreSQL 16 + PostGIS)                        │
│                                                                        │
│ • 36 Administrative Districts        • Sensor Telemetry Timeseries     │
│ • 14 Dam Reservoirs & Discharges     • Immutable Audit Trail Logs      │
│ • Active Incidents & Field Reports   • OSM Arterial Highway Vectors    │
└────────────────────────────────────────────────────────────────────────┘
```

---

## 33. CURRENT LIMITATIONS & DEVELOPMENT ROADMAP

To maintain strict truth-in-advertising and SIH evaluation integrity, the following limitations in the current codebase are explicitly documented:

1. **Live Government Feeds vs Static Baselines:**
   - *Status:* **PARTIAL**
   - *Limitation:* The connectors framework (`backend/services/connectors/`) is fully implemented with provenance contracts; however, in default offline demo mode without live government API keys, the system relies on authentic static baselines (`lib/maharashtraData.ts`).
2. **Native Mobile App (Android):**
   - *Status:* **PLANNED / NOT CURRENTLY ACTIVE**
   - *Limitation:* The backend features an active Firebase Cloud Messaging dispatcher (`backend/services/fcm_dispatcher.py`) publishing to `sih26001_alerts`; however, the client Android native application is not housed within this repository.
3. **Google 3D Maps Photorealistic Rendering:**
   - *Status:* **IMPLEMENTED WITH AUTOMATIC FALLBACK**
   - *Limitation:* Full Google 3D photorealistic tiles require a valid `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` with `maps3d` alpha API enabled. If unconfigured or WebGL is disabled, the system automatically runs the 2.5D isometric vector relief fallback.
4. **Cloud Infrastructure:**
   - *Status:* **CONTAINERIZED LOCAL / CLOUD TARGET PLANNED**
   - *Limitation:* The complete stack runs locally via Docker Compose (`sih26001_db`, `sih26001_mosquitto`, `sih26001_nodered`, `sih26001_backend`). Cloud Run and multi-region VM deployment are documented target architectures.

---

```
====================================================================================================
END OF MASTER TECHNICAL ARCHITECTURE DOCUMENT
SIXTH SENSE — Autonomous Disaster Intelligence & Multi-Hazard Command Platform
====================================================================================================
```
