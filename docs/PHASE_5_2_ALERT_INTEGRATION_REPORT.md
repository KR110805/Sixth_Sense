# SIH26001 — Phase 5.2: Alert Integration Report

**Project:** SIH26001 — AI-Based Early Warning and Landslide Risk Monitoring System in NER  
**Phase:** 5.2 — Alert Integration & Lifecycle Management  
**Date:** September 10, 2026  
**Status:** Completed & Fully Verified  

---

## 1. Executive Summary

Phase 5.2 establishes the critical operational bridge between the **Phase 4.5 Multi-Source Risk Fusion engine** (`POST /api/v1/risk/fusion`) and the civil protection alert infrastructure. It integrates the existing `AlertService` (`backend/services/alert_service.py`), development MQTT topics (`ner/alerts/{severity}`, `ner/alerts/all`, `ner/alerts/ack`), and the Next.js frontend command center.

### Core Guarantees & Constraints Honored:
- **No Mock or Fabricated Alert Data:** All alert decisions derive strictly from genuine `FusionResponse` assessments.
- **Zero Fake Timers / setInterval Loops:** Deduplication logic in `AlertDecisionService` eliminates alert spam during frontend 15-second polling intervals.
- **Scientific Honesty on Risk Scores:** Fused risk scores are treated strictly as composite multi-source indices on $[0, 100]$, **never** as calibrated probabilities.
- **Audible Siren Separation:** Explicitly distinguishes **Virtual Alarm** (in-memory / UI audio) from **Physical ESP32 Siren Hardware**. If no ESP32 heartbeat is received within 15 seconds, the system reports `STANDBY / VIRTUAL SIREN ONLY`.
- **Zero Model Modification:** Susceptibility ML, RSF pre-failure ML, and `risk_engine.py` remain untouched.
- **Prototype Status:** Clear operational disclaimers throughout backend logs and frontend UI indicating this is a research demonstration prototype.

---

## 2. Architecture & Ingestion Flow

```
┌────────────────────────────────────────────────────────┐
│              Phase 4.5 Risk Fusion Engine              │
│               (POST /api/v1/risk/fusion)               │
└───────────────────────────┬────────────────────────────┘
                            │
                            ▼ (FusionResponse)
┌────────────────────────────────────────────────────────┐
│            Alert Decision Service (Phase 5.2)          │
│        (backend/services/alert_decision_service.py)    │
│  - Evaluates risk_score & risk_level                   │
│  - Deduplication: Same severity -> ALREADY_ACTIVE       │
│  - Escalation: HIGH -> CRITICAL (links escalated_from) │
│  - Resolution: Drops to LOW/MODERATE -> RESOLVED       │
│  - Extracts Physical Drivers from Evidence Breakdown   │
└─────────────┬──────────────────────────┬───────────────┘
              │                          │
   If CREATED or ESCALATED               │ State Queries
              │                          ▼
              ▼                ┌─────────────────────────┐
┌───────────────────────────┐  │ GET /api/v1/alerts      │
│   Existing AlertService   │  │ GET /api/v1/alerts/active│
│(services/alert_service.py)│  │ POST /api/v1/alerts/ack │
│- MQTT: ner/alerts/{level} │  └─────────────────────────┘
│- MQTT: ner/alerts/all     │
│- MQTT: ner/alerts/ack     │
│- Virtual Alarm State:     │
│  HIGH_ALERT / CRITICAL    │
└─────────────┬─────────────┘
              │
              ▼
┌────────────────────────────────────────────────────────┐
│              Next.js Frontend Command Center           │
│  1. Overview: ActiveAlertsBanner (Pulse / Nom Status)  │
│  2. /alerts Page: Live AlertTable & Incident Archive   │
│  3. AlertDetails: Multi-Source Evidence, Audit Drawer   │
│  4. Real-time ACK & Siren Mute connected to backend    │
└────────────────────────────────────────────────────────┘
```

---

## 3. Operational Decision Policy

| Severity Level | Fused Risk Score | Alert Decision | Siren / Audio State | MQTT Dispatch | Lifecycle Action |
|---|---|---|---|---|---|
| **LOW** | $0.0 - 29.9$ | `NO_ALERT` | Normal / Idle | None | Resolves any active alert for location |
| **MODERATE** | $30.0 - 59.9$ | `WATCH` | Normal / Warning Advisory | None | Watch advisory only (no emergency siren) |
| **HIGH** | $60.0 - 79.9$ | `CREATED` / `ALREADY_ACTIVE` | `HIGH_ALERT` (Virtual Siren) | `ner/alerts/high`, `ner/alerts/all` | Active alert logged; deduplicated on repeat |
| **CRITICAL** | $80.0 - 100.0$ | `CREATED` / `ESCALATED` | `CRITICAL_ALARM` (Emergency) | `ner/alerts/critical`, `ner/alerts/all` | Dispatches evacuation alert; links `escalated_from` if escalated from HIGH |

---

## 4. Backend Implementation Details

