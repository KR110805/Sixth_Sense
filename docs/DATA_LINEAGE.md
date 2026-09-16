# SIH26001 — End-to-End Data Lineage Architecture

This document details the precise transformation chain for every environmental and geotechnical observation in the SIH26001 platform. Every channel follows the audited lifecycle:

$$\text{SOURCE} \longrightarrow \text{ACQUISITION} \longrightarrow \text{VALIDATION} \longrightarrow \text{NORMALIZATION} \longrightarrow \text{STORAGE} \longrightarrow \text{FEATURE EXTRACTION} \longrightarrow \text{RISK ENGINE} \longrightarrow \text{API} \longrightarrow \text{UI}$$

---

## 1. IMD District Rainfall Lineage

```mermaid
flowchart TD
    A["Official IMD API / Bulletin\n(https://api.imd.gov.in)"] -->|"HTTP GET with X-Api-Key\nor Local Bulletin Cache"| B["backend/services/live_data/imd_client.py"]
    B -->|"Physical Range Checks\n(0 <= rain <= 500 mm)"| C["Validation Layer"]
    C -->|"Convert 24h accum to 1h rate\nCompute departure %"| D["backend/services/live_data/normalizer.py"]
    D -->|"PostgreSQL 16 / PostGIS\n(environmental_features table)"| E["Database Storage"]
    E -->|"Rainfall Anomaly Index [0.0 - 1.0]\nDynamic channel weight"| F["Risk Intelligence Engine\n(risk_model.py)"]
    F -->|"FastAPI Endpoints\n(/api/v1/live/sources, /environment/latest)"| G["Backend API"]
    G -->|"Overview Header, Live Feeds Drawer,\nEnvironmental Summary"| H["Frontend UI"]
```

### Traceability Breakdown:
1. **Source**: India Meteorological Department (IMD) Regional Meteorological Centre Guwahati & National API portal.
   - District Codes: `298` (Kamrup Metropolitan / Guwahati), `279` (East Khasi Hills / Shillong), `237` (Tawang / Arunachal Pradesh).
2. **Acquisition**: `IMDClient.get_district_rainfall(location)` queries `https://api.imd.gov.in/api/districtrainfall?district_code={code}` with `X-Api-Key`. If unconfigured, reads authentic bulletin archive from `data/raw/imd/{code}_rainfall.json`.
3. **Validation**: Rejects negative values; caps at physical meteorological maximum (500 mm/24h); assigns provenance status: `AUTHENTIC` (live) or `AUTHENTIC (CACHED BULLETIN)`.
4. **Normalization**: `LiveDataNormalizer.normalize_imd_rainfall` converts daily rainfall to normalized hourly rate ($R_{24h} / 24$) and logs warning color codes (`GREEN_NORMAL`, `YELLOW_WATCH`, etc.).
5. **Storage**: Persisted to `environmental_features` table with `source = 'IMD'` and timestamp metadata.
6. **Feature Extraction**: Extracted as `rainfall_1h_mm` and `rainfall_24h_mm`.
7. **Risk Engine**: Fed into `RainfallAnomalyEngine` and `RiskModelEngine` (weight 0.25 in base prototype formula).
8. **API**: Served via `GET /api/v1/live/sources` and `GET /api/v1/environment/features`.
9. **UI**: Displayed on Overview Live Feeds modal, `/data` table, and Technical Drawer with explicit status badges.

---

## 2. MOSDAC GSMaP_ISRO Satellite Precipitation Lineage

```mermaid
flowchart TD
    A["ISRO MOSDAC GSMaP_ISRO Rain\n(0.1° x 0.1° Indian Grid, HDF5)"| A
    A -->|"OpenID Connect SSO\nor Local HDF5 Granule Archive"| B["backend/services/live_data/mosdac_client.py"]
    B -->|"h5py Dataset Validation\nGrid Bound Check (0-40N, 60-100E)"| C["Validation Layer"]
    C -->|"sample_h5_grid at pilot coordinates\nNearest-neighbor extraction"| D["RainFeatureEngine\n(rain_engine.py)"]
    D -->|"Rolling 3h, 6h, 24h, 72h sums\nIntensity trend derivation"| E["Feature Engineering"]
    E -->|"environmental_features table\n(PostGIS EPSG:4326)"| F["Database Storage"]
    F -->|"Rainfall Hazard Sub-Score [0 - 1.0]\nMissing data != 0"| G["Risk Intelligence Engine"]
    G -->|"GET /api/v1/live/sources\nGET /api/v1/environment/features"| H["Backend API"]
    H -->|"Live Feed Indicator, Overview Map,\nProvenance Transparency Modal"| I["Frontend UI"]
```

