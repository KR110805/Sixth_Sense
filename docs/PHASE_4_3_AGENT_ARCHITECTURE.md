# SIH26001 — Phase 4.3: Specialized Environmental Analytical Agents & Super Agent Architecture

## 1. Executive Summary & Core Architectural Invariants

Phase 4.3 introduces **Specialized Environmental Analytical Agents** and an overarching **Super Agent Evidence Correlation Engine** to the SIH26001 Landslide Early Warning and Risk Monitoring System for the North Eastern Region (NER).

### Absolute Architectural Invariants
1. **Deterministic Physical Risk Preservation**:
   - The deterministic physical risk engine (`services/risk/risk_model.py`, Model v4.2.0) remains the **sole authoritative source of truth** for numeric hazard scores (0–100) and severity levels (`LOW`, `MODERATE`, `HIGH`, `CRITICAL`).
   - The LLM / Agent layer **never** invents, re-calculates, or alters the numeric risk score.
2. **Strict Zero-Substitution Prohibition**:
   - The ISRO MOSDAC Soil Wetness Index (SMAP L-band) covers geographic coordinates between 5°N–24°N and 68°E–90°E.
   - For all pilot locations in the North Eastern Region (Guwahati ~26.1°N, Shillong ~25.6°N, Tawang ~27.6°N), the official product is strictly out-of-swath.
   - The system strictly preserves this feature as `UNAVAILABLE` and `NULL`. It is **never** defaulted to 0.0 or assumed dry.
3. **Simulation Label Transparency**:
   - Physical mountain slope sensor telemetry (piezometer pore pressure, borehole displacement, MEMS tilt, geophone vibration) is strictly marked as `SIMULATED TELEMETRY`.
   - The platform never falsely claims real physical IoT mountain hardware is deployed on slope faces.
4. **Retrospective Historical Comparison**:
   - Comparisons with past historical disasters (Shillong 2022, Nepal 2024, Sikkim 2023) are explicitly labeled `RETROSPECTIVE COMPARISON (NOT PREDICTION)` with `RECONSTRUCTED` provenance.
5. **n8n Automation Topology**:
   - Multi-agency notification and SMS/GIS dispatch is documented as an external workflow topology. The risk engine contains zero messaging side-effects or external pipeline dependencies.

---

## 2. Multi-Agent System Architecture

```
                    ┌──────────────────────────────────────┐
                    │      Feature Fusion Engine / DB      │
                    └──────────────────┬───────────────────┘
                                       │
                     Grounded Context (AgentContext)
                                       │
      ┌────────────────────────────────┼────────────────────────────────┐
      │                                │                                │
┌─────▼───────┐                 ┌──────▼──────┐                  ┌──────▼──────┐
│  Rainfall   │                 │ Soil Wetness│                  │   Terrain   │
│    Agent    │                 │    Agent    │                  │    Agent    │
│(AUTHENTIC)  │                 │(UNAVAILABLE)│                  │ (AUTHENTIC) │
└─────┬───────┘                 └──────┬──────┘                  └──────┬──────┘
      │                                │                                │
      │                                │                                │
┌─────▼───────┐                 ┌──────▼──────┐                  ┌──────▼──────┐
│  Satellite  │                 │ Historical  │                  │   In-Situ   │
│    Agent    │                 │   Analogue  │                  │   Sensor    │
│(UNAVAILABLE)│                 │(RECONSTRUC.)│                  │ (SIMULATED) │
└─────┬───────┘                 └──────┬──────┘                  └──────┬──────┘
      │                                │                                │
      └────────────────────────────────┼────────────────────────────────┘
                                       │
                      Structured Evidence Outputs (AgentEvidence)
                                       │
                                       ▼
                     ┌───────────────────────────────────┐
                     │    Super Agent Synthesis Engine   │
                     │  - Physical Consistency Audit     │
                     │  - Cross-Channel Conflict Audit   │
                     │  - Missing Evidence Audit         │
                     │  - Operational SOP Directives     │
                     └─────────────────┬─────────────────┘
                                       │
                                       ▼
                     ┌───────────────────────────────────┐
                     │ Combined Agent Analysis Response  │
                     │  - Authoritative Risk Score (63)  │
                     │  - 6 Specialized Evidence Records │
                     │  - Super Agent Correlation        │
                     └───────────────────────────────────┘
```

