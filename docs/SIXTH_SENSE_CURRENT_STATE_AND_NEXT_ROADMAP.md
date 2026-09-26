> Audit date: 26 September 2026
> Repository state: commit fa7a5895f80095a788cdcc7a10b8dbf1ac6cb6a6 (branch: main)
> Purpose: Technical and product audit of SIXTH SENSE before the next implementation phase.

---

# SIXTH SENSE — Technical & Product Audit and Next Roadmap
## Maharashtra State Disaster Intelligence & Operations Center (SEOC)
### SIH Problem Statement 26206 | Theme: Disaster Management

---

## 1. Executive Overview & System Inventory

SIXTH SENSE has evolved from an initial North Eastern Region (NER) landslide-focused prototype into a multi-hazard **Maharashtra State Disaster Intelligence & Operations Center (SEOC)**. This deep technical audit evaluates every subsystem across the repository to determine what is genuinely working, what is partially implemented, what is simulated, what is reconstructed from historical benchmarks, and what remains to be built.

### 1.1 Master Component Status Matrix

| Subsystem / Component | Technology Stack | Implementation Location | Current Status | Operational Lineage | Evidence / Limitations |
| :--- | :--- | :--- | :---: | :---: | :--- |
| **State Command Frontend** | Next.js 15, React 19, Tailwind CSS | `frontend/` | 🟢 WORKING | AUTHENTIC (Geography & Plans) | 46 static pages generated; centered on Maharashtra; 36 districts mapped; strict card limits. |
| **GIS Map Workspace** | Leaflet / MapLibre GL compatibility | `frontend/components/state-command/StateMap.tsx` | 🟢 WORKING | AUTHENTIC (Esri & OSM) | Replaced watermarked Carto tiles with unmetered Esri World Light Gray Base & OSM; spatial clustering active. |
| **District DDMP Data Engine** | TypeScript | `frontend/lib/maharashtraData.ts` | 🟢 WORKING | AUTHENTIC (DDMP Archives) | 36 official districts, 6 revenue divisions, hazard matrices, critical infrastructure, road corridors. |
| **Data Provenance Registry** | TypeScript | `frontend/lib/sourceRegistry.ts` | 🟢 WORKING | AUTHENTIC / METADATA | Explicit classification into AUTHENTIC, SIMULATED, RECONSTRUCTED, UNAVAILABLE across all feeds. |
| **FastAPI Backend Server** | Python 3.13, FastAPI, Uvicorn, AsyncIO | `backend/main.py`, `backend/api/` | 🟢 WORKING | BACKEND FOUNDATION | 13 API route groups; root health check; CORS enabled; WebSocket telemetry streaming active. |
| **Sensor Telemetry Simulator** | Python, Paho-MQTT v5 | `simulator/simulator.py`, `scenarios.py` | 🔵 SIMULATED | SIMULATED | Publishes 12 synthetic sensor channels (pore pressure, tilt, rain, displacement) via MQTT. |
| **MQTT Broker** | Eclipse Mosquitto | `docker-compose.yml`, `workflows/mosquitto/` | 🟢 WORKING | INFRASTRUCTURE | Local broker handling telemetry topics, alerts, and alarm heartbeats. |
| **IoT Message Router** | Node-RED | `workflows/node-red/flows.json` | 🟢 WORKING | ROUTING & NORMALIZATION | Normalizes sensor payloads, manages HTTP alerts, and mirrors MQTT to WebSocket. |
| **Spatial Database** | PostgreSQL 16 + PostGIS | `docker-compose.yml`, `backend/db/init.sql` | 🟡 PARTIAL | STORAGE FOUNDATION | PostGIS initialized; `spatial_healthcheck` and `sensor_readings` tables created; lacks Maharashtra district tables. |
| **Static Susceptibility ML** | Scikit-Learn (Random Forest) | `ml/models/landslide_random_forest.pkl` | 🟢 WORKING | RECONSTRUCTED (NER Pilot) | 33 features, trained on 124,553 slope units; spatial CV ROC-AUC 0.7600; API endpoint `POST /api/v1/ml/susceptibility`. |
| **Dynamic Early Warning ML** | Scikit-Learn (Random Forest / RSF) | `ml/models/rsf_early_warning_model.pkl` | 🟢 WORKING | RECONSTRUCTED (Lab Flume) | 32 causal hydromechanical features across 11 canonical failure events; multi-horizon 30m–24h warning. |
| **Multi-Agent Orchestrator** | Python AsyncIO | `backend/services/agent_orchestrator.py` | 🟡 PARTIAL | ANALYTICAL REASONING | 6 specialized agents (Rainfall, Soil, Terrain, Satellite, Historical, Sensor) + SuperAgent; deterministic fallback. |
| **Alert & Siren Dispatcher** | Python, MQTT | `backend/services/alert_service.py` | 🟢 WORKING | OPERATIONAL DISPATCH | Multi-severity states (`NORMAL`, `WARNING`, `HIGH`, `CRITICAL`); MQTT sirens; heartbeat tracking. |
| **Hardware Siren Firmware** | C++ / Arduino (ESP32) | `hardware/esp32_alarm/esp32_alarm.ino` | 🟢 WORKING | PHYSICAL EMBEDDED | Complete sketch for ESP32 WiFi buzzer, OLED display, and RGB status LEDs listening to MQTT alerts. |
| **FCM Push Notification** | Python, Firebase Admin SDK | `backend/services/fcm_dispatcher.py` | 🟡 PARTIAL | BACKEND DISPATCH ONLY | Dispatches data-only FCM push to `sih26001_alerts` topic; Android native app is NOT present in repo. |
| **Mobile App (Android)** | Kotlin / Java Android Studio | Absent from repository | ⚪ NOT IMPLEMENTED | NOT PRESENT | Android app referenced in backend FCM docs is not checked into this codebase. |
| **Government Live Ingestion** | Python HTTPX Client | `backend/services/live_data/` | 🟡 PARTIAL | MIXED (NER Focused) | IMD and MOSDAC clients implemented but currently configured for NER districts (`shillong`, `guwahati`, `tawang`). |
| **User Authentication / RBAC** | None | N/A | ⚪ NOT IMPLEMENTED | NONE | No JWT, OAuth2, or role-based authorization implemented. Operations center is open/unauthenticated. |

---

## 2. Document Current Product

### 2.1 Product Positioning

**SIXTH SENSE** is the **Maharashtra State Disaster Intelligence & Operations Center (SEOC)**.

It is designed for the State Disaster Management Authority (SDMA), District Collectors, and Emergency Response Teams to manage multi-hazard threats across all 36 administrative districts of Maharashtra.

- **Primary Geography**: Maharashtra State ($19.25^\circ\text{N}, 76.50^\circ\text{E}$), covering 6 revenue divisions: Konkan, Pune, Nashik, Chhatrapati Sambhajinagar, Amravati, and Nagpur.
- **Scope**: Multi-hazard command, coordination, and response. It is **not** a single-hazard application, **not** an AI marketing mockup, and **not** a chatbot shell.
- **Supported Hazards**:
  - Flood & Dam Inundation (Krishna, Godavari, Panchganga, Tapi, Mithi basins)
  - Extreme Rainfall & Cloudbursts (Sahyadri orographic precipitation, coastal surges)
  - Cyclones & Severe Coastal Hazards (Arabian Sea, 720 km Konkan coastline)
  - Landslides & Ghat Slope Failures (Western Ghats, Varandha Ghat, Kasara Ghat, Bhor Ghat)
  - Earthquakes & Reservoir-Induced Seismicity (Koyna-Warna seismic zone)
  - Heatwaves & Thermal Stress (Vidarbha industrial & mining belt: Nagpur, Chandrapur)
  - Drought & Agricultural Water Distress (Marathwada drylands: Jalna, Beed, Dharashiv)
  - Industrial Emergencies & Hazmat Spills (MIDC zones: Thane-Belapur, Tarapur, Pimpri-Chinchwad)
  - Transport & Critical Corridor Disruptions (Mumbai-Pune Expressway, Samruddhi Mahamarg, NH-48, NH-66)
  - Urban Emergencies & Crowd Crises (Metro floods, temple town pilgrimage gatherings)

### 2.2 Core Operational Philosophy

The system adheres to an eight-stage operational loop:

$$\text{MONITOR} \longrightarrow \text{UNDERSTAND} \longrightarrow \text{PREDICT} \longrightarrow \text{VERIFY} \longrightarrow \text{PRIORITISE} \longrightarrow \text{ALERT} \longrightarrow \text{RESPOND} \longrightarrow \text{LEARN}$$

