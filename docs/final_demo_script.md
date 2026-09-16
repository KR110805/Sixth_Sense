# SIXTH SENSE — Final 5-Minute Demonstration Script
**Product**: SIXTH SENSE  
**Tagline**: *"See the Risk Before the Ground Moves"*  
**Pilot Monitored Corridor**: Tawang Sector, Arunachal Pradesh (NH-13 Trans-Arunachal Highway) & Shillong Slope, Meghalaya (NH-6)

---

## 1. Complete System Startup Instructions

Run the following commands across separate terminal tabs to launch the complete SIXTH SENSE system:

### Tab 1: Core Supporting Infrastructure (Docker)
```bash
cd /Users/kshitijrenge/SIH26001
docker compose up -d db mosquitto nodered
```
*Services started*:
- PostgreSQL 15 + PostGIS (`localhost:5432`)
- Eclipse Mosquitto MQTT Broker (`localhost:1883`)
- Node-RED Telemetry Ingestion Engine (`localhost:1880`)

### Tab 2: FastAPI Risk Intelligence Backend
```bash
cd /Users/kshitijrenge/SIH26001
source backend/.venv/bin/activate
export PYTHONPATH=.:backend
uvicorn backend.main:app --host 0.0.0.0 --port 8000 --reload
```
*API docs accessible at*: `http://localhost:8000/docs`

### Tab 3: Next.js Web Unified Command Center
```bash
cd /Users/kshitijrenge/SIH26001/frontend
npm run dev
```
*Command Center accessible at*: `http://localhost:3000`

### Tab 4: Virtual Alarm & Acoustic Siren Fallback
```bash
cd /Users/kshitijrenge/SIH26001
source backend/.venv/bin/activate
python simulator/virtual_alarm.py
```
*Role*: Listens on `ner/alerts/#` and `ner/alerts/ack`. Provides real-time acoustic buzzer/siren simulation with ANSI color-coded state indicators.

### Tab 5: IoT Sensor Telemetry Simulator (Optional for Background Telemetry)
```bash
cd /Users/kshitijrenge/SIH26001
source backend/.venv/bin/activate
python simulator/simulator.py --scenario normal --interval 3.0
```

---

## 2. Five-Minute Deterministic Demo Walkthrough

| Time | Stage | Action | Expected Screen / UI State | Expected Alert & Siren State |
|---|---|---|---|---|
| **00:00** | **System Overview** | Navigate to `http://localhost:3000` in browser. | **Command Center Overview** loaded. Insignia and NER sector badge visible. Regional Risk Index shows nominal value. Critical Alert Banner shows calm green state (`No Active Landslide Alerts`). | No siren. Alarm status: `NORMAL`. Active alerts: 0. |
| **00:30** | **Monitoring & GIS** | Click on **Tawang** in the Locations Attention List. Review the right-hand **Location Inspector**. | Coordinates `27.5861° N, 91.8694° E`. Real OSM NH-13 road geometry rendered. Susceptibility, RSF, and Environmental factor bars shown. InSAR marked `(Periodic Pass: Unavailable for live streaming)`. | Calm state maintained. |
| **01:00** | **Demo Protocol** | Navigate to `/analysis/demo-protocol` in sidebar. | Interactive node-based graph editor displays the complete 13-node alert pipeline (Data Sources → Thresholds → Decisions → Actions). | Initial state: All decision nodes in `INACTIVE` state. |
| **01:30** | **Normal State Verification** | Select **Baseline Normal** preset and click **RUN PROTOCOL**. | Data flow visual pulses through nodes. Conditions evaluate as `NORMAL` (Score < 20). | Engine decision: `NO_ALERT`. Alarm state: `NORMAL`. Virtual Alarm: silent. |
| **02:00** | **Trigger WARNING** | Select **Pre-Failure Pore Pressure Influx** (Score ~68) and click **RUN PROTOCOL**. | Condition nodes turn Amber. Warning threshold crossed (51–75). Yellow warning banner appears on Command Center. | Engine decision: `CREATED`. Severity: `HIGH`. Notification tone emitted (Auditory chime, **NO continuous siren**). Alarm state: `HIGH_ALERT`. |
| **02:30** | **Explainability** | Inspect the **Explainable Drivers** panel. | Top contributing factors displayed with exact percentages: *RSF Pre-Failure Kinematic ML (dynamic weight 40%)*, *Susceptibility (30%)*, *Live Rain (30%)*. Physical conflict indicators shown if sensors diverge. | Amber warning state preserved. |
| **03:00** | **Escalate to CRITICAL** | Trigger **Acute Monsoon Cloudburst + Creep Acceleration** (Score ~88.5). | Graph decision node flashes Red (`ESCALATED`). Red emergency card flashes with `IMMEDIATE EVACUATION PROTOCOL`. | Engine decision: `ESCALATED`. Severity: `CRITICAL`. **Continuous Emergency Siren ACTIVATED**. Alarm state: `CRITICAL_ALARM`. |
| **03:30** | **Mobile & Web Parity** | Inspect Android App or query `/api/v1/alerts/active`. | Android app displays full emergency card: *WHAT HAPPENED?* (Acute acceleration), *WHY?* (3 top drivers), *WHAT TO DO?* (Evacuate downslope), *WHERE TO GO?* (Authoritative safe route). | Red siren continuous. `requires_ack: true`. |
| **04:00** | **Silence Siren** | Click **SILENCE ALARM** button on Command Center or POST `/api/v1/alerts/silence`. | Siren audio immediately ceases (`is_muted: true`). **Critical visual banner remains RED and active**. Alert remains `acknowledged: false`. | Siren: Quiescent. Alert: **ACTIVE**. Banner: Red. |
| **04:20** | **Operator ACK** | Click **ACKNOWLEDGE ALERT**, enter operator ID (`Control Room Officer NER-01`), and submit. | Banner reflects `ACKNOWLEDGED by Control Room Officer NER-01` with UTC timestamp. Full audit trail recorded in alert history. MQTT ACK packet broadcast on `ner/alerts/ack`. | Siren remains muted. Alert status: `ACKNOWLEDGED`. Audit trail logged. |
| **04:40** | **Trigger Recovery** | Select **Environmental Stabilization** (Score < 20) and click **RUN PROTOCOL**. | Composite risk returns to nominal. Active alert status transitions to `RESOLVED`. | Engine decision: `RESOLVED`. Alarm state returns to `NORMAL`. Command Center returns to calm green state. |
| **05:00** | **History Audit** | Navigate to `/alerts` in sidebar. | Full alert lifecycle history visible in table, showing original Warning (`HIGH`), Escalation (`CRITICAL`), Operator Acknowledgement, and Resolution records intact. | System operational and monitoring. |