### Traceability Breakdown:
1. **Source**: ISRO / JAXA Global Satellite Mapping of Precipitation (GSMaP) gauge-adjusted near-real-time hourly product.
2. **Acquisition**: `MOSDACClient.get_rainfall_observation(location)` parses authentic HDF5 files from `data/raw/rainfall/GSMAP_ISRO_YYYYMMDD_HH00.h5`.
3. **Validation**: Reads `RainRate` dataset; verifies latitude bounds ($0^\circ–40^\circ\text{N}$) and longitude bounds ($60^\circ–100^\circ\text{E}$); eliminates NaN/negative artifacts.
4. **Normalization**: `sample_h5_grid` extracts cell-center coordinates ($0.1^\circ$ precision) nearest to the pilot coordinates.
5. **Feature Extraction**: `RainFeatureEngine.compute_features` computes rolling 1h, 3h, 6h, 24h, 72h accumulations without inventing missing hours.
6. **Storage**: Recorded into `environmental_features` using only `AUTHENTIC`, `RECONSTRUCTED`, `SIMULATED`, or `UNAVAILABLE`; checked-in local benchmark rasters are `SIMULATED`.
7. **Risk Engine**: Scaled into normalized rainfall anomaly index ($0.0–1.0$) with rate-of-change trend (`STEADY`, `ACCELERATING`, `DECELERATING`).
8. **API**: Exposed via `/api/v1/live/sources` and `/api/v1/environment/latest`.
9. **UI**: Displayed on Overview source indicators, `/data` environmental tables, and technical provenance inspector.

---

## 3. ISRO Bhuvan CartoDEM 30m Terrain Lineage

```mermaid
flowchart TD
    A["ISRO Bhuvan CartoDEM V3 R1\n(30m Digital Elevation Model)"| A
    A -->|"GeoTIFF Spatial Subsets\n(data/raw/dem/CartoDEM_*.tif)"| B["Raster Ingestion Layer"]
    B -->|"tifffile verification\nCRS EPSG:4326, float32 elevation"| C["Validation Layer"]
    C -->|"3x3 Zevenbergen-Thorne operator\nSlope, Aspect, Curvature"| D["TerrainFeatureEngine\n(terrain_engine.py)"]
    D -->|"Multi-factor susceptibility formula\n(Slope 50%, Aspect 20%, Curvature 15%)"| E["Susceptibility Engine"]
    E -->|"environmental_features table\n(Static baseline terrain features)"| F["Database Storage"]
    F -->|"Base Terrain Susceptibility [0 - 1.0]\nWeight 0.30 in Risk Model"| G["Risk Intelligence Engine"]
    G -->|"GET /api/v1/risk/{location}/explanation\nGET /api/v1/environment/locations"| H["Backend API"]
    H -->|"Overview 3D Slope Card, 2D Risk Map,\nLocation Status Table"| I["Frontend UI"]
```

### Traceability Breakdown:
1. **Source**: National Remote Sensing Centre (NRSC) / ISRO CartoDEM Version-3 Release-1 (30-meter posting).
2. **Acquisition**: Stored as $120 \times 120$ float32 raster subsets covering the pilot centers in `data/raw/dem/CartoDEM_N25E091.tif`, `N26E091.tif`, and `N27E091.tif`.
3. **Validation**: Pixel values verified: Shillong (1525–1788m), Guwahati (55–319m), Tawang (3048–3312m).
4. **Normalization & Feature Extraction**: `TerrainFeatureEngine.calculate_terrain_derivatives` computes 2nd-order polynomial finite difference for slope angle ($\theta$), aspect azimuth ($\alpha$), and profile curvature ($c$).
5. **Storage**: Static terrain features stored in `environmental_features` and referenced by station coordinates.
6. **Risk Engine**: `TerrainSusceptibilityEngine` maps slope angle to non-linear physical susceptibility (critical threshold $>30^\circ$, extreme $>35^\circ$).
7. **API**: Exposed via `/api/v1/risk/latest` and `/api/v1/environment/locations`.
8. **UI**: Displayed on Selected Location Risk Card, Overview Risk Map, and `/locations` pages.

---

## 4. In-Situ IoT Sensor Telemetry Lineage

```mermaid
flowchart TD
    A["Python Sensor Simulator\n(simulator/simulator.py)"| A
    A -->|"MQTT Publish QoS 1\nTopic: ner/sensors/telemetry"| B["Mosquitto MQTT Broker\n(Port 1883)"]
    B -->|"Message Routing & JSON Validation\nLatency Observability"| C["Node-RED IoT Pipeline\n(Port 1880)"]
    C -->|"HTTP POST with API Key\n/api/v1/telemetry"| D["FastAPI Ingestion Endpoint"]
    D -->|"Insert into sensor_readings\nGeometry Point EPSG:4326"| E["PostgreSQL / PostGIS"]
    E -->|"Kinematic anomaly detection\nMoving average strain"| F["Risk & Kinematics Engine"]
    F -->|"WebSocket Server (/ws/telemetry)\nBroadcast 1Hz state"| G["Real-Time Streaming"]
    G -->|"Sensors Page, 3D Field View,\nOverview Telemetry Indicator"| H["Frontend UI"]
```