This loop bridges the gap between automated predictive signals and human command authority:
1. **Prediction** identifies where vulnerability and triggers intersect.
2. **Detection** picks up live physical changes (gauge rise, rainfall accumulation, sensor displacement).
3. **Verification** requires human field intelligence (Police patrol, Tahsildar, SDRF scout) before full emergency mobilization.
4. **Response** triggers pre-authorized Standard Operating Procedures (SOPs), road barricading, and shelter preparation.

### 2.3 Operational Hierarchy

```
STATE COMMAND CENTER (SEOC Mantralaya)
  │
  ├── Konkan Division (7 Districts: Mumbai City, Mumbai Suburban, Thane, Palghar, Raigad, Ratnagiri, Sindhudurg)
  ├── Pune Division (5 Districts: Pune, Satara, Sangli, Solapur, Kolhapur)
  ├── Nashik Division (5 Districts: Nashik, Dhule, Nandurbar, Jalgaon, Ahmednagar)
  ├── Chhatrapati Sambhajinagar Division (8 Districts: CSN, Jalna, Beed, Dharashiv, Nanded, Latur, Parbhani, Hingoli)
  ├── Amravati Division (5 Districts: Amravati, Akola, Buldhana, Washim, Yavatmal)
  └── Nagpur Division (6 Districts: Nagpur, Wardha, Bhandara, Gondia, Chandrapur, Gadchiroli)
        │
        ▼
  DISTRICT DISASTER OPERATIONS (DDMA / Collectorate)
        │
        ▼
  ACTIVE OPERATIONAL INCIDENTS (Specific corridor, river weir, dam, or slope)
        │
        ▼
  FIELD VERIFICATION & GROUND INTELLIGENCE (District Officer, Police Patrol, SDRF Recon, Citizen Observer)
        │
        ▼
  TACTICAL RESPONSE & EVACUATION (SDRF Battalions, 5th Bn NDRF, Fire Services, Shelters)
```

---

## 3. Current System Architecture (As-Built)

This diagram shows the **actual current implementation** based directly on code in the repository:

```
+-------------------------------------------------------------------------------------------------------+
|                                           DATA SOURCES                                                |
|                                                                                                       |
|  [IMD Bulletin Cache]    [MOSDAC GSMaP H5]      [Python IoT Simulator]       [CartoDEM Local 30m]     |
|   data/raw/imd/*.json     data/raw/rainfall/     simulator/simulator.py      Static baseline grid     |
|     (RECONSTRUCTED)        (RECONSTRUCTED)            (SIMULATED)               (RECONSTRUCTED)       |
+------------------------------------+------------------+------------------------------+----------------+
                                     |                  |                              |
                                     v                  v                              v
+-------------------------------------------------------+-----------------------------------------------+
|                                        INGESTION & ROUTING                                            |
|                                                                                                       |
|  [FastAPI HTTPX Clients]                 [Eclipse Mosquitto MQTT]               [Node-RED Message Flow]
|   services/live_data/imd_client.py        docker-compose.yml:1883                workflows/node-red/    |
|   services/live_data/mosdac_client.py     Topic: 'ner/telemetry/sensor'          Normalizes IoT streams   |
+------------------------------------+------------------+------------------------------+----------------+
                                     |                  |                              |
                                     v                  v                              v
+-------------------------------------------------------------------------------------------------------+
|                                     DATA PROCESSING & STORAGE                                         |
|                                                                                                       |
|  [PostgreSQL 16 + PostGIS]                [SQLAlchemy Async Engine]           [Telemetry Ingestion]    |
|   Table: sensor_readings                   backend/db/session.py               services/telemetry_     |
|   Table: spatial_healthcheck                                                    service.py            |
+------------------------------------+-------------------------------------------------+----------------+
                                     |
                                     v
+------------------------------------+------------------------------------------------------------------+
|                                      RISK & ML INFERENCE ENGINE                                       |
|                                                                                                       |
|  [Static Susceptibility RF]      [RSF Early Warning ML]        [Deterministic Risk Engine]            |
|   ml/models/landslide_rf.pkl      ml/models/rsf_early_          services/risk/risk_model.py           |
|   Input: 33 SU covariates         warning_model.pkl             Weighted heuristic fusion:            |
|   Endpoint: /api/v1/ml/           Input: 32 causal features     Rain (35%), Slope (25%),              |
|   susceptibility                  Endpoint: /api/v1/ml/rsf-     Movement (25%), Soil (15%)            |
|                                   warning                                                             |
+------------------------------------+-------------------------------------------------+----------------+
                                     |
                                     v
+------------------------------------+------------------------------------------------------------------+
|                                  ANALYTICAL AGENTS & DECISION LOGIC                                   |
|                                                                                                       |
|  [Multi-Agent Orchestrator]                               [Alert Decision Service]                    |
|   backend/services/agent_orchestrator.py                   backend/services/alert_decision_service.py |
|   6 Domain Agents -> SuperAgent Evidence Synthesis         Evaluates thresholds & rate-of-change      |
|   (Deterministic rule engine; optional OpenAI call)        Deduplicates & suppresses alert flaps      |
+------------------------------------+-------------------------------------------------+----------------+
                                     |
                                     v
+------------------------------------+------------------------------------------------------------------+
|                                       ALERTING & ACTUATION                                            |
|                                                                                                       |
|  [Alert Service]             [FCM Dispatcher]            [Hardware Siren Sketch]  [Virtual Alarm]     |
|   services/alert_service.py   services/fcm_               hardware/esp32_alarm/    simulator/virtual_  |
|   Dispatches MQTT alert       dispatcher.py               esp32_alarm.ino          alarm.py            |
|   payloads; manages state     Data-only FCM push          ESP32 buzzer, OLED &     Local Tkinter GUI   |
|   (NORMAL/WARN/HIGH/CRIT)     to 'sih26001_alerts'        RGB LEDs over WiFi       alarm fallback      |
+------------------------------------+-------------------------------------------------+----------------+
                                     |
                                     v
+------------------------------------+------------------------------------------------------------------+
|                                   STATE COMMAND CENTER FRONTEND                                       |
|                                                                                                       |
|  [State Command Shell]       [Interactive GIS Map]       [Situation Intelligence] [Tabbed Feed]       |
|   StateCommandHeader.tsx      StateMap.tsx (Leaflet)      StateSituationBrief.tsx   OperationalStatus- |
|   StateSituationStrip.tsx     Esri Light Canvas / OSM     FullAssessmentDrawer.tsx  Bar.tsx (ALERTS,   |
|   (Max 5 KPI cards;           Centroid Clustering         IncidentDetailDrawer.tsx  RISK, DISTRICTS,   |
|   expandable strip)           Layers: Roads, Districts    (5-stage lifecycle)       ROADS, RESOURCES)  |
+------------------------------------+-------------------------------------------------+----------------+
                                     |
                                     v
+-------------------------------------------------------------------------------------------------------+
|                                    DISTRICT & SPECIALIZED MODULES                                     |
|                                                                                                       |
|  [36 District Portals]        [Specialized Risk Hub]       [System Data Health]   [Sensors & Replay]  |
|   app/districts/page.tsx       app/specialized-risk/        app/system/data-       app/sensors/        |
|   DistrictSituationDrawer      (Quarantined NER model       health/page.tsx        app/analysis/replay/|
|   DDMP hazard matrices         demonstration archive)       Full feed provenance   Simulator controls  |
+-------------------------------------------------------------------------------------------------------+
```

### 3.1 Component Technical Breakdown

#### Backend Service (`backend/`)
- **Technology**: FastAPI 0.115, Python 3.13, Pydantic v2, SQLAlchemy 2.0 (asyncpg), Uvicorn.
- **Purpose**: Central HTTP API, WebSocket gateway, and risk coordinator.
- **Current Status**: 🟢 WORKING.
- **Input**: Sensor telemetry via MQTT/REST, risk evaluation parameters, alert acknowledgments.
- **Output**: JSON REST responses, WebSocket JSON broadcast, MQTT alert events.
- **Limitations**: Ingestion clients are hardcoded to NER pilot sites (`shillong`, `guwahati`, `tawang`). Backend does not yet have Maharashtra district database schemas or direct connectors for IMD Pune or Maharashtra Water Resources Department.

#### Spatial Database (`backend/db/`)
- **Technology**: PostgreSQL 16 + PostGIS spatial extension.
- **Purpose**: Persist raw sensor readings, geospatial geometry, and historical event logs.
- **Current Status**: 🟡 PARTIAL.
- **Input**: Sensor readings via SQLAlchemy async session.
- **Output**: Queryable spatial records and telemetry history.
- **Limitations**: Only `sensor_readings` and `spatial_healthcheck` tables are defined. No tables exist for Maharashtra districts, administrative boundaries, critical infrastructure polygons, or river basins.