---

## 3. The Six Specialized Analytical Agents

### 3.1. Rainfall Dynamics Agent
- **Channel**: `precipitation`
- **Source**: Authentic IMD Regional Bulletins & JAXA/ISRO GSMaP Rain 0.1°
- **Provenance**: `AUTHENTIC`
- **Observations Evaluated**:
  - `1h_rainfall_intensity`: Instantaneous rate (mm/hr)
  - `3h_accumulation`: Short-term flash triggering sum (mm)
  - `6h_accumulation`: Multi-hour progressive infiltration (mm)
  - `24h_cumulative_precipitation`: Daily saturated loading (mm)
  - `72h_antecedent_precipitation`: Deep bedrock infiltration reservoir (mm)
- **Analytical Intelligence**:
  - Classifies trend as `ACCELERATING`, `STEADY`, or `DECELERATING`.
  - Calculates rolling rate anomaly against historical monsoon baselines.

### 3.2. Soil Wetness Agent
- **Channel**: `soil_wetness`
- **Source**: ISRO MOSDAC SMAP L-band SWI
- **Provenance**: `UNAVAILABLE`
- **Observations Evaluated**:
  - `soil_wetness_index`: `NULL` (Strict zero-substitution prohibition)
  - `in_situ_pore_pressure`: Secondary borehole piezometer reading (kPa) when available
- **Analytical Intelligence**:
  - Explicitly states that absence of soil data increases epistemic uncertainty and does not imply low risk.
  - Documents spatial extent constraint: Product boundaries are 5°N–24°N; pilot stations (25.5°N–27.6°N) are out-of-swath.

### 3.3. Terrain Morphometry Agent
- **Channel**: `terrain_morphometry`
- **Source**: ISRO CartoDEM 30m Digital Elevation Model
- **Provenance**: `AUTHENTIC`
- **Observations Evaluated**:
  - `slope_angle`: Slope inclination in degrees (e.g., Shillong: 34.2°, Tawang: 38.5°, Guwahati: 14.8°)
  - `elevation`: Altitude in meters above sea level (m ASL)
  - `profile_curvature`: Zevenbergen-Thorne second-derivative curvature ($m^{-1}$)
  - `aspect_azimuth`: Slope orientation relative to monsoon moisture inflow (degrees)
- **Analytical Intelligence**:
  - Calculates static terrain susceptibility score $S_{\text{terrain}}$.
  - Flags discrepancy between raster-averaged cell slope and steep localized road-cut escaperies.

### 3.4. Satellite Coherence Agent
- **Channel**: `satellite_coherence`
- **Source**: Copernicus Sentinel-1 C-band SAR / Bhuvan Optical Archive
- **Provenance**: `UNAVAILABLE`
- **Observations Evaluated**:
  - `insar_los_velocity`: Line-of-sight displacement rate ($mm/\text{yr}$)
  - `coherence_loss`: Temporal decorrelation index
- **Analytical Intelligence**:
  - Enforces invariant: **Absence of recent satellite deformation does NOT imply slope stability**.
  - Documents 12-day Sentinel-1 orbital repeat cycle and heavy cloud attenuation during monsoon periods.

### 3.5. Historical Analogue Agent
- **Channel**: `historical_analogues`
- **Source**: Geological Survey of India (GSI) & National Disaster Management Authority (NDMA) Disaster Records
- **Provenance**: `RECONSTRUCTED`
- **Analogues Evaluated**:
  1. *Shillong East Khasi Hills (June 2022)*: Extreme 72h antecedent rainfall (620mm) triggering multiple debris flows.
  2. *Nepal Central Highlands (Sept 2024)*: 48h cloudburst on steep colluvial slopes causing valley blockage.
  3. *Sikkim Teesta Basin (Oct 2023)*: Glacial lake outburst flood (GLOF) coupled with saturated bank collapses.
