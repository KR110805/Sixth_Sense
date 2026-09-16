# SIXTH SENSE — Final Demonstration & Evaluation Checklist

Use this checklist before and during the final evaluation of the **SIXTH SENSE** Landslide Early-Warning System.

---

## 1. Pre-Flight Infrastructure Checklist

- [x] **PostgreSQL + PostGIS Container**: Running healthy on port `5432` (`sih26001_db`).
- [x] **Mosquitto MQTT Broker**: Running healthy on port `1883` (`sih26001_mosquitto`).
- [x] **Node-RED Telemetry Ingestion Engine**: Running healthy on port `1880` (`sih26001_nodered`).
- [x] **FastAPI Backend**: Python virtual environment active, dependencies loaded, running on port `8000`.
- [x] **Next.js Web Command Center**: Production build verified (`18/18` static routes compiled cleanly), dev server running on port `3000`.
- [x] **Android Mobile App**: Gradle unit test verified (`25 actionable tasks up-to-date`, `BUILD SUCCESSFUL`).
- [x] **Virtual Alarm Fallback**: Script `simulator/virtual_alarm.py` ready to listen on `ner/alerts/#` and `ner/alerts/ack`.

---

## 2. ML Artifact & Provenance Verification

- [x] **RSF Early-Warning Model**:
  - Authoritative model artifact: `ml/models/rsf_early_warning_model.pkl` (Random Forest, 216 KB).
  - Feature schema: `ml/models/rsf_feature_schema.json` (32 hydromechanical & kinematic precursor features).
  - Inference engine: `ml/rsf_predict.py` (`RSFEarlyWarningPredictor`).
  - Error handling: Raises `FileNotFoundError` explicitly if artifact is missing (never substitutes fake models).
- [x] **Static Susceptibility Model**:
  - Model artifact: `ml/models/landslide_random_forest.pkl` (256 MB, 33 features).
  - Feature schema: `ml/models/feature_schema.json`.
  - Inference engine: `ml/predict.py` (`LandslideSusceptibilityPredictor`).
  - Error handling: Raises `FileNotFoundError` explicitly if artifact is missing.
- [x] **Anomaly Detection**:
  - Isolation Forest flags sensor metric deviations; designated strictly as an anomaly score, **never as a landslide probability**.
- [x] **Provenance Enforcement**:
  - Every data point is tagged as one of: `AUTHENTIC`, `RECONSTRUCTED`, `SIMULATED`, or `UNAVAILABLE`.
  - MOSDAC Soil Wetness Index (SWI) explicitly marked `UNAVAILABLE` for North-East pilot sectors (latitudinal bounds 5°N–24°N vs pilot 25.5°N–27.6°N).
  - Sentinel-1 InSAR marked `(Periodic Pass: Unavailable for live streaming)` reflecting its 12-day orbital revisit cycle.

---

## 3. Real Telemetry Pipeline Verification

- [x] **Simulator Telemetry**: `simulator/simulator.py` publishes structured JSON to `ner/sensors/telemetry`.
- [x] **Schema Validation in Node-RED**:
  - Required fields checked: `sensor_id`, `timestamp`, `latitude`, `longitude`.
  - Coordinates verified within valid ranges.
- [x] **Database Persistence**: Validated readings stored in PostgreSQL `telemetry_readings` table with PostGIS geometry points.
- [x] **WebSocket Streaming**: Backend broadcasts incoming telemetry to connected web clients via `/api/v1/ws/telemetry`.
- [x] **Data Integrity**:
  - `NULL` values in sensor fields remain strictly `NULL`.
  - Genuine `0.0` values (e.g., 0.0 mm rain) remain `0.0` and are not dropped.

---

## 4. Canonical Risk Fusion & Severity Verification

- [x] **Canonical Thresholds**:
  - `0 – 20`: **LOW**
  - `21 – 50`: **MODERATE**
  - `51 – 75`: **HIGH**
  - `76 – 100`: **CRITICAL**