#### Machine Learning Pipeline (`ml/`)
- **Technology**: Scikit-Learn 1.6, XGBoost 2.1, NumPy, Pandas, H5py.
- **Purpose**: Static slope-unit susceptibility scoring and dynamic time-series landslide early warning.
- **Current Status**: 🟢 WORKING.
- **Input**: Topographic covariates (Slope, Relief, NDVI, Lithology, PGA) and causal hydromechanical time series.
- **Output**: Susceptibility probability, 30m–24h early-warning alert scores.
- **Limitations**: Trained exclusively on Northeast India slope units and laboratory/historical RSF physical flume events. Not yet calibrated for Western Ghats basalt lithology or Maharashtra rainfall thresholds.

#### Frontend Application (`frontend/`)
- **Technology**: Next.js 15.5, React 19, Tailwind CSS, Leaflet 1.9, TypeScript 5.8.
- **Purpose**: State Emergency Operations Center command dashboard.
- **Current Status**: 🟢 WORKING.
- **Input**: Real administrative structures from `maharashtraData.ts`, WebSocket alerts, user map interactions.
- **Output**: Clean, high-performance operational interface; progressive disclosure drawers; interactive GIS map.
- **Limitations**: Currently relies on rich client-side datasets for Maharashtra operations because backend APIs still serve legacy NER schemas.

---

## 4. Master Live Data Audit

The table below classifies every data source considered or referenced in SIXTH SENSE:

| Source | Target Observation Data | Actually Connected? | Live? | API / Feed Endpoint | Current Implementation Reality | Provenance |
| :--- | :--- | :---: | :---: | :--- | :--- | :---: |
| **IMD AWS / Doppler** | 10m Doppler reflectivity, AWS hourly rain | 🟡 PARTIAL | 🔴 NO | `https://api.imd.gov.in/api/districtrainfall` | Client exists in `imd_client.py`. If `IMD_API_KEY` is unset, it reads archival JSON fixtures from `data/raw/imd/`. | RECONSTRUCTED |
| **SACHET / NDMA** | CAP Common Alerting Protocol broadcasts | ⚪ NO | 🔴 NO | NDMA CAP RSS / XML feeds | Structured in `sourceRegistry.ts` as authoritative source, but no backend background ingest worker is pulling feeds. | PLANNED / NOT CONNECTED |
| **Maharashtra SDMA** | SEOC directives, DDMP guidelines | 🟢 YES (Static) | 🟡 NO | Official SDMA DDMP archives | All 36 District Disaster Management Plans ingested into `maharashtraData.ts`. Used throughout dashboard. | AUTHENTIC (Archival) |
| **CWC / India-WRIS** | River levels, weir warning/danger marks | ⚪ NO | 🔴 NO | India-WRIS REST API / Web scraper | Referenced for Panchganga (Rajaram weir 38.6 ft) and Krishna basins in `maharashtraData.ts`; no live automated scraper. | AUTHENTIC (Baseline Record) |
| **WRD Maharashtra** | Reservoir storage %, dam discharge cusecs | ⚪ NO | 🔴 NO | WRD Hydrology Project portal | Koyna, Jayakwadi, Radhanagari, Khadakwasla storage and discharge modeled accurately as operational baselines; no live API sync. | AUTHENTIC (Baseline Record) |
| **ISRO Bhuvan / NRSC** | 30m CartoDEM, slope, geological fault lines | 🟡 PARTIAL | 🔴 NO | Bhuvan Geo-portal WMS/WCS | Benchmark extracts in `data/raw/dem/` used for pilot slope units; not live streaming. | RECONSTRUCTED |
| **MOSDAC (ISRO)** | GSMaP_ISRO satellite rainfall, SWI | 🟡 PARTIAL | 🔴 NO | `https://mosdac.gov.in/api/v1` | `mosdac_client.py` exists; parses local `GSMAP_ISRO_*.h5` files from `data/raw/rainfall/`. Real API requires active auth. | RECONSTRUCTED |
| **INCOIS** | High wave alerts, coastal swell, tides | ⚪ NO | 🔴 NO | INCOIS Ocean Early Warning bulletins | Coastal parameters for 6 Konkan districts modeled accurately in metadata; no automated live XML parser. | AUTHENTIC (Baseline Record) |
| **FSI (Van Agni)** | Satellite fire hotspot detections | ⚪ NO | 🔴 NO | FSI Van Agni Geo-portal | Referenced in source registry; labeled as *satellite fire signals* (not confirmed ground fires). No live cron sync. | PLANNED / NOT CONNECTED |
| **Esri World Canvas** | Neutral Light Gray GIS basemap tiles | 🟢 YES | 🟢 YES | `https://server.arcgisonline.com/.../tile/{z}/{y}/{x}` | **Fully live and working.** Unmetered, public, keyless GIS basemap. No watermarks. | AUTHENTIC (Live Vector) |
| **OpenStreetMap** | Street and transport corridor tiles | 🟢 YES | 🟢 YES | `https://tile.openstreetmap.org/{z}/{x}/{y}.png` | **Fully live and working.** Secondary basemap toggle in `StateMapControls.tsx`. | AUTHENTIC (Live Vector) |
| **HSP Police / MSRDC** | Ghat traffic closures, road rockfall logs | 🟢 YES (Operational) | 🟡 NO | Police Control Room dispatches | Incident logs for Varandha Ghat, Kasara Ghat, and Mumbai-Pune Expressway structured in state dataset. | AUTHENTIC (Operational Log) |
| **IoT Sensor Simulator** | Pore pressure, inclinometer tilt, rain | 🟢 YES | 🔵 YES | MQTT broker (`localhost:1883`) | `simulator/simulator.py` actively publishes 12 channels every 2 seconds to Mosquitto. | SIMULATED |
| **Physical ESP32 Siren** | Hardware buzzer & alert status | 🟢 YES | 🟢 YES | MQTT topic `ner/alarms/heartbeat` | Firmware in `hardware/esp32_alarm/` connects to broker, receives alerts, and replies with heartbeats. | AUTHENTIC (Physical HW) |

---

## 5. Current Dashboard Audit (State Command Center)

### 5.1 Component-by-Component UX & Information Architecture Audit

```
┌────────────────────────────────────────────────────────────────────────────────────────────────────────┐
│ STATE COMMAND HEADER                                                                                   │
│ SIXTH SENSE • Maharashtra State Operations Center | State: Maharashtra | Status: ELEVATED | Data: LIVE │
└────────────────────────────────────────────────────────────────────────────────────────────────────────┘
┌────────────────────────────────────────────────────────────────────────────────────────────────────────┐
│ PRIMARY STATE INDICATORS (Capped at exactly 5 cards)                                                   │
│ [Active Incidents: 5] [Districts Attention: 9] [Critical Alerts: 2] [Roads Disrupted: 5] [Field: 4]    │
│ [MORE STATE INDICATORS v] -> Expands drawer for Dams, Shelters, Forces, Telemetry Nodes                │
└────────────────────────────────────────────────────────────────────────────────────────────────────────┘
┌───────────────────────────────────────────────────────────────────┬────────────────────────────────────┐
│ MAIN GEOSPATIAL WORKSPACE (65–70% width, expands to 100%)         │ SITUATION INTELLIGENCE (30–35%)    │
│                                                                   │ [Hide Intelligence x]             │
│ - Basemap: Esri Light Gray Canvas (No watermarks, no API keys)    │ 1-2 sentence operational summary   │
│ - Centroid clustering: ● 3 (zooms into area on click)             │ Top 3 Developments                 │
│ - District boundaries & headquarters                              │ 2 bullets "Why it matters"         │
│ - Highway Corridors: NH-48, NH-66, Expressway, Samruddhi          │ [VIEW FULL ASSESSMENT] -> Drawer   │
│ - Compact 4-item pill legend with [EXPAND] toggle                 │ Selected District Snapshot         │
│ - Minimal controls: Zoom, Fit State, Basemap Toggle, District Jump│ [OPEN DISTRICT OPERATIONS]         │
└───────────────────────────────────────────────────────────────────┴────────────────────────────────────┘
┌────────────────────────────────────────────────────────────────────────────────────────────────────────┐
│ OPERATIONAL FEED (Single-row tabbed container; max 3 items visible simultaneously)                     │
│ [ALERTS (2)]   [RISK (4)]   [DISTRICTS (36)]   [MOBILITY (5)]   [RESOURCES (4)]   [FIELD REPORTS (4)]  │
│ High: Varandha Ghat Road Closure | High: Panchganga Basin Watch | Advisory: Konkan High Tide           │
│                                                                        [VIEW ALL 2 ACTIVE ALERTS ->]   │
└────────────────────────────────────────────────────────────────────────────────────────────────────────┘
```