---

## 3. Automated Script Demonstration (Instant Verification)

To execute this exact 8-step sequence non-interactively in under 5 seconds with automated assertions:

```bash
cd /Users/kshitijrenge/SIH26001
PYTHONPATH=.:backend ./backend/.venv/bin/python simulator/demo_e2e_pipeline.py
```

*Expected Terminal Result*:
```
======================================================================
        SIXTH SENSE — END-TO-END PIPELINE DEMONSTRATION SCRIPT        
======================================================================
Target Sector: Tawang Corridor, Arunachal Pradesh

[STEP 1/8] Normal Baseline Conditions -> ✔ Step 1 Passed
[STEP 2/8] Moderate Environmental Influx (Watch State) -> ✔ Step 2 Passed
[STEP 3/8] Elevated Conditions Crossing Warning Threshold (51–75) -> ✔ Step 3 Passed
[STEP 4/8] Critical Conditions Crossing High Alert Threshold (>75) -> ✔ Step 4 Passed
[STEP 5/8] Operator Triggers SILENCE Action -> ✔ Step 5 Passed
[STEP 6/8] Operator Submits Formal ACKNOWLEDGEMENT -> ✔ Step 6 Passed
[STEP 7/8] Mobile (Android) Wire Contract Verification -> ✔ Step 7 Passed
[STEP 8/8] Environmental Stabilization & Recovery (<20) -> ✔ Step 8 Passed

======================================================================
✅ COMPLETE 8-STEP END-TO-END PIPELINE VALIDATION SUCCESSFUL!
======================================================================
```

---

## 4. Fallback Procedures

1. **Docker / Database Unavailable**:
   - The FastAPI backend, Risk Fusion Service, and Alert Decision Service function 100% in-memory with SQLite and static fixtures.
   - Run unit/integration tests with `PYTHONPATH=.:backend ./backend/.venv/bin/pytest tests/`.

2. **Physical ESP32 Disconnected**:
   - The backend automatically detects the absence of physical ESP32 pings (`physical_esp32_connected: false`) and routes alerts seamlessly through the Virtual Alarm simulator (`simulator/virtual_alarm.py`).

3. **Remote IMD / ISRO API Key Missing**:
   - The system utilizes local authentic bulletin caches in `data/raw/imd/`, labeled with explicit provenance `AUTHENTIC (Cached Portal Archive)`. No simulated data is passed off as authentic.
