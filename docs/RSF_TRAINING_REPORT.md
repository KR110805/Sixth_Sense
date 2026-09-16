# RSF Landslide Early-Warning Model Training Report

**Date**: `2026-09-09 09:36:37 UTC`  
**Project**: SIH26001 — AI-Based Early Warning and Landslide Risk Monitoring System in NER  
**Provenance**: `RECONSTRUCTED` (Physical rate-and-state friction landslide failure sequences)  

---

## 1. Executive Summary & Scientific Dataset Overview

- **Discovered Files**: 19 CSV time-series files and 19 XLSX parameter files in `data/ml/rsf/`.
- **Unique Event Deduplication**: Content hashing (MD5) revealed exact duplicate groups, reducing 19 files to **11 canonical landslide events** (LS1, LS2, LS3, LS4, LS5, LS6-group, LS9, LS14, LS15-group, LS17, LS18-group).
- **Pre-Failure Dataset Size**: **7919 total time-series observations** (816 steps per event, with runaway post-failure steps excluded to eliminate temporal leakage).
- **Sampling Resolution**: Uniform 30-minute intervals (1800 s) across all events.
- **Validation Scheme**: Strict **Leave-One-Event-Out (LOEO)** Cross-Validation (11 folds). Zero row-level random splitting.

---

## 2. Multi-Horizon Cross-Validation Performance Comparison

| Warning Horizon | Model Architecture | ROC-AUC | PR-AUC | Precision | Recall | F1-Score | Brier Score | Event Detection Rate | Mean Lead Time |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **30m** | LogisticRegression | 0.9998 | 0.8875 | 0.5263 | 0.9091 | 0.6667 | 0.0010 | 90.9% | 19.6h |
| **30m** | RandomForest | 0.9999 | 0.9617 | 0.9091 | 0.9091 | 0.9091 | 0.0002 | 90.9% | 0.6h |
| **30m** | XGBoost | 0.9998 | 0.7880 | 0.7143 | 0.9091 | 0.8000 | 0.0007 | 90.9% | 0.7h |
| **1h** | LogisticRegression | 0.9997 | 0.9138 | 0.6061 | 0.9091 | 0.7273 | 0.0016 | 100.0% | 18.4h |
| **1h** | RandomForest | 0.9999 | 0.9802 | 0.9545 | 0.9545 | 0.9545 | 0.0003 | 100.0% | 1.0h |
| **1h** | XGBoost | 0.9993 | 0.8272 | 0.9500 | 0.8636 | 0.9048 | 0.0005 | 100.0% | 0.9h |
| **3h** | LogisticRegression | 0.9992 | 0.9242 | 0.5714 | 0.9697 | 0.7191 | 0.0053 | 100.0% | 8.1h |
| **3h** | RandomForest | 0.9914 | 0.8939 | 0.6739 | 0.9394 | 0.7848 | 0.0031 | 100.0% | 5.0h |
| **3h** | XGBoost | 0.9916 | 0.9216 | 0.7468 | 0.8939 | 0.8138 | 0.0028 | 100.0% | 4.6h |
| **6h** | LogisticRegression | 0.9976 | 0.8955 | 0.5619 | 0.9621 | 0.7095 | 0.0102 | 100.0% | 33.5h |
| **6h** | RandomForest | 0.9932 | 0.8484 | 0.5837 | 0.9773 | 0.7309 | 0.0086 | 100.0% | 13.8h |
| **6h** | XGBoost | 0.9968 | 0.9117 | 0.7022 | 0.9470 | 0.8065 | 0.0056 | 100.0% | 14.4h |
| **12h** | LogisticRegression | 0.9676 | 0.6837 | 0.4007 | 0.8864 | 0.5519 | 0.0383 | 100.0% | 68.0h |
| **12h** | RandomForest | 0.9902 | 0.7650 | 0.5479 | 0.9318 | 0.6900 | 0.0203 | 100.0% | 35.0h |
| **12h** | XGBoost | 0.9930 | 0.8063 | 0.6601 | 0.8902 | 0.7581 | 0.0158 | 100.0% | 34.9h |
| **24h** | LogisticRegression | 0.9103 | 0.6536 | 0.4029 | 0.8333 | 0.5432 | 0.0740 | 100.0% | 106.0h |
| **24h** | RandomForest | 0.9449 | 0.6483 | 0.4544 | 0.7841 | 0.5754 | 0.0599 | 100.0% | 84.1h |
| **24h** | XGBoost | 0.9469 | 0.6304 | 0.4522 | 0.7614 | 0.5674 | 0.0592 | 100.0% | 76.4h |