- [x] **Composite Formula**:
  - Static Susceptibility (0.30) + Dynamic RSF Kinematic (0.40) + Live Sensors (0.30).
  - Active-Weight Normalization: Missing sources drop from denominator; evidence completeness tiers output as `FULL` (3/3), `DEGRADED` (1–2/3), or `MINIMAL` (0/3).
- [x] **Risk Score Semantics**: Explicitly designated as a 0–100 composite hazard index, **never as a probability or percentage chance**.

---

## 5. Alert Lifecycle & Dual-Phase Audio

- [x] **LOW State (0–20)**: Evaluates to `NO_ALERT` (or `RESOLVED` if resolving an existing active alert).
- [x] **MODERATE State (21–50)**: Evaluates to advisory `WATCH`. Explanations generated, **no emergency siren triggered**.
- [x] **HIGH State (51–75)**: Evaluates to `CREATED` (Severity: `HIGH`). Amber warning banner displayed, **audio warning chime** emitted.
- [x] **CRITICAL State (76–100)**: Evaluates to `ESCALATED` (Severity: `CRITICAL`). Red emergency card flashes, **continuous emergency siren activated**.
- [x] **Deduplication**: Repeated evaluations at the same severity return `ALREADY_ACTIVE` without spamming new alert IDs.
- [x] **Two-Phase Action**:
  - **SILENCE (`POST /api/v1/alerts/silence`)**: Mutes audible siren (`is_muted: true`), broadcasts `ner/alarms/silence`. Alert remains `ACTIVE` with red visual banners.
  - **ACKNOWLEDGE (`POST /api/v1/alerts/{id}/ack`)**: Records operator name, timestamp, and audit notes; sets `acknowledged: true`; broadcasts MQTT ACK on `ner/alerts/ack`.
- [x] **Automatic Recovery**: When risk drops <= 20, active alerts transition to `RESOLVED` and alarm state resets to `NORMAL`.

---

## 6. Mobile & Web Parity Verification

- [x] **Android AlertDto Contract**:
  - Payload fields present: `alert_id`, `event_type`, `severity`, `title`, `message`, `issued_at`, `expires_at`, `top_drivers`, `recommended_action`, `affected_assets`, `requires_ack`.
  - Structured location object: `location: { name: str, latitude: float, longitude: float }`.
- [x] **Mobile Minimal Action Design**:
  - Answers only: WHAT HAPPENED?, WHY?, WHAT SHOULD I DO?, WHERE SHOULD I GO?, HOW DO I GET THERE?
  - Zero cluttered technical dashboards on mobile client.

---

## 7. GIS & Safe Locations Verification

- [x] **Authentic Road Geometry**: 100% of NH-6 and NH-13 road segments verified against official OpenStreetMap Way IDs (`frontend/lib/gis/osmTraceableRoads.json`).
- [x] **Safe Locations**:
  - Displays authoritative shelter/safe location coordinates when verified.
  - If unavailable, explicitly states: *"Safe location information unavailable."* Never fabricates shelters.
- [x] **Route Safety**:
  - Avoids confirmed closed roads.
  - If closure data is unavailable, explicitly states: *"Road safety information unavailable."* Never fabricates closures.

---

## 8. Verification Commands Matrix

| Test Suite | Command | Expected Result |
|---|---|---|
| **All Backend Unit & Integration Tests** | `PYTHONPATH=.:backend ./backend/.venv/bin/pytest tests/` | `184 passed, 1 skipped, 0 failed` |
| **Next.js Production Build** | `npm --prefix frontend run build` | `18/18 routes compiled`, 0 errors |
| **Android Unit Tests** | `./gradlew testDebugUnitTest` | `BUILD SUCCESSFUL`, 25 tasks |
| **Deterministic E2E Demo Script** | `PYTHONPATH=.:backend ./backend/.venv/bin/python simulator/demo_e2e_pipeline.py` | `8/8 steps passed` |