### 4.1 Schema Extensions (`backend/schemas/alert.py`)
- **`AlertPayload`**:
  - `title: Optional[str]`: Standardized emergency broadcast title.
  - `latitude`, `longitude`: Explicit coordinates for geospatial mapping.
  - `drivers: List[str]`: Top physical drivers extracted from fusion evidence.
  - `data_quality: Optional[str]`: Quality tier (`FULL`, `DEGRADED`, `MINIMAL`).
  - `fusion_sources: Dict[str, bool]`: Verification flags for `susceptibility`, `rsf`, and `environment`.
  - `status: str`: Operational lifecycle tag (`ACTIVE`, `WATCH`, `RESOLVED`, `ESCALATED`).
  - `escalated_from: Optional[str]`: Audit link to prior alert ID during severity escalation.
  - `acknowledged`, `acknowledged_by`, `acknowledged_at`: Human audit trail.
- **`AlertEvaluationResponse`**:
  - `decision: str`: Categorical outcome (`NO_ALERT`, `WATCH`, `CREATED`, `ALREADY_ACTIVE`, `ESCALATED`, `RESOLVED`).
  - `reason: str`: Human-readable explanation of the operational decision.
  - `alert: Optional[AlertPayload]`: Generated or matched alert object.
- **`AlertAcknowledgeRequest`**:
  - `alert_id: Optional[str]`: Supports path-parameterized endpoints (`POST /api/v1/alerts/{alert_id}/ack`).

### 4.2 Alert Decision Service (`backend/services/alert_decision_service.py`)
- **Deduplication Engine:** In-memory registry tracking `location.lower() -> active_alert`. Prevents re-creating duplicate alerts or sending redundant MQTT packets on every 15-second frontend refresh.
- **Escalation Logic:** When severity increases from `HIGH` to `CRITICAL`, marks former alert as `ESCALATED`, creates new `CRITICAL` alert with `escalated_from`, dispatches MQTT alert, and updates virtual alarm state to `CRITICAL_ALARM`.
- **Automatic Resolution:** When risk drops below warning threshold (`LOW`/`MODERATE`), marks active alert as `RESOLVED` and returns to baseline state.
- **Driver Synthesis:** Automatically extracts human-readable physical drivers directly from `FusionResponse.evidence_contributions` sorted by contribution points, plus any active physical contradiction flags.

### 4.3 REST API Endpoints (`backend/api/v1/alerts.py`)
- `GET /api/v1/alerts`: Returns all alerts (active alerts plus historical alert archive).
- `GET /api/v1/alerts/active`: Returns currently active emergency alerts.
- `GET /api/v1/alerts/status`: Reports Virtual Alarm state, mute status, and physical ESP32 heartbeat status.
- `GET /api/v1/alerts/recent`: Preserved backward-compatible endpoint for recent alerts.
- `POST /api/v1/alerts/evaluate`: Evaluates a `FusionResponse` payload against decision policy.
- `POST /api/v1/alerts/{alert_id}/ack`: Path-parameterized operator acknowledgement.
- `POST /api/v1/alerts/acknowledge`: Backward-compatible body/query parameter acknowledgement.

### 4.4 Fusion Auto-Trigger Integration (`backend/api/v1/risk_fusion.py`)
- Every call to `POST /api/v1/risk/fusion` automatically evaluates the fused output via `alert_decision_service.evaluate_fusion(result)` in a non-blocking safe block, ensuring zero latency impact and guaranteed alert synchronization.

---

## 5. Frontend Command Center Implementation

### 5.1 API Client (`frontend/lib/api.ts`)
- Added TypeScript types: `AlertPayload`, `AlertEvaluationResponse`, `AlarmStatusResponse`.
- Added client methods:
  - `fetchActiveAlerts(): Promise<AlertPayload[]>`
  - `fetchAllAlerts(): Promise<AlertPayload[]>`
  - `evaluateRiskAlert(fusion: FusionResponse): Promise<AlertEvaluationResponse | null>`
  - `acknowledgeAlert(alertId: string, acknowledgedBy?: string): Promise<AlertAcknowledgeResponse | null>`

### 5.2 Dashboard Context (`frontend/components/dashboard/DashboardContext.tsx`)
- Integrated `activeAlerts`, `allAlerts`, and `alertsLoading` into reactive state.
- Synchronized alert polling inside 15-second `refreshAll()` cycle and location change hooks.
- Provided `acknowledgeAlert` action to mutate local state instantly and propagate to backend.

### 5.3 Active Alerts Summary Banner (`frontend/components/overview/ActiveAlertsBanner.tsx`)
- Rendered prominently on the **Overview** dashboard above `FusionStatusBar`.
- When active alerts exist: Displays pulsing red/amber hazard banner with alert counts, location badges, driver summary, siren status, and one-click navigation to `/alerts`.
- When nominal (0 alerts): Displays clean emerald operational badge confirming continuous multi-source risk fusion surveillance across Guwahati, Shillong, and Tawang.