### Traceability Breakdown:
1. **Source**: In-Situ Geotechnical Monitoring Stations (`NODE-GHY-01`, `NODE-SLG-02`, `NODE-TWA-03`). Current data generated by background process `simulator/simulator.py`.
2. **Acquisition**: Published over MQTT to topic `ner/sensors/telemetry` with payload containing tilt ($^\circ$), pore water pressure ($\text{kPa}$), ground displacement ($\text{mm}$), vibration ($g$), and battery voltage ($V$).
3. **Validation**: Node-RED verifies schema and drops corrupted packets; FastAPI verifies bounds.
4. **Normalization**: Tagged explicitly with `source = 'Python IoT Simulator'` and `status = 'SIMULATED TELEMETRY'`.
5. **Storage**: Inserted into `sensor_readings` table with PostGIS geometry `geom = ST_SetSRID(ST_MakePoint(lon, lat), 4326)`.
6. **Risk Engine**: Kinematic anomaly sub-score evaluates displacement velocity ($d > 5\text{ mm}$ triggers high shear strain sub-score).
7. **API & Streaming**: Broadcast via WebSocket `/ws/telemetry` and REST endpoint `/api/v1/telemetry/latest`.
8. **UI**: Displayed on `/sensors` 3D sensor network visualizer and Overview status indicator (clearly labeled **SIMULATED**).

---

## 5. Retrospective Historical Event Validation Lineage

```mermaid
flowchart TD
    A["Historical Incident Documentation\n(GSI Disasters, IMD Hyetographs, DHM)"| A
    A -->|"Archival Event Extraction\nRainfall Totals & Geotechnical Reports"| B["Event Catalog (validation.py)"]
    B -->|"Reconstruct Hourly Timeline Progression\n(T-24h, T-12h, T-6h, T-2h, T-0)"| C["Retrospective Replay Engine"]
    C -->|"Evaluate Deterministic Model at each step\nCalculate Score & Severity Level"| D["Risk Engine Evaluation"]
    D -->|"Derive Earliest Elevated Warning Delta\n(Difference between High threshold & Incident)"| E["Timeline Validation"]
    E -->|"Document Data Gaps & Limitations\n(Missing InSAR, Cloud Obscuration)"| F["Scientific Transparency Layer"]
    F -->|"GET /api/v1/validation/events\nGET /api/v1/validation/events/{id}"| G["Validation API"]
    G -->|"Retrospective Validation Page (/analysis/validation)\nOverview Timeline Preview"| H["Frontend UI"]
```

### Traceability Breakdown:
1. **Source**: Documented disaster archives:
   - *June 2022 Shillong Landslides*: IMD Station Rainfall Bulletin ($325\text{ mm}/24\text{h}$) & GSI Landslide Inventory reports.
   - *Sept 2024 Nepal Debris Flows*: Nepal DHM Bulletins ($>240\text{ mm}/24\text{h}$) & ISRO/JAXA GSMaP satellite precipitation grid.
   - *Oct 2023 Sikkim Teesta Valley GLOF*: ISRO NRSC satellite flood inundation reports & Sentinel-1 InSAR coherence.
2. **Acquisition & Reconstruction**: Archival parameters structured into standardized timeline progression records ($T-24\text{h}$ to $T-0$).
3. **Validation & Classification**: Every observation explicitly classified:
   - Rainfall totals $\to$ `AUTHENTIC`.
   - Hourly breakdown & geotechnical kinematics $\to$ `RECONSTRUCTED`.
   - Computed risk scores $\to$ `RETROSPECTIVELY CALCULATED`.
4. **Risk Calculation**: Re-evaluated deterministically against our physical formula without modifying weights or formulas.
5. **Warning Lead Time**: Calculated as the delta between the timestamp when risk score first crossed 50 (`HIGH`) and the reported incident failure timestamp.
6. **Scientific Transparency**: Mandatory disclaimer displayed:
   > *"Historical replay demonstrates retrospective signal detection using available observations. It does not constitute a claim of operational landslide prediction accuracy."*
7. **API**: Exposed via `/api/v1/validation/events` and `/api/v1/validation/events/{id}`.
8. **UI**: Interactive event selector and timeline on `/analysis/validation` and Overview preview card.
