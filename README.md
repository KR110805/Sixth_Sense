# SIH26001 — AI-Based Early Warning and Landslide Risk Monitoring System in NER

[![Smart India Hackathon 2026](https://img.shields.io/badge/SIH-2026-blue.svg)](https://www.sih.gov.in/)
[![Status](https://img.shields.io/badge/Status-Implemented_prototype-emerald.svg)]()
[![FastAPI](https://img.shields.io/badge/Backend-FastAPI_0.115+-009688.svg)](https://fastapi.tiangolo.com)
[![Next.js](https://img.shields.io/badge/Frontend-Next.js_15-black.svg)](https://nextjs.org)
[![PostGIS](https://img.shields.io/badge/Spatial_DB-PostgreSQL_16_+_PostGIS_3.4-336791.svg)](https://postgis.net/)

A modular prototype for environmental intelligence and landslide-risk decision support in the **North Eastern Region (NER)** of India. It is a demonstration and research system, not a production forecasting service.

---

## Current status and scientific boundaries

Implemented: FastAPI APIs, PostGIS integration, MQTT/Node-RED telemetry plumbing, a deterministic simulator, environmental feature processing, six evidence agents, deterministic and multi-source risk fusion, RSF early-warning inference, alert lifecycle handling, WebSockets, and the existing Next.js dashboard.

Experimental: the risk engines, static susceptibility endpoint, RSF early-warning endpoint, and automated alert integration. A `risk_score` is an assessment index, not a landslide probability.

Simulated: the active IoT telemetry and the repository's GSMaP-format rainfall, SWI, and CartoDEM-format raster fixtures. File format or product naming does not establish official provenance; these values were generated locally for benchmark/testing use.

Reconstructed: historical replay timelines and RSF hydromechanical failure sequences. The RSF results are not general real-world NER prediction accuracy.

Unavailable: MOSDAC SWI at the three NER pilot sites because the documented product extent ends at 24°N. Missing observations remain unavailable rather than being converted to numeric defaults.

Authentic: only data whose repository lineage proves direct acquisition, such as cached IMD bulletin records. Live official-source acquisition still requires the relevant credentials and a verifiable download record.

---

## Monorepo Layout

```
sih26001/
├── frontend/                     # Next.js 15 dashboard + Simulation Lab
│   ├── app/                      # Layout, dashboard page, and global styles
│   ├── components/               # Header, StatusCards, SimulationLab, Placeholders
│   ├── lib/                      # API client, WebSocket hooks
│   ├── package.json
│   ├── tsconfig.json
│   └── tailwind.config.ts
├── backend/                      # FastAPI asynchronous backend
│   ├── api/v1/                   # REST / WebSocket routing
│   ├── schemas/                  # Pydantic schemas
│   ├── services/                 # Business logic, PostGIS insertion, WebSocket broadcast
│   ├── db/                       # Async SQLAlchemy engine, session maker, init.sql
│   ├── agents/                   # Six evidence agents and super-agent synthesis
│   ├── models/                   # SQLAlchemy & GeoAlchemy2 entity models
│   ├── Dockerfile                # Container definition
│   ├── requirements.txt
│   └── main.py                   # Application entrypoint
├── simulator/                    # Python deterministic sensor telemetry generator
│   ├── simulator.py              # Main CLI entrypoint
│   ├── scenarios.py              # Normal, Heavy Rain, Slope Instability, Landslide Event
│   └── README.md
├── workflows/                    # Ingestion & Brokering
│   ├── mosquitto/                # Mosquitto MQTT config
│   └── node-red/                 # Node-RED flows and settings
├── docker/
│   └── postgis/                  # Custom ARM64 PostGIS Dockerfile
├── data/                         # Geospatial rasters (DEM), GSI catalogs, reference points
│   └── README.md
├── docs/
│   └── architecture.md           # Current vs Planned architecture
├── docker-compose.yml            # PostgreSQL+PostGIS, Mosquitto, Node-RED, FastAPI stack
├── .env.example                  # Environment configuration template
└── README.md
```

---

## Prerequisites

- **Node.js**: v18.18+ or v20+ or v22+ (`node -v`)
- **npm**: v9+ (`npm -v`)
- **Python**: 3.11, 3.12, or 3.13 (`python3 --version`)
- **Docker & Docker Compose** (optional for local container orchestration): `docker compose version`
- **PostgreSQL 16+ with PostGIS 3.4+** (if running DB outside Docker)

---

## Environment Setup

1. Clone the repository:
   ```bash
   git clone https://github.com/your-org/sih26001.git
   cd sih26001
   ```

2. Configure environment variables:
   ```bash
   cp .env.example .env
   ```
   Inspect `.env` and configure your credentials as desired.

---

## How to Start Services

### Method A: Docker Compose (Full Stack DB + Backend)

To launch the containerized PostGIS database and FastAPI backend:

```bash
docker compose up -d
```

Check service logs:
```bash
docker compose logs -f backend
```

---

### Method B: Local Development (Step-by-Step)

#### 1. Start Database (PostgreSQL + PostGIS)
If using Docker for just the database:
```bash
docker compose up -d db
```
Or start your local PostgreSQL service:
```bash
brew services start postgresql@16  # macOS Homebrew
# or: sudo systemctl start postgresql  # Ubuntu / Debian
```
Ensure PostGIS extension is installed on your target database:
```sql
CREATE EXTENSION IF NOT EXISTS postgis;
```

#### 2. Start FastAPI Backend
```bash
# Create and activate Python virtual environment
python3.13 -m venv backend/.venv
source backend/.venv/bin/activate

# Install dependencies
pip install -r backend/requirements.txt

# Start backend development server
cd backend
uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```

Backend will be accessible at: `http://localhost:8000`  
Interactive Swagger API docs: `http://localhost:8000/docs`

#### 3. Start Next.js Frontend
```bash
cd frontend

# Install Node dependencies
npm install

# Start Next.js development server
npm run dev
```

Frontend will be accessible at: `http://localhost:3000`

---

## Health-Check Verification

### 1. Basic Health Check
```bash
curl -s http://localhost:8000/health | jq .
```
Expected output:
```json
{
  "status": "ok",
  "service": "sih26001-backend"
}
```

### 2. Consolidated System Diagnostics
```bash
curl -s http://localhost:8000/api/v1/system/status | jq .
```
Expected output:
```json
{
  "api": {
    "status": "ok",
    "message": "SIH26001 FastAPI Core Gateway active",
    "details": {
      "version": "0.1.0",
      "service": "sih26001-backend",
      "framework": "FastAPI"
    }
  },
  "database": {
    "status": "ok",
    "message": "PostgreSQL connected with PostGIS v3.4.0",
    "details": {
      "connected": true,
      "postgis_enabled": true,
      "postgis_version": "3.4.0",
      "latency_ms": 1.82
    }
  },
  "sensor_pipeline": {
    "status": "operational",
    "message": "Telemetry ingestion pipeline operational",
    "details": {
      "status": "IMPLEMENTED",
      "supported_sources": [
        "python_simulator",
        "wokwi_esp32",
        "physical_sensors"
      ],
      "decoupled": true
    }
  },
  "risk_engine": {
    "status": "operational",
    "message": "Multi-source risk fusion and specialized agent registry operational",
    "details": {
      "status": "IMPLEMENTED",
      "agents_active": [
        "Rainfall Agent",
        "Soil Agent",
        "Terrain Agent",
        "Satellite Agent",
        "Historical Agent",
        "Sensor Agent",
        "Super Agent"
      ]
    }
  },
  "timestamp": "2026-09-15T12:00:00.000000Z",
  "environment": "development"
}
```
*(Note: If PostgreSQL is offline, `database.status` safely returns `"unavailable"` without crashing the API).*

---

## Scientific Machine Learning & Predictive Modeling Documentation

### 1. Static Landslide Susceptibility Model (Spatial Conditioning)

- **Model Architecture**: Random Forest Classifier
- **Input Dimensions**: Exactly 33 validated geomorphological, hydrological, lithological, and land-use features.
- **Validation Methodology**: 5-fold spatial cross-validation (preventing spatial autocorrelation leakage between adjacent slope units).
- **Discriminatory Performance**:
  - **Random Forest ROC-AUC**: `0.7600` (Note: strictly documented as ROC-AUC; never referred to as "76% accuracy").
- **Benchmark Comparisons**:
  - **Logistic Regression ROC-AUC**: `0.7884`
  - **XGBoost ROC-AUC**: `0.7424`
- **Scientific Integrity Note**: The Random Forest model must **not** be claimed as superior to Logistic Regression. Logistic Regression achieves higher discriminatory ability on this benchmark (`0.7884` vs `0.7600`).
- **Operational Role**: Provides static spatial conditioning index [0, 1]. Real-time warning is governed by dynamic multi-source risk fusion.

### 2. Rate-and-State Friction (RSF) Early Warning Model (Dynamic Triggering)

- **Model Architecture**: Random Forest Classifier on time-series hydromechanical failure precursors.
- **Input Dimensions**: 32 dynamic features (pore water pressure, shear slip velocity, antecedent precipitation windows, stress ratios).
- **Warning Horizon**: 3-hour advance failure forecast window.
- **Validation Methodology**: Leave-One-Event-Out (LOEO) cross-validation across 11 unique failure-event groups.
- **Validation Metrics**:
  - **ROC-AUC**: `0.9914`
  - **PR-AUC**: `0.8939`
  - **Recall**: `0.9394`
  - **F1 Score**: `0.7848`
  - **Brier Score**: `0.0031`
  - **Event Detection Rate**: `100%`
  - **Mean Lead Time**: `5.0 hours`
- **Scientific Limitation & Disclaimer**:
  > **SCIENTIFIC INTEGRITY NOTICE:**
  > These results were obtained from 11 reconstructed hydromechanical failure sequences under simulated/laboratory rate-and-state friction physics. They should **not** be interpreted as general real-world North Eastern Region landslide prediction accuracy, and must **never** be advertised as "99% accurate".

### 3. Unsupervised Anomaly Detection (Isolation Forest)

- **Architecture**: Scikit-Learn `IsolationForest` with Median Absolute Deviation (MAD) robust statistical fallback.
- **Semantics**: Explicitly designated as **UNSUPERVISED ANOMALY DETECTION**. It calculates an anomaly score [0.0, 1.0] reflecting multivariate deviation from historical baselines; it is **not** a landslide prediction probability.

---

## Subsystem Implementation & Provenance Classifications

| Subsystem / Component | Implementation Status | Data Provenance Classification | Notes |
| :--- | :--- | :--- | :--- |
| **FastAPI REST & WebSocket Gateway** | `IMPLEMENTED` | N/A (Software Core) | Sub-millisecond routing, full CORS, OpenAPI docs |
| **PostgreSQL 16 + PostGIS 3.4** | `IMPLEMENTED` | N/A (Database) | Spatial indexing on coordinates, GIS queries |
| **IoT Telemetry Ingestion Pipeline** | `IMPLEMENTED` | `SIMULATED` | Ingests from Python simulator / Wokwi virtual edge |
| **Multi-Source Risk Fusion Service** | `IMPLEMENTED` | N/A (Mathematical Fusion) | Active-weight renormalization across available evidence |
| **Specialized Evidence Agents (6)** | `IMPLEMENTED` | Mixed per domain | Rainfall, Soil, Terrain, Satellite, Historical, Sensor |
| **Super-Agent Synthesis** | `IMPLEMENTED` | N/A (Orchestrator) | Multi-criteria spatial ranking, deterministic fallback |
| **Alert Decision & Dispatch Service** | `IMPLEMENTED` | N/A (Decision Engine) | De-duplication, escalation, MQTT & WebSocket alerts |
| **Static Susceptibility Inference** | `IMPLEMENTED` | `RECONSTRUCTED` | 33 features, artifact at `ml/models/landslide_random_forest.pkl` |
| **RSF Early Warning Inference** | `IMPLEMENTED` | `RECONSTRUCTED` | 32 dynamic features, artifact at `ml/models/rsf_early_warning_model.pkl` |
| **CartoDEM 30m Morphometry** | `IMPLEMENTED` | `SIMULATED` | Generated benchmark rasters in CartoDEM format |
| **GSMaP Rainfall Accumulations** | `IMPLEMENTED` | `SIMULATED` | Hourly HDF5 benchmark fixtures; IMD cached bulletins are `AUTHENTIC` |
| **MOSDAC SWI Soil Moisture** | `IMPLEMENTED` | `UNAVAILABLE` | Pilot sites (25.5°N–27.6°N) strictly outside 5°N–24°N product bounds |
| **Real GIS Map & Road Exposure** | `IMPLEMENTED` | `AUTHENTIC` (OSM Ways) | 123 verified OSM way segments; closure status is `UNAVAILABLE` |
| **Automated CAP/SMS (n8n)** | `EXPERIMENTAL` | N/A | External webhook trigger endpoints defined |

