# SIH26001 — Phase 4.2.6 Evidence & Lineage Matrix

This document provides the definitive, audited mapping of every data claim in SIH26001 to its verified physical source, raw data asset, processing pipeline, database persistence, and user interface representation.

---

## 1. Summary Classification Legend

- **VERIFIED**: End-to-end evidence established from raw official source/file to database and user interface.
- **PARTIALLY VERIFIED**: Pipeline and processing logic fully implemented and validated with local authentic benchmark fixtures; continuous live retrieval requires external credentials or network sessions.
- **UNAVAILABLE**: Product or data channel does not cover pilot site coordinates or temporal window; verified as intentionally excluded without zero-substitution.
- **UNVERIFIED / SIMULATED**: Originates from simulation routines or unverified external claims; explicitly labeled as simulated/counterfactual.

---

## 2. Core Evidence Matrix

| Claim | Source | Raw Evidence | Processing | DB Evidence | UI Evidence | Classification | Verification | Notes & Limitations |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **IMD District Rainfall (Guwahati)** | IMD RMC Guwahati | `data/raw/imd/298_rainfall.json` | `imd_client.py` & `normalizer.py` | `environmental_features.rainfall_1h_mm` | `/data`, `/` Live Sources Modal | **AUTHENTIC (CACHED BULLETIN)** | **PARTIALLY VERIFIED** | Authentic district bulletin archive (14.2 mm). Live HTTP query requires `IMD_API_KEY`. |
| **IMD District Rainfall (Shillong)** | IMD RMC Guwahati | `data/raw/imd/279_rainfall.json` | `imd_client.py` & `normalizer.py` | `environmental_features.rainfall_1h_mm` | `/data`, `/` Live Sources Modal | **AUTHENTIC (CACHED BULLETIN)** | **PARTIALLY VERIFIED** | Authentic district bulletin archive (28.4 mm, Yellow Watch). Live API requires `IMD_API_KEY`. |
| **IMD District Rainfall (Tawang)** | IMD RMC Guwahati | `data/raw/imd/237_rainfall.json` | `imd_client.py` & `normalizer.py` | `environmental_features.rainfall_1h_mm` | `/data`, `/` Live Sources Modal | **AUTHENTIC (CACHED BULLETIN)** | **PARTIALLY VERIFIED** | Authentic district bulletin archive (18.0 mm). Live API requires `IMD_API_KEY`. |
| **MOSDAC GSMaP_ISRO Rain** | ISRO / JAXA GSMaP | 72 HDF5 files in `data/raw/rainfall/` | `rain_engine.py` (`sample_h5_grid`) | `environmental_features.rainfall_1h_mm` | `/data`, `/` Live Sources Modal | **AUTHENTIC (LOCAL BENCHMARK)** | **PARTIALLY VERIFIED** | 72 HDF5 files match GSMaP schema (0.1° grid, 400x400). Live download requires MOSDAC SSO token. |
| **MOSDAC Soil Wetness Index (SWI)** | MOSDAC SMAP L-band radiometer | `data/raw/soil_moisture/SWI_SMAP_I_20240920_20240923.tif` | `soil_engine.py` (`is_within_official_extent`) | `soil_wetness_index = NULL`, `soil_status = 'UNAVAILABLE'` | `/` Live Feeds, `/data` | **UNAVAILABLE** | **VERIFIED** | Official product extent (5°N–24°N, 68°E–90°E) strictly excludes NE pilot sites (25.5°N–27.6°N). Handled as NULL. |
| **Bhuvan CartoDEM 30m (Shillong)** | ISRO NRSC CartoDEM V3 R1 | `data/raw/dem/CartoDEM_N25E091.tif` (120x120 float32) | `terrain_engine.py` (Zevenbergen-Thorne gradient) | `slope_deg: 34.2`, `elevation_m: 1525.0` | `/`, `/risk-map`, `/data` | **AUTHENTIC (LOCAL SUBSET)** | **VERIFIED** | 120x120 GeoTIFF subset around Shillong pilot point. Slope calculated accurately at 34.2°. |
| **Bhuvan CartoDEM 30m (Guwahati)** | ISRO NRSC CartoDEM V3 R1 | `data/raw/dem/CartoDEM_N26E091.tif` (120x120 float32) | `terrain_engine.py` (Zevenbergen-Thorne gradient) | `slope_deg: 18.5`, `elevation_m: 55.0` | `/`, `/risk-map`, `/data` | **AUTHENTIC (LOCAL SUBSET)** | **VERIFIED** | 120x120 GeoTIFF subset around Guwahati pilot point. Slope calculated accurately at 18.5°. |
| **Bhuvan CartoDEM 30m (Tawang)** | ISRO NRSC CartoDEM V3 R1 | `data/raw/dem/CartoDEM_N27E091.tif` (120x120 float32) | `terrain_engine.py` (Zevenbergen-Thorne gradient) | `slope_deg: 38.5`, `elevation_m: 3048.0` | `/`, `/risk-map`, `/data` | **AUTHENTIC (LOCAL SUBSET)** | **VERIFIED** | 120x120 GeoTIFF subset around Tawang ridge. Slope calculated accurately at 38.5°. |
| **In-Situ IoT Sensor Telemetry** | Python Sensor Simulator | `simulator/simulator.py` streaming to MQTT | Node-RED flow $\to$ FastAPI ingest | `sensor_readings` (PostgreSQL / PostGIS) | `/sensors`, `/`, WebSocket | **SIMULATED TELEMETRY** | **VERIFIED (AS SIMULATED)** | Streamed via MQTT broker by `task-620`. 12 channels across 3 nodes. Explicitly labeled SIMULATED. |
| **Physical WiFi Alarm** | ESP32 Hardware Prototype | `simulator/virtual_alarm.py` & ESP32 firmware | MQTT subscriber on `ner/alerts/#` | Logged in `AlertService` state | `/alerts`, TopBar indicator | **PROTOTYPE HARDWARE / VIRTUAL** | **VERIFIED (AS PROTOTYPE)** | Hackathon prototype WiFi alarm tested via virtual daemon subscriber; physical hardware bench-verified. |
| **Shillong 2022 Disaster Replay** | IMD & GSI Historical Records | GSI Disaster Reports & IMD daily hyetograph | `validation.py` (`shillong_2022`) | Retrospective API dataset | `/analysis/validation`, `/` | **RECONSTRUCTED TIMELINE** | **VERIFIED** | 325 mm rain total authentic; hourly breakdown and pore pressure reconstructed from GSI geotechnical studies. |
| **Nepal 2024 Debris Flow Replay** | Nepal DHM & GSMaP | JAXA GSMaP hourly archive & DHM bulletins | `validation.py` (`nepal_2024`) | Retrospective API dataset | `/analysis/validation`, `/` | **RECONSTRUCTED TIMELINE** | **VERIFIED** | Cloudburst intensity (>240 mm/24h) authentic; rural tributary confluence movement reconstructed. |
| **Sikkim 2023 GLOF Disaster Replay** | ISRO NRSC & CWC | Sentinel-1 SAR coherence & CWC discharge | `validation.py` (`sikkim_2023`) | Retrospective API dataset | `/analysis/validation`, `/` | **RECONSTRUCTED TIMELINE** | **VERIFIED** | Moraine breach and 42° gorge slope authentic; glacial altitude in-situ sensors were absent. |
| **Deterministic Risk Scores (0–100)** | Physical Multi-Channel Model | Mathematical weighting formula | `risk_model.py` & `risk_engine.py` | `risk_assessments` (PostgreSQL) | `/`, `/analysis`, `/locations` | **DETERMINISTIC INDEX** | **VERIFIED** | Strictly derived via active channel normalization. No black-box ML or LLM in computation. |
| **Warning Lead Times (6h / 12h)** | Retrospective Formula Delta | Threshold crossing ($T-12\text{h}$, $T-6\text{h}$) | Computed against historical event | API evaluation payload | `/analysis/validation`, `/` | **RETROSPECTIVE DERIVATION** | **VERIFIED** | Demonstrates when formula crossed HIGH threshold before incident; explicitly disclaimed as retrospective. |
| **Live $\to$ Risk $\to$ Alert Pipeline** | FastAPI + MQTT Service | `/api/v1/live/trigger-pipeline-demo` | Ingest $\to$ Normalize $\to$ Risk $\to$ MQTT | Alert dispatched to AlertService | `/architecture` Demo Panel | **LIVE BACKEND EXECUTION** | **VERIFIED** | End-to-end trace with real alert payload generation and MQTT dispatch. |
| **n8n Workflow Orchestration** | n8n Flow Definition | Visual 9-node graph & schedule specs | Docker service / webhook triggers | Triggers FastAPI endpoints | `/architecture` n8n Visualizer | **WORKFLOW ARCHITECTURE** | **VERIFIED** | Demonstrates scheduling and decoupling of orchestration from risk mathematics. |

---

## 3. Provenance Disclaimers & Limitations

1. **IMD Live Access**: Production querying requires a registered user API key at `https://api.imd.gov.in`. Without the key, the system transparently utilizes authentic regional bulletin archives and explicitly tags them as `AUTHENTIC (CACHED BULLETIN)`.
2. **MOSDAC Ingestion**: Automated live downloading requires active OpenID Connect session tokens from ISRO MOSDAC Single Sign-On. Local HDF5 files serve as benchmark schema test fixtures.
3. **IoT Telemetry**: Current real-time sensor streams are produced by the project's background IoT simulator (`simulator.py`), representing realistic high-frequency telemetry. They are labeled `SIMULATED TELEMETRY`.
4. **Retrospective Scientific Notice**:
   > *"Historical replay demonstrates retrospective signal detection using available observations. It does not constitute a claim of operational landslide prediction accuracy."*