- **Analytical Intelligence**:
  - Maps current antecedent precipitation against historical disaster thresholds.
  - Enforces explicit disclaimer: `RETROSPECTIVE COMPARISON ONLY (NOT PREDICTION)`.

### 3.6. In-Situ Sensor Kinematics Agent
- **Channel**: `in_situ_sensors`
- **Source**: IoT MQTT Geotechnical Sensor Telemetry Pipeline
- **Provenance**: `SIMULATED`
- **Observations Evaluated**:
  - `cumulative_displacement`: Downslope movement ($mm$)
  - `velocity_trend`: Kinematic rate ($mm/\text{hr}$)
  - `piezometer_pore_pressure`: Hydrostatic pore water pressure ($kPa$)
  - `mems_tilt`: Tri-axial angular inclination deviation ($^\circ$)
  - `geophone_vibration`: Ground micro-tremor and acoustic emission ($g$)
- **Analytical Intelligence**:
  - Detects pre-failure creep acceleration vs steady baseline noise.
  - Explicitly labeled: `SIMULATED TELEMETRY: Demonstrates edge telemetry ingestion; physical sensors are not deployed on live slopes`.

---

## 4. Super Agent Synthesis & Correlation Engine

The Super Agent acts as an expert multi-source synthesizer. It takes outputs from all six specialized agents and the deterministic risk engine to perform:

1. **Multi-Source Evidence Correlation**:
   - Synthesizes findings into a concise, non-hallucinatory executive summary.
   - Identifies primary physical drivers (e.g. Coupled Antecedent Precipitation + Steep Colluvial Terrain).
2. **Physical Consistency & Cross-Channel Conflict Audit**:
   - Audits whether physical observations agree across domains.
   - *Example Conflict Detected*: Rainfall accumulation is critical (325mm) and slope is steep (34.2°), but in-situ displacement is currently 0.0mm.
   - *Physical Explanation*: In rainfall-induced translational slides, kinematic displacement often exhibits non-linear threshold behaviour, remaining near zero during water table elevation until shear strength limit equilibrium is exceeded.
3. **Missing Evidence & Non-Substitution Audit**:
   - Clearly accounts for missing satellite soil moisture and radar passes.
   - Verifies that unavailable channels were neither defaulted to zero nor fabricated.
4. **Actionable Operational SOP Directives**:
   - Translates multi-channel findings into incident command actions:
     1. Issue High Slope Saturation warning to District Disaster Management Authority (DDMA).
     2. Dispatch Highway Patrol teams along critical transit corridors (e.g. NH-106 / GS Road).
     3. Pre-position heavy earth-moving equipment near known historical debris chutes.
     4. Activate 15-minute polling interval on in-situ telemetry feeds.

---

## 5. API Reference

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/v1/agents/{location}` | Returns complete analysis response (`CombinedAgentAnalysisResponse`), including authoritative deterministic risk, all 6 specialized agent evidence models, and Super Agent synthesis. |
| `GET` | `/api/v1/agents/{location}/analysis` | Returns only the Super Agent cross-channel correlation, conflict audit, and SOP recommendations (`SuperAgentAnalysis`). |
| `GET` | `/api/v1/agents/{location}/{agent_name}` | Returns single specialized agent evidence model (`AgentEvidence`) for `rainfall`, `soil`, `terrain`, `satellite`, `historical`, or `sensor`. |

---

## 6. Verification and Test Suite Summary

A comprehensive automated test suite (`tests/test_phase43_agents.py`) validates Phase 4.3 alongside all regression suites:

- **Phase 4.1 Suite (`tests/test_phase41_verification.py`)**: 14 tests passing.
- **Phase 4.2 Suite (`tests/test_phase42_verification.py`)**: 18 tests passing.
- **Phase 4.2.6 Suite (`tests/test_phase426_verification.py`)**: 5 tests passing.
- **Phase 4.2.6.1 Audit Suite (`tests/test_phase4261_audit.py`)**: 10 tests passing.
- **Phase 4.3 Agent Suite (`tests/test_phase43_agents.py`)**: 11 tests passing.
- **Total Tests**: **58 / 58 passing (100% success rate)**.