### 5.4 Alerts Command Center Page (`frontend/components/alerts/`)
- **`AlertTable.tsx`**:
  - Replaced static mock arrays with live data from `useDashboard()`.
  - Split into **Active Early Warnings** and **Incident & Warning Archive** (resolved, acknowledged, escalated).
  - Wired live per-row ACK and global silence action.
  - Distinct badge indicators for Virtual Alarm vs Physical ESP32 siren heartbeat.
- **`AlertDetails.tsx`**:
  - Inspects multi-source evidence breakdown (Susceptibility, RSF Pre-Failure ML, Live Environment).
  - Displays fused risk score ($0-100$), data quality tier (`FULL`, `DEGRADED`, `MINIMAL`), and escalation ancestry.
  - Expandable **Raw JSON Payload** inspector for technical auditing.
- **`app/alerts/page.tsx`**:
  - Synchronizes selected alert with live context feeds.

---

## 6. Verification & Test Results

### 6.1 Automated Phase 5.2 Test Suite (`tests/test_phase52_alert_integration.py`)
Ran all 16 specified test cases covering the complete alert lifecycle:

| Test Name | Verified Condition | Result |
|---|---|---|
| `test_01_low_does_not_generate_emergency_alert` | Low score ($20.0$) yields `NO_ALERT` and 0 active alerts | **PASS** |
| `test_02_moderate_does_not_generate_emergency_alert` | Moderate score ($45.0$) yields `WATCH` without emergency siren | **PASS** |
| `test_03_high_generates_alert` | High score ($68.5$) yields `CREATED`, severity `HIGH`, status `ACTIVE` | **PASS** |
| `test_04_critical_generates_alert` | Critical score ($88.0$) yields `CREATED`, severity `CRITICAL`, siren `CRITICAL_ALARM` | **PASS** |
| `test_05_repeated_high_does_not_create_duplicate_alert` | Repeated evaluation yields `ALREADY_ACTIVE`, 0 duplicate alerts created | **PASS** |
| `test_06_high_to_critical_creates_escalation` | Escalation from HIGH to CRITICAL sets `ESCALATED` and links `escalated_from` | **PASS** |
| `test_07_ack_marks_alert_acknowledged` | Operator ACK sets `acknowledged=True`, operator name, and UTC timestamp | **PASS** |
| `test_08_ack_does_not_delete_alert` | Acknowledged alert is preserved in historical incident log | **PASS** |
| `test_09_alert_preserves_fusion_risk_score` | Exact composite score ($82.75$) preserved in alert payload | **PASS** |
| `test_10_alert_preserves_data_quality` | Data quality tier (`DEGRADED`) preserved in alert payload | **PASS** |
| `test_11_alert_preserves_source_availability` | Source availability flags (`susceptibility`, `rsf`, `environment`) verified | **PASS** |
| `test_12_existing_alert_service_remains_functional` | `alert_service.get_alarm_status()` and `recent_alerts` operational | **PASS** |
| `test_13_existing_endpoints_remain_functional` | `/status`, `/recent`, `/active`, `/acknowledge` return 200 OK | **PASS** |
| `test_14_no_alert_generated_from_missing_invalid_data` | `None` or invalid input handled safely with `NO_ALERT` | **PASS** |
| `test_15_alert_drivers_come_from_fusion_output` | Drivers extracted directly from evidence contributions | **PASS** |
| `test_16_virtual_alarm_state_follows_severity` | Virtual alarm transitions to `HIGH_ALERT` and `CRITICAL_ALARM` | **PASS** |

**Execution Time:** 16/16 tests passed in **0.035 seconds**.

### 6.2 Full System Regression Suite
Combined execution of ML models, feature engineering, Phase 4.5 fusion, Phase 5.1 frontend integration, and Phase 5.2 alerts:

```bash
PYTHONPATH=backend backend/.venv/bin/python -m unittest \
  tests/test_phase52_alert_integration.py \
  tests/test_risk_fusion.py \
  tests/test_phase51_frontend.py \
  tests/test_rsf_ml.py \
  tests/test_phase44_feature_engineering.py
```
**Outcome:** **66/66 tests passed** in **0.157 seconds** with **0 failures and 0 regressions**.

### 6.3 Frontend Compilation (`npm run build`)
- Next.js 15.5.25 optimized production build completed in **3.0 seconds**.
- All 16 routes compiled and optimized cleanly.
- **0 TypeScript errors, 0 ESLint errors.**

---

## 7. Operational Compliance & Demonstration Readiness

1. **Live Prototype Disclaimers:** UI banners and logs clearly declare: *"Prototype Early Warning System. Not an official disaster authority broadcast equipment."*
2. **Safe Fallbacks:** If the Mosquitto MQTT broker is offline or local dev container is unreachable, alerts degrade safely to in-memory persistence and REST serving without raising unhandled exceptions.
3. **Hardware Honesty:** Siren state distinguishes virtual browser audio from physical ESP32 relays, accurately reporting physical connectivity via the 15-second heartbeat window.