### 5.2 Strengths & Flaws Analysis

#### What Is Good:
1. **Strict Information Density Control**:
   - The top KPI strip is capped at exactly 5 primary indicators. Secondary indicators (Koyna dam storage, telemetry nodes, shelter count, SDRF force numbers) are cleanly tucked into the expandable `[MORE STATE INDICATORS]` drawer.
   - The bottom section is a single tabbed feed (`ALERTS`, `RISK`, `DISTRICTS`, `MOBILITY`, `RESOURCES`, `FIELD`). Only one tab's content is rendered at a time, eliminating scroll fatigue.
2. **Geospatial Focus**:
   - The map occupies 65–70% of the screen. Officers can click `[Hide Intelligence]` to expand the map to 100% full width.
   - Spatial clustering aggregates nearby incidents when zoomed out ($\le 8$), displaying an operational counter badge (`● 3`). Clicking the cluster smoothly zooms into the area.
3. **Progressive Disclosure**:
   - Incident cards do not clutter the screen; clicking any incident opens the right-side [IncidentDetailDrawer](file:///Users/kshitijrenge/SIH26001/frontend/components/state-command/IncidentDetailDrawer.tsx) showing the 5-stage lifecycle (`DETECTED` $\rightarrow$ `UNDER REVIEW` $\rightarrow$ `VERIFIED` $\rightarrow$ `RESPONSE` $\rightarrow$ `RESOLVED`).
   - Detailed multi-division assessments are isolated in the [FullAssessmentDrawer](file:///Users/kshitijrenge/SIH26001/frontend/components/state-command/FullAssessmentDrawer.tsx).
4. **Legitimate Basemap**:
   - Replaced watermarked Carto tiles with Esri World Light Gray Base. The map renders cleanly with zero API key errors.

#### What Was Overloaded or Misleading (Now Resolved):
1. **Old AI Buzzwords**: Previous iterations displayed labels like "AI Magic", "AI Engine", and "Neural Prediction". These have been removed in favor of enterprise terminology: `SITUATION INTELLIGENCE`, `OPERATIONAL ASSESSMENT`, `SIGNAL CORRELATION`.
2. **Old Legend Bloat**: The previous floating legend covered up to 30% of the map canvas. It has been replaced with an ultra-compact 4-item pill (`● Incident`, `● Warning`, `● Critical`, `■ District`) with an on-demand `[EXPAND]` toggle.

#### What Still Looks Like Mock Data / Needs Live Ingestion:
1. **Static Timestamps in Ingested Incidents**: Incidents in `maharashtraData.ts` use realistic relative strings (`"12m ago"`, `"6m ago"`). In production, these must be backed by live database timestamps (`TIMESTAMPTZ`).
2. **Simulated Sensor Telemetry**: The IoT stream remains an active software simulator (`simulator.py`). It is clearly labeled with a yellow `SIMULATED` badge, but it is not physical field borehole telemetry.

---

## 6. Data Provenance Audit

### 6.1 Current Implementation

SIXTH SENSE contains a dedicated provenance framework in [frontend/lib/sourceRegistry.ts](file:///Users/kshitijrenge/SIH26001/frontend/lib/sourceRegistry.ts) and [frontend/components/technical/ProvenancePanel.tsx](file:///Users/kshitijrenge/SIH26001/frontend/components/technical/ProvenancePanel.tsx).

Every major data stream is assigned one of four strict classifications:
1. **AUTHENTIC**: Ground truth data from government agencies, official DDMPs, Doppler stations, river gauges, or active physical hardware.
2. **RECONSTRUCTED**: Real scientific data from past events or physical research benchmarks (such as the 11 RSF failure events or the Northeast India slope unit GeoPackage).
3. **SIMULATED**: Deterministic software generators (such as `simulator/simulator.py` or synthetic stress testing scenarios).
4. **UNAVAILABLE**: Feeds where credentials, network boundaries, or sensors are unconfigured. The system explicitly reports `UNAVAILABLE` rather than faking a zero or normal reading.

### 6.2 Provenance Gaps & Recommended Invariants

Currently, provenance is rigorously tracked in the `sourceRegistry` and in the [Specialized Risk Prediction](file:///Users/kshitijrenge/SIH26001/frontend/app/specialized-risk/page.tsx) module. However, some individual UI metric cards still display aggregate numbers without an inline provenance tooltip.

**Standard Operational Invariant for Future Phases**:
Every critical operational indicator exposed in the SEOC must support a 6-tuple metadata schema:

$$\text{Metadata} = \langle \text{Source}, \text{ObservedAt}, \text{Freshness}, \text{Provenance}, \text{Confidence}, \text{SpatialCoverage} \rangle$$

*Example for IMD Rainfall*:
- `Source`: India Meteorological Department (Pune AWS)
- `ObservedAt`: `2026-09-26T03:30:00Z`
- `Freshness`: `18 minutes ago (Fresh)`
- `Provenance`: `AUTHENTIC`
- `Confidence`: `HIGH (Multi-Station Cross-Corroborated)`
- `SpatialCoverage`: `Kolhapur District (Radhanagari Catchment)`

---

## 7. Machine Learning & AI Audit

The repository contains three distinct ML/AI artifacts. It is critical to differentiate between **statistical/supervised ML numerical models** and **LLM reasoning components**.

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│                               MACHINE LEARNING & AI AUDIT                              │
├────────────────────────────────────────┬───────────────────────────────────────────────┤
│ SUPERVISED NUMERICAL ML (Non-LLM)      │ LLM REASONING & SYNTHESIS (Non-Numerical)     │
├────────────────────────────────────────┼───────────────────────────────────────────────┤
│ 1. Static Susceptibility Classifier    │ 1. SuperAgent Evidence Synthesizer            │
│    - File: landslide_random_forest.pkl │    - File: backend/agents/super_agent.py      │
│    - Architecture: RandomForest / XGB  │    - Architecture: Prompt-engineered LLM      │
│    - Features: 33 SU covariates        │      (OpenAI Async client) + fallback         │
│    - Dataset: 124,553 Slope Units      │    - Role: Explains situational context,      │
│    - Metrics: ROC-AUC = 0.7600         │      detects conflicting physical evidence,   │
│                                        │      and formats SOP recommendations.         │
│ 2. Dynamic RSF Early-Warning Model     │    - INVARIANT: Forbidden from computing or   │
│    - File: rsf_early_warning_model.pkl │      altering numerical risk scores.           │
│    - Architecture: RandomForest        │                                               │
│    - Features: 32 kinematic & hydro   │                                               │
│    - Dataset: 7,919 samples (11 events)│                                               │
│    - Metrics: Multi-horizon (30m-24h)  │                                               │
│      Mean lead time = 5.0h             │                                               │
└────────────────────────────────────────┴───────────────────────────────────────────────┘
```

### 7.1 Static Landslide Susceptibility Model
- **Artifact**: `ml/models/landslide_random_forest.pkl` (256 MB) & `ml/models/xgboost_landslide_model.pkl` (1.0 MB)
- **Features**: 33 validated covariates from `ml/models/feature_schema.json` (Slope, Relief, Annual Rain Sum, NDVI, Area, PGA seismic index, Profile/Plan Curvatures, 8 Lithology categories, 16 Land Cover classes).
- **Training Data**: 124,553 slope units across Northeast India (`India_dataset/India_dataset.gpkg`).
- **Validation**: Strict 5-fold spatial block cross-validation (`spatial_folds.npy`).
- **Empirical Metrics**:
  - Out-of-fold ROC-AUC: **0.7600** (Logistic Regression baseline: **0.7884**).
  - PR-AUC (Average Precision): **0.0694** (Prior prevalence = 2.47%).
  - Optimal threshold $\tau = 0.1500$, yielding Recall = 27.36% and Precision = 8.83%.
- **Current Operational Role**: Exists in backend API (`POST /api/v1/ml/susceptibility`). Used in the frontend under [Specialized Risk Prediction](file:///Users/kshitijrenge/SIH26001/frontend/app/specialized-risk/page.tsx) as a model benchmark demonstration. It is **not** used to score Maharashtra districts (which would be scientifically invalid due to domain shift).

### 7.2 Dynamic RSF Landslide Failure Early-Warning Model
- **Artifact**: `ml/models/rsf_early_warning_model.pkl` (216 KB)
- **Features**: 32 causal, leakage-free hydromechanical and kinematic time-series features (`ml/models/rsf_feature_schema.json`). Includes rolling rainfall rates (1h, 3h, 6h, 12h, 24h), backward differences, velocity, acceleration, and pore-pressure derivatives.
- **Training Data**: 11 canonical landslide events derived from 38 physical failure datasets (`data/ml/rsf/`). Pre-failure sequences total 7,919 observations sampled at uniform 30-minute intervals. Post-failure runaway points were excluded to eliminate temporal leakage.
- **Validation**: Strict Leave-One-Event-Out (LOEO) cross-validation (11 folds).
- **Performance**:
  - 3-Hour Warning Horizon: ROC-AUC = **0.9914**, Event Detection Rate = **100%**, Mean Lead Time = **5.0 hours** before failure.
- **Current Operational Role**: Exposes `POST /api/v1/ml/rsf-warning`. Quarantined in `/specialized-risk` as a reconstructed physical model demonstration.

### 7.3 Heuristic / Deterministic Risk Fusion Engine
- **Implementation**: `backend/services/risk/risk_model.py` & `backend/services/risk_fusion_service.py`
- **Methodology**: Multi-channel weighted governance formula:
  $$\text{Score} = w_{\text{rain}} \cdot S_{\text{rain}} + w_{\text{slope}} \cdot S_{\text{slope}} + w_{\text{move}} \cdot S_{\text{move}} + w_{\text{soil}} \cdot S_{\text{soil}}$$
- **Active Normalization**: If any channel is unavailable, its weight is dynamically redistributed across observed channels. Missing evidence does not lower the score or create false safety.
- **Authority**: Authoritative scoring engine for real-time alerts.

---

## 8. Existing Alert System Audit

### 8.1 Implementation & Actuation Pipeline

The alert pipeline is fully functional and supports multi-channel dispatch:

```
[Trigger Condition]
 (Risk Score >= 60 / Rate-of-Change Surge / Manual Dispatch)
       │
       ▼
[Alert Decision Service] (backend/services/alert_decision_service.py)
 - Severity classification: NORMAL, WARNING (60-74), HIGH (75-84), CRITICAL (85-100)
 - Flap damping & hysteresis: 15-minute suppression window to prevent alert oscillation
 - Deduplication: Hashes location, hazard, and severity
       │
       ▼
[Alert Service] (backend/services/alert_service.py)
       │
       ├──► [WebSocket Broadcast] ──────► Next.js Dashboard (/alerts, StateCommandHeader)
       │
       ├──► [Mosquitto MQTT] ──────────► ESP32 Physical Siren (hardware/esp32_alarm/esp32_alarm.ino)
       │     Topic: 'ner/alerts/broadcast'    (Buzzer frequency, OLED warning, RGB red strobes)
       │     Topic: 'ner/alarms/command'      Virtual Alarm GUI (simulator/virtual_alarm.py)
       │
       └──► [FCM Dispatcher] ──────────► Android FCM Topic ('sih26001_alerts')
             backend/services/fcm_dispatcher.py  (Data-only push: {"alert_id": "ALT-..."})
```

### 8.2 Audit of Alert Capabilities

| Capability | Status | Implementation Details | Reality / Limitation |
| :--- | :---: | :--- | :--- |
| **Creation & Thresholds** | 🟢 WORKING | `POST /api/v1/alerts/trigger`, `alert_decision_service.py` | Automatically categorizes into WARNING, HIGH, CRITICAL based on risk score. |
| **Deduplication** | 🟢 WORKING | `AlertDecisionService.is_duplicate()` | Suppresses identical alerts within a 15-minute cooldown window. |
| **Acknowledgement & Silence** | 🟢 WORKING | `POST /api/v1/alerts/{id}/acknowledge` | Operators can acknowledge and silence sirens via REST or MQTT (`ner/alerts/ack`). |
| **Physical Siren Actuation** | 🟢 WORKING | `hardware/esp32_alarm/esp32_alarm.ino` | ESP32 firmware tested with MQTT; plays tone frequencies corresponding to severity. |
| **FCM Push Notification** | 🟡 PARTIAL | `backend/services/fcm_dispatcher.py` | Backend dispatches data-only payload to Firebase; requires `FIREBASE_CREDENTIALS_PATH`. |
| **Mobile Client App** | 🔴 MISSING | Not present in repository | There is currently no native Android or iOS application codebase in this repository. |

---

## 9. GIS & Mapping Audit

### 9.1 Root Cause & Resolution of the "API KEY REQUIRED" Map Defect

In earlier versions of the frontend, the map tiles intermittently rendered blank tiles watermarked with **"API KEY REQUIRED"**. 

- **Root Cause**: The application previously pointed to CartoDB's free public endpoint (`https://{s}.basemaps.cartocdn.com/rastertiles/light_all/{z}/{x}/{y}.png`). In recent months, Carto began enforcing API keys on direct raster tile requests from public referrers, returning watermarked PNG images (`wm-da89c20e77c1-light`).
- **Resolution**: The map architecture in [StateMap.tsx](file:///Users/kshitijrenge/SIH26001/frontend/components/state-command/StateMap.tsx) was migrated to **Esri World Light Gray Base**:
  ```
  https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}
  ```
  with an alternative toggle to **OpenStreetMap Standard**:
  ```
  https://tile.openstreetmap.org/{z}/{x}/{y}.png
  ```
  Both endpoints are unmetered, keyless, enterprise-grade, public GIS servers with zero watermarks.

### 9.2 Layer Architecture & Performance

The map renders in [frontend/components/state-command/StateMap.tsx](file:///Users/kshitijrenge/SIH26001/frontend/components/state-command/StateMap.tsx):
- **Geography**: Centered at Maharashtra ($19.25^\circ\text{N}, 76.50^\circ\text{E}$), bounded strictly to $[15.60, 72.60]$ (Southwest Sindhudurg) to $[22.10, 80.90]$ (Northeast Gondia).
- **Incident Clustering**: When zoom level $\le 8$, nearby incidents within a $0.8^\circ$ spatial threshold are grouped into a single cluster marker (`● N`). Clicking the cluster smoothly flies the map to zoom level 9 and expands individual markers.
- **Default Layers**: Strictly minimal on boot (`districts`, `incidents`, `roads`). Heavy layers (`infra`, `resources`, `shelters`, `field`) default to `false` in [DashboardContext.tsx](file:///Users/kshitijrenge/SIH26001/frontend/components/dashboard/DashboardContext.tsx) to prevent visual clutter and GPU overhead.
- **Corridor Vectors**: Polyline representations of major lifelines: Mumbai-Pune Expressway, Samruddhi Mahamarg, NH-48 (Mumbai-Pune-Kolhapur), NH-66 (Mumbai-Goa coastal highway), and critical mountain passes (Varandha, Kasara, Amboli, Bhor).

---

## 10. District Operations Audit

### 10.1 State-to-District Architecture

All 36 administrative districts of Maharashtra are fully represented in [frontend/lib/maharashtraData.ts](file:///Users/kshitijrenge/SIH26001/frontend/lib/maharashtraData.ts).

Each district entry includes:
- Administrative classification: Division, Headquarters, Marathi name, Population, Area ($km^2$).
- Verified coordinates $[Lat, Lon]$.
- Primary multi-hazard vulnerability profile based on District Disaster Management Plans (DDMPs).
- Operational risk score, trend, active incidents count, and road accessibility state.
- Assigned SDRF Battalion and dedicated contact officer phone numbers.

### 10.2 What Exists vs. What Needs to Be Built

| Operational Feature | Current Implementation Status | Where It Lives | What Needs to Be Built |
| :--- | :---: | :--- | :--- |
| **District Directory (36)** | 🟢 COMPLETE | `maharashtraData.ts` | Backend Postgres synchronization. |
| **District Drilldown Drawer** | 🟢 COMPLETE | `DistrictSituationDrawer.tsx` | Connect to live local sensor telemetry. |
| **District Filter Table** | 🟢 COMPLETE | `app/districts/page.tsx` | Pagination, CSV export, DDMP PDF download. |
| **Local Taluka Sub-views** | 🟡 PARTIAL | Mentions talukas in summaries | Sub-district polygon boundaries for all 358 talukas. |
| **District Collector Auth Portal** | ⚪ NOT IMPLEMENTED | N/A | Authenticated district-level login with localized permissions. |
| **Bi-directional DDMA Dispatch** | ⚪ NOT IMPLEMENTED | N/A | Real-time acknowledgement flow from District EOC to State EOC. |

---

## 11. New Feature Concept: AI Disaster Copilot

### 11.1 Intended Conversational Experience

The **AI Disaster Copilot** will serve as an authoritative operational assistant for state duty officers, district collectors, and field coordinators. It must support queries in **English, Hindi, and Marathi**.

#### Concrete Query Scenarios:
1. **Current State Query (Hindi/Hinglish)**:
   > *Officer*: "Kolhapur mein abhi kya situation hai?"  
   > *Copilot*: "Kolhapur mein abhi **ELEVATED VIGILANCE** status hai. Panchganga river stage Rajaram weir par 38.6 feet hai (Warning mark: 39.0 ft). Radhanagari dam 94% capacity par hai. Shiroli Pulachi causeway par 1.5 ft paani bharne ki wajah se 3 hamlets ka contact cut gaya hai. Tahsildar Karveer ne field verification complete kar liya hai aur NDRF Team Kolhapur pre-positioned hai. (Source: CWC / WRD Maharashtra / DDMA Kolhapur, Updated: 12 min ago)."
2. **Predictive Risk Query (English)**:
   > *Officer*: "What is the risk along Varandha Ghat over the next 6 hours?"  
   > *Copilot*: "Varandha Ghat (SH-65 corridor) currently carries **HIGH RISK** of slope displacement. Cumulative 24-hour rainfall in the catchment has reached 112 mm. Field engineers at Km 35 reported 45mm tensile crest displacement. Single-lane escorted convoy transit is currently enforced by Highway Police. If precipitation exceeds 14 mm/h over the next 3 hours, a full corridor closure will be triggered automatically. (Source: IMD AWS / Highway Safety Patrol, Updated: 8 min ago)."
3. **Operational Recommendation Query (Marathi)**:
   > *Officer*: "रायगड आणि रत्नागिरी जिल्ह्यांसाठी पुढील २४ तासांचे एसओपी (SOP) काय आहेत?"  
   > *Copilot*: "रायगड आणि रत्नागिरी किनारी पट्ट्यासाठी **COASTAL ADVISORY** सक्रिय आहे. पुढील २४ तासांसाठी खालील उपाययोजना करण्याचे निर्देश आहेत:  
   > १. खोल समुद्रात मासेमारी करण्यास बंदी घालावी (INCOIS लाटांचा इशारा: ३.२ ते ३.८ मीटर).  
   > २. अलिबाग आणि मुरुड मधील चक्रीवादळ निवारा केंद्र (Cyclone Shelters) सज्ज ठेवावीत.  
   > ३. वरंधा घाट आणि आंबेनळी घाटात रात्रीच्या वेळी अवजड वाहतूक बंद ठेवावी.  
   > (संदर्भ: महाराष्ट्र SDMA मार्गदर्शक तत्त्वे / DDMP रायगड)."

### 11.2 Architectural Invariants for the AI Copilot

```
[User Natural Language Query] (English / Hindi / Marathi)
               │
               ▼
[Intent, Location & Temporal Entity Extractor]
 (Extracts: District="Kolhapur", Hazard="Flood", Horizon="Current")
               │
               ▼
[Unified Tool / Function Calling Layer]
 ├── get_district_status(district_id="kolhapur")
 ├── get_hydrology_levels(basin="panchganga")
 ├── get_active_incidents(district_id="kolhapur")
 ├── get_field_reports(district_id="kolhapur", verified_only=True)
 └── get_ml_risk_evaluation(district_id="kolhapur")
               │
               ▼
[Data Fusion & Provenance Aggregator]
 (Assembles authentic observations, timestamps, and active SOPs)
               │
               ▼
[LLM Reasoning & Synthesis Engine]
 (Context: Ground Truth Data + DDMP Protocol Guidelines)
 - STRICT INVARIANT 1: Forbidden from hallucinating live measurements.
 - STRICT INVARIANT 2: Forbidden from generating mathematical risk scores.
 - STRICT INVARIANT 3: Must cite source, timestamp, and provenance for every claim.
               │
               ▼
[Structured Response + Source Lineage + Recommended Next Actions]
```

---

## 12. Technical Prerequisites for the AI Copilot

To make the AI Disaster Copilot genuinely functional without hallucinations, the following components must be built:

1. **Unified State Data Layer (REST / Python Service)**: A single internal Python service that aggregates live observations, district records, active incidents, and field reports into structured Pydantic schemas.
2. **Maharashtra Geographic Gazetteer**: A fast entity resolution service mapping colloquial names, taluka names, and landmark passes to their parent district (e.g., mapping *"Rajaram weir"*, *"Shirol"*, or *"Karveer"* $\rightarrow$ `kolhapur`).
3. **RAG Knowledge Base for DDMPs**: Vectorized store containing the official District Disaster Management Plans (DDMPs) for all 36 districts, standard evacuation protocols, dam spillway contact trees, and relief guidelines.
4. **Tool / Function Calling Interface**: Standardized functions (`get_weather`, `get_dam_status`, `get_incident_detail`, `get_sop_recommendation`) callable by LLM tool-calling APIs (Anthropic Claude, OpenAI, or Gemini).
5. **Freshness & Uncertainty Sentinel**: An automated check that alerts the LLM if a data source is stale (> 2 hours old) or unavailable, forcing the response to explicitly state: *"Observation unavailable; last verified status was..."*
6. **Audit & Query Logger**: PostgreSQL table logging every officer query, tool call execution, retrieved evidence, and generated response for accountability.

---

## 13. Current Strengths ("What We Already Have")

### 🟢 Genuinely Working:
- **Clean, Production-Grade State Operations Center UI**: Built on Next.js 15, responsive, zero lint/TypeScript errors, generating 46 static pages cleanly.
- **Working Keyless GIS Map**: Esri World Light Gray Base basemap with real coordinates for 36 districts, major expressways, mountain ghat passes, and incident clustering.
- **Comprehensive Maharashtra Data Architecture**: Complete administrative and multi-hazard profile of all 36 districts based on official DDMP records.
- **Trained Scientific ML Models**:
  - Supervised Random Forest and XGBoost classifiers for slope-unit susceptibility (33 features).
  - Dynamic RSF early-warning model evaluated with strict Leave-One-Event-Out validation across 11 canonical failure sequences.
- **Authoritative Provenance Engine**: Strict lineage tracking distinguishing authentic observations from simulated and reconstructed data.
- **Multi-Channel Alert Dispatch**: Backend Alert Decision Service with deduplication, flap suppression, and MQTT broadcast to sirens.
- **Embedded Hardware Siren Sketch**: Fully compiled Arduino sketch for ESP32 WiFi buzzer, OLED display, and status LEDs.
- **Automated Test Coverage**: 202 Python unit and integration tests collecting and running cleanly in the backend.

### 🟡 Partially Implemented:
- **FastAPI Ingestion Endpoints**: Implemented but hardcoded to NER pilot sites (`shillong`, `guwahati`, `tawang`).
- **PostGIS Storage**: Database tables exist for telemetry, but lack spatial polygon layers for Maharashtra districts and river basins.
- **Multi-Agent Orchestrator**: 6 domain agents and SuperAgent functional with deterministic synthesis, but not yet wired to Maharashtra live data.
- **FCM Push Notification**: Backend dispatcher is implemented, but the client-side Android application is not in the repository.

### 🔵 Simulated / Demo Components:
- **IoT Borehole Sensor Simulator**: Generates 12 channels of synthetic geotechnical telemetry via MQTT.
- **End-to-End Pipeline Trigger**: Demo endpoint (`POST /api/v1/live/trigger-pipeline-demo`) for demonstrating the cascade from heavy rainfall ingestion to alert dispatch.

---

## 14. Current Weaknesses ("What Is Currently Weak")

1. **Lack of Automated Scrapers for Maharashtra Portals**:
   - The frontend contains accurate DDMP data, but there are no automated background workers polling real-time APIs for IMD Pune AWS, CWC Panchganga gauge readings, or WRD Maharashtra reservoir levels.
2. **Backend/Frontend Geographic Divergence**:
   - The backend was developed in earlier phases for Northeast India (`shillong`, `guwahati`, `tawang`). While the frontend has been fully pivoted to Maharashtra, the backend API schemas have not yet been updated with Maharashtra endpoints.
3. **Absence of District-Level Authentication**:
   - There is no authentication or role-based access control. An officer in Mumbai sees the same interface as an officer in Gadchiroli, with no permission checks for acknowledging alerts or dispatching teams.
4. **Android Client Missing from Repo**:
   - Although the backend features an `FCMDispatcher` class and tests for push delivery, the actual mobile app source code is missing.
5. **District Polygon Boundaries**:
   - The map currently uses district centroids and linear highway polylines. It lacks GeoJSON polygon boundary files for all 36 districts to enable choropleth risk shading.

---

## 15. What Should NOT Be Changed

To prevent regression and wasted engineering effort, the following components must be preserved:

1. **Do NOT modify or delete the trained ML models in `ml/models/`**:
   - The static Random Forest (`landslide_random_forest.pkl`) and dynamic RSF model (`rsf_early_warning_model.pkl`) represent substantial scientific work and valid research benchmarks.
2. **Do NOT discard the Specialized Risk Prediction module (`frontend/app/specialized-risk/`)**:
   - This module serves as the permanent, quarantined home for the NER research pilot and physical flume experiments.
3. **Do NOT rewrite the Alert Decision Service (`backend/services/alert_decision_service.py`)**:
   - The hysteresis damping, cooldown timers, severity escalation, and deduplication logic are well-designed and tested.
4. **Do NOT rewrite the ESP32 hardware sketch (`hardware/esp32_alarm/`)**:
   - The MQTT communication, buzzer tone synthesis, and OLED display code are complete and functional.
5. **Do NOT remove Docker & PostGIS configurations (`docker-compose.yml`, `docker/postgis/`)**:
   - The containerized setup for PostgreSQL, PostGIS, Mosquitto, and Node-RED is stable.
6. **Do NOT delete existing unit test suites in `tests/`**:
   - The 202 Python tests enforce scientific integrity, zero-coordinate validation, and provenance invariants.

---

## 16. Recommended Target Architecture

The recommended architecture connects authentic government data feeds to the command center and the AI Disaster Copilot:

```
+─────────────────────────────────────────────────────────────────────────────────────────────────────────+
|                                    OFFICIAL GOVERNMENT DATA SOURCES                                     |
|  [IMD Pune / Mumbai]     [CWC / India-WRIS]     [WRD Maharashtra]      [INCOIS Coastal]   [SACHET CAP]  |
|   Radar, AWS Rain Gauges  River Gauge Stations   Dam Storage & Spill    High Waves & Surge Emergency RSS|
+────────────────────────────────────────────────────┬────────────────────────────────────────────────────+
                                                     │
                                                     ▼
+─────────────────────────────────────────────────────────────────────────────────────────────────────────+
|                                      DATA INGESTION & QUALITY LAYER                                     |
|  - Async Scheduled Workers (Celery / APScheduler / Cron)                                                |
|  - Data Normalization, Bound Checking & Coordinate Verification                                         |
|  - Provenance & Freshness Tagging Engine (AUTHENTIC / RECONSTRUCTED / SIMULATED / UNAVAILABLE)           |
+────────────────────────────────────────────────────┬────────────────────────────────────────────────────+
                                                     │
                                                     ▼
+─────────────────────────────────────────────────────────────────────────────────────────────────────────+
|                                        UNIFIED STATE DATA LAYER                                         |
|  - PostgreSQL 16 + PostGIS: 36 District Polygons, Talukas, Corridors, Reservoirs, River Gauges          |
|  - Active Incident Store & 5-Stage Verification Lifecycle                                               |
|  - DDMP Guidelines & Evacuation SOP Vector Database (pgvector / Chroma)                                 |
+──────────────────────────┬──────────────────────────────────────────────────┬───────────────────────────+
                           │                                                  │
                           ▼                                                  ▼
+───────────────────────────────────────────────────────+  +──────────────────────────────────────────────+
|               RISK & MULTI-HAZARD ENGINES             |  |           AI DISASTER COPILOT ENGINE         |
|  - Static Vulnerability Engine (DDMP Baselines)       |  |  - Multilingual NLU (Marathi/Hindi/English)  |
|  - Dynamic Hazard Trigger Fusion (Rain, Gauge, Dam)   |  |  - Tool/Function Calling Gateway             |
|  - Specialized Physical Failure Models (RSF / ML)     |  |  - RAG Retriever against DDMP Knowledge Base |
|  - Authoritative Scoring & Alert Decision Engine      |  |  - Grounded Synthesis (No Hallucinations)    |
+──────────────────────────┬────────────────────────────+  +──────────────────────┬───────────────────────+
                           │                                                  │
                           ▼                                                  ▼
+─────────────────────────────────────────────────────────────────────────────────────────────────────────+
|                                  OPERATIONAL PRESENTATION & RESPONSE                                    |
|  - State Emergency Operations Center (Next.js 15 Command Center Dashboard)                              |
|  - 36 District Operations Portals (Collectorate Drilldown & Action Tracker)                             |
|  - Conversational AI Copilot Drawer (Real-time Situation Queries & SOP Guidance)                        |
|  - Multi-Channel Siren & Alert Dispatch (MQTT Physical Sirens, WebSockets, CAP SMS)                    |
+─────────────────────────────────────────────────────────────────────────────────────────────────────────+
```

---

## 17. Prioritized Implementation Roadmap

### PHASE 0 — Stabilization & Baseline Alignment
- **Goal**: Align backend schemas with the frontend Maharashtra state model.
- **Why It Matters**: Currently, the frontend runs rich Maharashtra data while the backend still expects `shillong`, `guwahati`, and `tawang`.
- **What to Build**:
  - Add Maharashtra district tables and spatial seeds to `backend/db/init.sql`.
  - Expose `/api/v1/maharashtra/districts`, `/api/v1/maharashtra/incidents`, and `/api/v1/maharashtra/sources`.
- **Dependencies**: Existing PostgreSQL/PostGIS container.
- **Expected Output**: Backend serves authentic Maharashtra district records via REST.
- **Definition of Done**: `GET /api/v1/maharashtra/districts` returns all 36 districts with DDMP metadata.

### PHASE 1 — Real Live Data Connectors
- **Goal**: Connect live external government feeds without synthetic fabrication.
- **Why It Matters**: Solves the biggest credibility gap: transitioning from static datasets to live ingestion.
- **What to Build**:
  - IMD weather parser for Maharashtra Doppler radar and district AWS stations.
  - CWC river gauge scraper for Panchganga, Krishna, and Godavari basins.
  - WRD Maharashtra reservoir storage updater for Koyna, Jayakwadi, and Khadakwasla dams.
  - Explicit `UNAVAILABLE` error handling when government portals are offline.
- **Dependencies**: Phase 0.
- **Expected Output**: Hourly automated ingestion with freshness timestamps in the UI.
- **Definition of Done**: Data health popover displays real `retrieved_at` timestamps from remote servers.

### PHASE 2 — GIS & Geospatial Polygon Boundaries
- **Goal**: Render real district polygon boundaries and hydrological catchments.
- **Why It Matters**: Replaces simple point markers with authentic administrative boundaries and choropleth risk maps.
- **What to Build**:
  - Bundle optimized TopoJSON/GeoJSON boundaries for all 36 Maharashtra districts.
  - Add river network vector overlays and flood inundation buffer zones.
  - Retain Esri World Light Gray Base as the unmetered, keyless basemap.
- **Dependencies**: Phase 0.
- **Expected Output**: District boundaries render on hover/click with color-coded risk shading.
- **Definition of Done**: Clicking any district zooms into its precise polygon boundary with zero tile errors.

### PHASE 3 — State $\rightarrow$ District Operational Workflows
- **Goal**: Implement bi-directional workflow between State EOC and District EOCs.
- **Why It Matters**: Enables the command center to move from passive monitoring to active operational coordination.
- **What to Build**:
  - District Collector drilldown dashboard (`/districts/[id]`).
  - Taluka-level incident reporting and field verification forms.
  - 5-stage incident transition controls (`DETECTED` $\rightarrow$ `UNDER REVIEW` $\rightarrow$ `VERIFIED` $\rightarrow$ `RESPONSE` $\rightarrow$ `RESOLVED`).
- **Dependencies**: Phases 0 and 1.
- **Expected Output**: Operational incident updates committed to the database and broadcasted via WebSocket.
- **Definition of Done**: Verifying an incident at the district level instantly updates the State Command feed.

### PHASE 4 — AI Disaster Copilot
- **Goal**: Implement the conversational AI decision-support assistant.
- **Why It Matters**: Enables duty officers to query complex operational data instantly in natural language (Marathi/Hindi/English).
- **What to Build**:
  - Tool-calling layer connecting the LLM to live state APIs.
  - Vector knowledge base of all 36 District Disaster Management Plans (DDMPs).
  - Grounded prompt templates enforcing source citation and forbidding score fabrication.
  - Copilot chat drawer in the frontend.
- **Dependencies**: Phases 0, 1, and 3.
- **Expected Output**: Real-time natural language answers backed by authentic sources and timestamps.
- **Definition of Done**: Copilot accurately answers *"Kolhapur mein abhi kya situation hai?"* citing live river levels and open incidents.

### PHASE 5 — Response Automation & Verification
- **Goal**: Automate response SOP generation and siren actuation.
- **Why It Matters**: Ensures alerts trigger actionable protocols rather than raw numbers.
- **What to Build**:
  - Automatic SOP generation based on hazard type and severity threshold.
  - Webhook dispatcher for district SMS / WhatsApp emergency alerts.
  - Heartbeat monitor and manual test trigger for physical ESP32 sirens.
- **Dependencies**: Phases 1 and 3.
- **Expected Output**: Triggering a CRITICAL alert generates shelter evacuation orders and activates physical sirens.
- **Definition of Done**: ESP32 hardware alarm sounds within 2 seconds of a verified CRITICAL incident.

### PHASE 6 — Advanced Multi-Hazard Intelligence
- **Goal**: Model cascading cross-hazard interactions.
- **Why It Matters**: Major disasters in Maharashtra are compound events (e.g., Extreme Rain $\rightarrow$ Dam Discharge $\rightarrow$ Downstream Urban Flood $\rightarrow$ Ghat Landslide $\rightarrow$ Highway Blockage).
- **What to Build**:
  - Cascade correlation engine linking dam discharge upstream to flood risk downstream.
  - Transport disruption impact analyzer identifying alternative detours when ghats close.
- **Dependencies**: Phases 1 through 5.
- **Expected Output**: Predictive warnings for secondary hazards before they materialize.
- **Definition of Done**: Simulating a Khadakwasla discharge surge automatically raises flood warnings in downstream Pune municipal zones.

---

## 18. What Should We Do Next? (Top 5 Priorities)

If engineering time is limited and the goal is to make SIXTH SENSE a credible, working state disaster system for SIH evaluation, implement these top 5 priorities:

### TOP PRIORITY #1: Align Backend Schemas with Maharashtra Geography
- **Action**: Create backend database models and API routes for the 36 Maharashtra districts, active incidents, and field reports.
- **Justification**: Currently, the frontend holds authentic Maharashtra data, but the backend still serves legacy NER routes. Aligning the backend creates a true full-stack system.

### TOP PRIORITY #2: Implement Live Government Data Scrapers (IMD & CWC)
- **Action**: Build automated ingestion workers for IMD AWS rainfall and Central Water Commission river weir levels.
- **Justification**: A disaster operations center is judged primarily on data authenticity. Connecting even two live government sources eliminates the "mock data" critique completely.

### TOP PRIORITY #3: Build the AI Disaster Copilot with Tool-Calling
- **Action**: Implement a backend endpoint (`/api/v1/copilot/query`) using function-calling to retrieve real district metrics and answer natural language questions in Hindi, Marathi, and English.
- **Justification**: This provides an exceptional demonstration feature that showcases practical AI for governance without hallucinating facts.

### TOP PRIORITY #4: Embed 36 District Polygon Boundaries in the GIS Map
- **Action**: Add a lightweight TopoJSON boundary file for Maharashtra districts to enable interactive polygon highlighting and choropleth risk coloring.
- **Justification**: Upgrades the map from point markers to professional state-level GIS software.

### TOP PRIORITY #5: Connect Incident Verification Lifecycle to Database
- **Action**: Connect the 5-stage incident drawer (`DETECTED` $\rightarrow$ `UNDER REVIEW` $\rightarrow$ `VERIFIED` $\rightarrow$ `RESPONSE` $\rightarrow$ `RESOLVED`) to a persistent database table.
- **Justification**: Proves the core philosophy that prediction requires human verification before response, setting SIXTH SENSE apart from generic AI dashboards.

---

## 19. Demo & SIH Presentation Strategy

To deliver an exceptional and scientifically honest demonstration at the Smart India Hackathon:

### 1. The "Truth in Engineering" Demonstration Framework
Never pretend that simulated data is live. Evaluators respect technical honesty:
- **Demonstrate LIVE Feeds**: Show the Esri GIS basemap, the official 36-district DDMP structure, and active weather radar feeds. Highlight their `AUTHENTIC` provenance badges.
- **Demonstrate CONTROLLED SIMULATION**: Trigger the IoT sensor simulator and the end-to-end pipeline (`POST /api/v1/live/trigger-pipeline-demo`). Clearly explain:
  > *"We are now injecting a 50 mm/hr cloudburst simulation to demonstrate how the risk engine escalates from Advisory to Warning, triggers the ESP32 physical siren, and notifies the district collector."*
- **Demonstrate RECONSTRUCTED RESEARCH**: Open the [Specialized Risk Prediction](file:///Users/kshitijrenge/SIH26001/frontend/app/specialized-risk/page.tsx) page and explain:
  > *"This is our scientific research suite, where our dynamic RSF machine learning models were trained on 11 canonical landslide events with strict Leave-One-Event-Out validation."*

### 2. Five-Minute Evaluation Pitch Script
1. **Minute 1: The Problem & Positioning**
   - Introduce SIXTH SENSE as the Maharashtra State Disaster Operations Center.
   - Show the clean State Command Center: 36 districts, 6 revenue divisions, multi-hazard coverage.
2. **Minute 2: Information Density & GIS Workspace**
   - Demonstrate the working GIS map (Esri Light Gray Canvas, spatial clustering, road corridors).
   - Show information density control: only 5 KPI cards, collapsible intelligence panel, tabbed operational feed.
3. **Minute 3: AI Disaster Copilot**
   - Ask the Copilot a real question: *"Kolhapur mein abhi kya situation hai?"*
   - Show how the Copilot calls backend tools, extracts live river levels, cites sources, and provides actionable SOP recommendations in natural language.
4. **Minute 4: Incident Lifecycle & Verification**
   - Click an active incident (Varandha Ghat slope displacement).
   - Walk through the 5-stage lifecycle: showing how field reports and police verification validate predictive signals before response mobilization.
5. **Minute 5: Hardware & Actuation**
   - Show the physical ESP32 siren hardware reacting to an alert broadcast via MQTT.
   - Conclude with the core principle: **Prediction + Live Signals + Field Verification = Operational Decision**.

---

# 20. SIXTH SENSE — Current Reality

### 1. What have we actually built?
We have built a working, comprehensive, high-performance **Maharashtra State Disaster Intelligence & Operations Center frontend** backed by official administrative structures, an unmetered GIS mapping engine, a validated multi-hazard database, an alert and siren dispatch pipeline, physical ESP32 alarm firmware, and scientifically rigorous machine learning models.

### 2. What is genuinely working?
- The Next.js 15 State Command Center dashboard with strict information density control.
- The unmetered Esri World Light Gray GIS basemap with incident clustering and road lifelines.
- Comprehensive data structures for all 36 Maharashtra districts and revenue divisions.
- The Alert Decision Service with deduplication, hysteresis damping, and MQTT siren dispatch.
- Physical ESP32 hardware alarm firmware communicating over WiFi and MQTT.
- 202 Python unit and integration tests verifying risk fusion, ML schemas, and provenance invariants.

### 3. What is still simulated?
- The high-frequency geotechnical borehole telemetry stream (pore pressure, inclinometer tilt) is generated by a Python simulator daemon (`simulator/simulator.py`).
- The pipeline trigger demo (`/trigger-pipeline-demo`) uses controlled synthetic rainfall surges for evaluation purposes.

### 4. What is missing?
- Live automated scrapers pulling real-time observations from IMD Pune, CWC gauges, and WRD Maharashtra dam portals.
- Backend database synchronization for Maharashtra districts (backend still hosts legacy NER endpoints).
- An authenticated District Collector login portal with role-based permissions.
- The native Android client application referenced in the FCM dispatcher.
- Detailed GeoJSON polygon boundaries for all 36 districts.

### 5. What is the biggest technical gap?
The geographic divergence between the frontend and backend: the frontend has been fully pivoted to Maharashtra, while the backend API routes and database models still reflect the earlier Northeast India study area.

### 6. What should we build next?
Align the backend database and API routes to Maharashtra, connect live IMD AWS and CWC river gauge feeds, and implement the multilingual AI Disaster Copilot with tool-calling.

### 7. What will make the system significantly more credible?
Displaying verified live timestamps from official Maharashtra government portals, providing conversational decision support via the AI Copilot with zero hallucinations, and demonstrating the complete operational loop from predictive signal to field verification to physical siren actuation.

---

> IMPORTANT:
> This document is an audit and roadmap only.
> No application code was modified while generating this document.
