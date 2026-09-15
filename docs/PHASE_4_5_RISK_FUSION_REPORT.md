# Phase 4.5 — Multi-Source Risk Fusion Report

## 1. Overview

Phase 4.5 implements a **Multi-Source Risk Fusion Layer** that combines three independent intelligence sources into one explainable final risk assessment:

| Source | Endpoint | Score Range | Weight | Function |
|:---|:---|:---:|:---:|:---|
| **Static Susceptibility** | `POST /api/v1/ml/susceptibility` | [0, 1] | 0.30 | "How naturally vulnerable is this location?" |
| **RSF Early Warning** | `POST /api/v1/ml/rsf-early-warning` | [0, 100] | 0.40 | "Are there pre-failure physical signals right now?" |
| **Environmental Sensors** | Live sensor readings | Varies | 0.30 | "What are current rainfall, soil, and kinematic conditions?" |

---

## 2. Fusion Algorithm

### Active Weight Normalization

The core design principle is that **missing sources reduce evidence completeness, NOT the risk score**.

When all 3 sources are present:
```
risk_score = 0.30 × susc_normalized + 0.40 × rsf_score + 0.30 × env_score
```

When only a subset is present, active weights are renormalized:
```
active_weight_i = base_weight_i / Σ(base_weight_j for present sources)
risk_score = Σ(active_weight_i × score_i)
```

**Example**: If only RSF (weight=0.40) is present with score=80:
```
active_weight = 0.40 / 0.40 = 1.0
risk_score = 1.0 × 80.0 = 80.0
```
The dangerous signal is NOT diluted by absent sensors.

### Environmental Sub-Score

Environmental sensor readings are normalized to [0, 100] using physics-based danger thresholds:

| Parameter | Safe → Danger Range | Notes |
|:---|:---|:---|
| Rainfall 1h | 0–50 mm/h | NER monsoon intensity curve |
| Rainfall 24h | 0–200 mm | Antecedent saturation threshold |
| Soil moisture | 35–85% | Below 35% = negligible danger |
| Pore pressure | 8–35 kPa | Below 8 kPa = baseline stability |
| Ground movement | 0–15 mm | InSAR/GNSS displacement |
| Tilt | 0.5–10.5° | Below 0.5° = baseline |
| Vibration | 0–0.4 g | Seismic / micro-tremor |

The sub-score is the mean of all available (non-null) field contributions.

### Risk Level Classification

| Score Range | Level | Action |
|:---:|:---|:---|
| 80–100 | CRITICAL | Immediate action, evacuate |
| 60–79 | HIGH | Heightened alert, prepare evacuation |
| 30–59 | MODERATE | Active monitoring |
| 0–29 | LOW | Routine monitoring |

---

## 3. Conflict Detection

When two sources disagree significantly, the system flags contradictions:

| Difference (Δ) | Severity | Action |
|:---:|:---|:---|
| ≥ 50 pts | MAJOR | Investigate data consistency immediately |
| ≥ 30 pts | MODERATE | Note divergence, increase monitoring |
| < 30 pts | None | Normal operational variance |

---

## 4. Data Quality Assessment

| Quality Tier | Sources Present | Interpretation |
|:---:|:---:|:---|
| FULL | 3/3 | Maximum confidence in assessment |
| DEGRADED | 1–2/3 | Reduced confidence, deploy additional sensors |
| MINIMAL | 0/3 | No evidence available |

---

## 5. API Endpoint

### `POST /api/v1/risk/fusion`

**Request** (all sources optional):
```json
{
  "location": "guwahati",
  "susceptibility": {
    "susceptibility_score": 0.65
  },
  "rsf_early_warning": {
    "warning_score": 75.0,
    "model_probability": 0.8,
    "provenance": "RSF_RECONSTRUCTED"
  },
  "environmental": {
    "rainfall_1h_mm": 35.0,
    "soil_moisture_pct": 70.0,
    "ground_movement_mm": 3.0
  }
}
```

**Response**:
```json
{
  "location": "guwahati",
  "timestamp": "2026-09-10T06:21:53Z",
  "risk_score": 65.5,
  "risk_level": "HIGH",
  "evidence_contributions": [
    {"source": "susceptibility", "raw_score": 65.0, "weight": 0.3, "active_weight": 0.3, "weighted_contribution": 19.5, "available": true},
    {"source": "rsf_early_warning", "raw_score": 75.0, "weight": 0.4, "active_weight": 0.4, "weighted_contribution": 30.0, "available": true, "provenance": "RSF_RECONSTRUCTED"},
    {"source": "environmental", "raw_score": 53.33, "weight": 0.3, "active_weight": 0.3, "weighted_contribution": 16.0, "available": true}
  ],
  "conflicts": [],
  "data_quality": {
    "sources_present": 3,
    "evidence_completeness": 1.0,
    "quality_tier": "FULL",
    "missing_sources": []
  },
  "explanation": "Fused risk score 65.5/100 (HIGH) for guwahati. Based on 3/3 evidence sources.",
  "operational_recommendation": "HEIGHTENED ALERT: Increase monitoring frequency...",
  "governance_note": "This risk_score is a composite index fusing multiple evidence sources. It is NOT a calibrated probability."
}
```

---

## 6. Governance Constraints

1. ✅ `risk_engine.py` — NOT modified (verified by test_18)
2. ✅ `POST /api/v1/ml/susceptibility` — NOT modified
3. ✅ `POST /api/v1/ml/rsf-early-warning` — NOT modified
4. ✅ RSF provenance tag `RSF_RECONSTRUCTED` preserved in responses
5. ✅ Final score called `risk_score`, never `probability`
6. ✅ Missing data reduces completeness, NOT risk score

---

## 7. Files Created

| File | Purpose |
|:---|:---|
| `backend/schemas/risk_fusion.py` | Pydantic input/output schemas |
| `backend/services/risk_fusion_service.py` | Core fusion algorithm |
| `backend/api/v1/risk_fusion.py` | FastAPI endpoint |
| `tests/test_risk_fusion.py` | 18 unit tests |
| `docs/PHASE_4_5_RISK_FUSION_REPORT.md` | This report |

## 8. Verification Results

### Unit Tests
```
tests/test_risk_fusion.py: 18/18 PASSED
```

### Regression Tests
```
Total across all phases: 48/48 PASSED
- Phase 4.3 (Random Forest): 10/10
- Phase 4.3.1 (XGBoost): 6/6
- Phase 4.3.2 (Diagnosis): 5/5
- Phase 4.4 (Feature Engineering): 9/9
- Phase 4.5 (Risk Fusion): 18/18
```

### Live API Test
```
POST /api/v1/risk/fusion → 200 OK (verified with 3-source payload)
```
