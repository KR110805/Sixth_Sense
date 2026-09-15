# RSF Landslide Failure Dataset Audit Report

**Audit Generated**: `2026-09-09T09:35:13.131328+00:00`  
**Directory**: `/Users/kshitijrenge/SIH26001/data/ml/rsf`  
**Total CSV Files Found**: `19`  
**Total XLSX Files Found**: `19`  
**Unique Content Hashes (Events)**: `11`  
**Duplicate Files Identified**: `8`  

---

## 1. Executive Summary & Deduplication Finding

Content hash and numerical sequence analysis revealed that several provided CSV files are exact duplicates of each other.
To ensure scientific integrity and eliminate event leakage:
- **Identical files are consolidated into one canonical event**.
- **No event duplication is permitted to falsely inflate sample size**.
- **Event-based cross-validation will strictly partition the unique physical events**.

### Duplicate File Groups

| Group MD5 | Canonical File Used | Duplicate Copies Consolidated | Total Copies |
| :--- | :--- | :--- | :---: |
| `6ac12b312b` | `RSF_failure_MayAugust2024_LS10.csv` | `RSF_failure_MayAugust2024_LS11.csv`, `RSF_failure_MayAugust2024_LS12.csv`, `RSF_failure_MayAugust2024_LS13.csv`, `RSF_failure_MayAugust2024_LS6.csv`, `RSF_failure_MayAugust2024_LS7.csv`, `RSF_failure_MayAugust2024_LS8.csv` | 7 |
| `c301770790` | `RSF_failure_MayAugust2024_LS15.csv` | `RSF_failure_MayAugust2024_LS16.csv` | 2 |
| `63f08b9c98` | `RSF_failure_MayJune2025_LS18.csv` | `RSF_failure_MayJune2025_LS19.csv` | 2 |

---

## 2. Canonical Unique Landslide Events (Used for ML Training)

| Event Tag | Canonical CSV File | Actual Date | Modelled Date | Physical Velocity Spike ($T_{\text{fail}}$) | Pre-Failure Rows | Post-Failure Rows |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: |
| **LS3** | `RSF_failure_JuneJuly2019_LS3.csv` | 2019-07-02 | 2019-07-02 00:00 | `2019-07-02 00:00:00` | 720 | 96 |
| **LS10** | `RSF_failure_MayAugust2024_LS10.csv` | 2024-05-28 | 2024-05-28 00:00 | `2024-05-28 00:00:00` | 720 | 96 |
| **LS14** | `RSF_failure_MayAugust2024_LS14.csv` | 2024-05-30 | 2024-05-30 00:00 | `2024-05-30 00:00:00` | 720 | 96 |
| **LS15** | `RSF_failure_MayAugust2024_LS15.csv` | 2024-07-02 | 2024-07-02 00:00 | `2024-07-02 00:00:00` | 720 | 96 |
| **LS17** | `RSF_failure_MayAugust2024_LS17.csv` | 2024-08-28 | 2024-08-28 00:00 | `2024-08-28 00:00:00` | 720 | 96 |
| **LS9** | `RSF_failure_MayAugust2024_LS9.csv` | 2024-05-28 | 2024-05-28 00:00 | `2024-05-27 23:30:00` | 719 | 97 |
| **LS4** | `RSF_failure_MayJune2021_LS4.csv` | 2021-06-11 | 2021-06-11 00:00 | `2021-06-11 00:00:00` | 720 | 96 |
| **LS5** | `RSF_failure_MayJune2021_LS5.csv` | 2021-06-13 | 2021-06-13 00:00 | `2021-06-13 00:00:00` | 720 | 96 |
| **LS18** | `RSF_failure_MayJune2025_LS18.csv` | 2025-05-30 | 2025-05-30 00:00 | `2025-05-30 00:00:00` | 720 | 96 |
| **LS1** | `RSF_failure_Sep2016_LS1.csv` | 2016-09-17 | 2016-09-17 00:00 | `2016-09-17 00:00:00` | 720 | 96 |
| **LS2** | `RSF_failure_Sep2017_LS2.csv` | 2017-09-17 | 2017-09-17 00:00 | `2017-09-17 00:00:00` | 720 | 96 |

---

## 3. Data Integrity & Physical Parameters Verification

- **Sampling Interval**: Exactly 30.0 minutes (1800.0 seconds) across all 19 files.
- **Missing Values**: 0 NaN/Null values detected in any file.
- **Hydraulic Conductivities Evaluated**: 3 conductivity regimes present (`K = 1.7e-4`, `1.7e-3`, `1.7e-2` m/s).
- **Primary Simulation Base**: `K = 1.7e-04` m/s captures low-permeability saturated slope failure with pore-pressure buildup and runaway slip.
- **Static Friction Parameters**: $\mu_0 = 0.6$, $\sigma_0 = 30.25$ kPa, slope angle = 35°, failure depth = 2.0 m.

---

## 4. Failure Timestamp Verification

Each unique event displays a catastrophic velocity spike from stable creep ($v \approx 10^{-8}$ m/s) to dynamic runaway ($v > 10^7$ m/s):
- The runaway timestamp is derived consistently as the first observation where $v > 10^{-4}$ m/s and $\Delta v / v > 50\times$.
- In 10 of 11 unique events, this physical spike occurs at exactly `00:00:00` of the actual landslide failure date.
- In LS9, the velocity spike occurs at `23:30:00` on the eve of the failure date (a 30-minute precursor difference).
- All ground-truth early-warning labels are constructed relative to this verified physical failure timestamp $T_{\text{fail}}$.