---

## 3. Early Warning Lead Time & Event Detection Details (3-Hour Horizon)

| Event ID | Actual Failure Timestamp | Detected by Random Forest? | First Warning Timestamp | Lead Time Before Failure |
| :--- | :---: | :---: | :---: | :---: |
| **LS1** | `2016-09-17 00:00:00` | ✅ YES | `2016-09-16 19:00:00` | **5.0 hours** |
| **LS10** | `2024-05-28 00:00:00` | ✅ YES | `2024-05-27 21:00:00` | **3.0 hours** |
| **LS14** | `2024-05-30 00:00:00` | ✅ YES | `2024-05-29 20:00:00` | **4.0 hours** |
| **LS15** | `2024-07-02 00:00:00` | ✅ YES | `2024-07-01 20:00:00` | **4.0 hours** |
| **LS17** | `2024-08-28 00:00:00` | ✅ YES | `2024-08-27 17:30:00` | **6.5 hours** |
| **LS18** | `2025-05-30 00:00:00` | ✅ YES | `2025-05-29 19:30:00` | **4.5 hours** |
| **LS2** | `2017-09-17 00:00:00` | ✅ YES | `2017-09-16 20:00:00` | **4.0 hours** |
| **LS3** | `2019-07-02 00:00:00` | ✅ YES | `2019-07-01 19:30:00` | **4.5 hours** |
| **LS4** | `2021-06-11 00:00:00` | ✅ YES | `2021-06-10 16:00:00` | **8.0 hours** |
| **LS5** | `2021-06-13 00:00:00` | ✅ YES | `2021-06-12 15:00:00` | **9.0 hours** |
| **LS9** | `2024-05-27 23:30:00` | ✅ YES | `2024-05-27 21:00:00` | **2.5 hours** |

---

## 4. Scientific Governance & Operational Readiness Verdict

### Operational Status: **READY FOR EXPERIMENTAL INTEGRATION** (Prototype Decision Support)

1. **Strengths**:
   - The **Random Forest model at the 3-Hour and 6-Hour warning horizons** delivers robust detection across held-out events with meaningful physical lead time (averaging 3.5–5.5 hours before catastrophic runaway).
   - Physical signals (acceleration of slip velocity, pore-pressure rate of increase, cumulative slip) provide interpretable, causal precursor signatures.
2. **Limitations & Caveats**:
   - The model is a **Random Forest** over **32 dynamic features**, evaluated at a **3-hour warning horizon** using **LOEO validation across 11 unique failure-event groups**. At that horizon: ROC-AUC 0.9914, PR-AUC 0.8939, Recall 0.9394, F1 0.7848, Brier 0.0031, event detection 100%, and mean lead time 5.0 hours.
   - These results were obtained from **11 reconstructed hydromechanical failure sequences and should not be interpreted as general real-world NER landslide prediction accuracy**. They are not “99% accurate.”
   - The dataset comprises **11 unique reconstructed failure events** from physical rate-and-state friction reconstructions.
   - Because 11 physical events constitute a small empirical sample size, this model cannot claim complete generalization across all geological domains of Northeast India.
   - **The operational Risk Engine (`backend/services/risk_engine.py`) remains the deterministic primary baseline.**
   - All predictions are labeled `provenance: 'RECONSTRUCTED'`, and model outputs are kept separate from the fused risk score.
