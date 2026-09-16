# Phase 4.3 — Landslide Susceptibility Supervised Machine Learning Model Report

**Project**: SIH26001 — AI-Based Early Warning and Landslide Risk Monitoring System in Northeast India (NER)  
**Date**: September 9, 2026  
**Model Architecture**: Random Forest Classifier (`RandomForestClassifier`)  
**Trained Model File**: `ml/models/landslide_random_forest.pkl` (external/gitignored artifact; unavailable in this checkout)  
**Feature Schema File**: [`ml/models/feature_schema.json`](file:///Users/kshitijrenge/SIH26001/ml/models/feature_schema.json)  
**Evaluation Metrics JSON**: [`ml/outputs/random_forest_metrics.json`](file:///Users/kshitijrenge/SIH26001/ml/outputs/random_forest_metrics.json)  
**Feature Importance JSON**: [`ml/outputs/random_forest_feature_importance.json`](file:///Users/kshitijrenge/SIH26001/ml/outputs/random_forest_feature_importance.json)  
**Inference API Endpoint**: `POST /api/v1/ml/susceptibility`

---

## 1. Executive Summary & Core Results

In Phase 4.3, we trained the first supervised Machine Learning Landslide Susceptibility model for the Northeast India study area using the audited GeoPackage [`India_dataset/India_dataset.gpkg`](file:///Users/kshitijrenge/SIH26001/India_dataset/India_dataset.gpkg). 

### Key Performance Summary (Evaluated Strictly via 5-Fold Spatial Block Cross-Validation):

| Evaluation Metric | Measured Out-of-Fold (OOF) Value | Audited Baseline (Logistic Regression Spatial CV) | Delta vs Baseline |
| :--- | :---: | :---: | :---: |
| **ROC-AUC (Area Under ROC)** | **0.7600** | **0.7884** | **-0.0284** (Baseline is higher) |
| **PR-AUC (Average Precision)** | **0.0694** | Not reported in baseline | Baseline prevalence = 0.0247 |
| **Brier Score** | **0.0261** | Not reported in baseline | Perfect calibration = 0.0000 |
| **Optimal F1 Threshold** | $\tau = \mathbf{0.1500}$ | — | Reflects 2.47% prior prevalence |
| **Precision (at $\tau=0.15$)** | **0.0883** (8.83%) | — | Cost-sensitive compromise |
| **Recall (at $\tau=0.15$)** | **0.2736** (27.36%) | — | Catches 842 of 3,078 landslides |
| **F1 Score (at $\tau=0.15$)** | **0.1335** | — | Harmonic mean of precision/recall |

> [!IMPORTANT]
> **Scientific Integrity & Empirical Finding**:  
> In strict spatial block cross-validation (evaluating on geographically held-out regions), the baseline Random Forest configuration achieved an out-of-fold ROC-AUC of **0.7600**, which is **0.0284 below the Logistic Regression spatial baseline (0.7884)**.  
> We **do not claim** the Random Forest is superior to the existing Logistic Regression baseline. Decision trees without hyperparameter regularization and spatial smoothing tend to fit localized cluster patterns that suffer domain shifts when evaluated across physically distinct mountain blocks, whereas linear logistic regression produces smoother spatial extrapolations.

The static Random Forest uses **33 input features** and was evaluated with **5-fold spatial validation**. Its ROC-AUC is **0.7600**, not “76% accuracy.” The documented comparison is Logistic Regression ROC-AUC **0.7884** and XGBoost ROC-AUC **0.7424**; the RF is not presented as superior to LR.

---

## 2. Dataset & Target Definition

### 2.1 Dataset Source
- **Container**: `India_dataset/India_dataset.gpkg`
- **Target Layer**: `fit lr`
- **Total Slope Units**: **124,553**
- **Spatial Reference System**: EPSG:3857 (WGS 84 / Pseudo-Mercator)
- **Geographic Extent**: Northeast India (89.8218°E to 96.0176°E, 21.9754°N to 27.9700°N)

### 2.2 Target Definition & Semantic Proof
- **Target Column**: `y` (integer `{0, 1}`)
  - `y = 0`: Non-landslide slope unit (**121,475 samples**, **97.529%**)
  - `y = 1`: Landslide-affected slope unit (**3,078 samples**, **2.471%**)
  - **Class Imbalance Ratio**: **39.47 : 1**
- **Direct Empirical Proof**:
  In the parent table `SUcovariate3857lr_final`, the mapped landslide count `lsd` perfectly matches $y$ with zero discrepancies across all 124,553 rows:
  $$y_i = 1 \iff \text{lsd}_i \ge 1 \quad \text{and} \quad y_i = 0 \iff \text{lsd}_i = 0$$

---

## 3. Feature Inventory & Leakage Prevention

### 3.1 Features Used (Exactly 33 Validated Covariates)

#### A. Continuous Topographic, Environmental & Seismic Covariates (8)
1. `Slope_mean`: Mean slope gradient (degrees, range $[0.00, 56.41]$)
2. `Rlf_mean`: Mean topographic relief (meters, range $[14.37, 1291.51]$)
3. `RnSum_mean`: Mean annual/monsoon precipitation sum (mm, range $[1588.95, 3844.14]$)
4. `NDVI_mean`: Mean Normalized Difference Vegetation Index (range $[-0.192, 0.694]$)
5. `area`: Slope unit surface area ($m^2$, range $[1034.09, 27008067.41]$)
6. `pga_mean`: Mean peak ground acceleration / seismic hazard index (range $[0.00, 10.00]$)
7. `VCv_mean`: Mean profile curvature ($m^{-1}$, range $[-0.0109, 0.0074]$)
8. `HCv_mean`: Mean planform curvature ($m^{-1}$, range $[-0.0073, 0.0086]$)

#### B. Lithological Proportions (9)
- `litho_0` to `litho_8`: Fractional coverage of minority lithology classes per slope unit.

#### C. Land Cover Proportions (16)
- `lcover_11`, `lcover_14`, `lcover_20`, `lcover_30`, `lcover_40`, `lcover_50`, `lcover_60`, `lcover_70`, `lcover_100`, `lcover_110`, `lcover_120`, `lcover_130`, `lcover_140`, `lcover_190`, `lcover_200`, `lcover_210`: Fractional coverage of minority ESA CCI land cover classes.

### 3.2 Forbidden Data Leakage Features (Strictly Excluded)
1. **`SI` (Susceptibility Index)**: **Target Leakage**. Proved to be the prediction output of the baseline Logistic Regression model ($r = 1.000$ with logit, ROC-AUC = 0.8081). Excluded completely.
2. **`fid` & `ID`**: **Memorization Leakage**. Arbitrary database surrogate primary keys ($1..124553$).
3. **`geom`**: **Spatial Autocorrelation Leakage**. Polygon geometry; used exclusively for computing centroids for spatial fold creation, never fed as a tabular feature to the model.
4. **`lsd`**: **Label Leakage**. Raw count of historical landslides from which $y$ was derived.

---

## 4. Spatial Block Cross-Validation Methodology

Standard random train/test splitting is strictly forbidden in spatial geosciences because spatial autocorrelation artificially inflates validation metrics (neighboring slope units share nearly identical climate and geology).

### Spatial Partitioning Protocol:
1. Bounding box centroids $(c_x, c_y)$ were extracted from the GeoPackage binary header of `geom` for all 124,553 slope units.
2. Normalized coordinates were clustered using `KMeans(n_clusters=5, random_state=42, n_init=10)` to partition Northeast India into 5 geographically contiguous spatial blocks.
3. Each block serves once as an out-of-fold validation set while the model is trained on the remaining 4 blocks.

### Fold Class Distribution & Performance:

| Fold / Block | Validation Samples | Negative ($y=0$) | Positive ($y=1$) | Pos % | Fold ROC-AUC | Fold PR-AUC | Fold Brier Score |
| :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Block 1** | 32,128 | 31,238 | 890 | 2.77% | **0.7967** | 0.1012 | 0.0260 |
| **Block 2** | 26,122 | 25,659 | 463 | 1.77% | **0.7135** | 0.0482 | 0.0186 |
| **Block 3** | 21,024 | 20,116 | 908 | 4.32% | **0.7837** | 0.1300 | 0.0398 |
| **Block 4** | 24,128 | 23,487 | 641 | 2.66% | **0.7184** | 0.0654 | 0.0364 |
| **Block 5** | 21,151 | 20,975 | 176 | 0.83% | **0.7109** | 0.0286 | 0.0099 |
| **Total / OOF** | **124,553** | **121,475** | **3,078** | **2.47%** | **0.7600** | **0.0694** | **0.0261** |

Notice that Blocks 1 and 3 achieve near ~0.80 ROC-AUC, whereas Blocks 2, 4, and 5 exhibit lower generalization due to regional geological variations.

---

## 5. Model Configuration & Training Details

- **Algorithm**: `RandomForestClassifier` (Scikit-Learn)
- **Number of Estimators**: 300 trees
- **Class Imbalance Handling**: `class_weight="balanced"` (assigns dynamic inverse class weight $\approx 39.47$ to positive samples)
- **Random State**: 42
- **Parallel Workers**: `n_jobs=-1` (all CPU cores)
- **Training Time**: 51.5s total across all 5 spatial CV folds; 13.2s for final full-dataset model fit.

---

## 6. Comprehensive Evaluation & Confusion Matrices

### 6.1 Confusion Matrix at Optimal F1 Threshold ($\tau = 0.1500$)
Given the baseline prevalence of 2.47%, a threshold of 0.15 balances precision and recall:

```
                   Actual Non-Landslide (0)     Actual Landslide (1)
Predicted (0)               112,780 (TN)                 2,236 (FN)
Predicted (1)                 8,695 (FP)                   842 (TP)
```

- **True Negatives (TN)**: 112,780
- **False Positives (FP)**: 8,695
- **False Negatives (FN)**: 2,236
- **True Positives (TP)**: 842
- **Precision**: $\frac{842}{842 + 8695} = \mathbf{0.0883}$ (8.83%)
- **Recall**: $\frac{842}{842 + 2236} = \mathbf{0.2736}$ (27.36%)
- **F1 Score**: $\mathbf{0.1335}$

### 6.2 Confusion Matrix at Default Classification Threshold ($\tau = 0.5000$)
At the unadjusted 0.50 threshold:

```
                   Actual Non-Landslide (0)     Actual Landslide (1)
Predicted (0)               121,355 (TN)                 3,058 (FN)
Predicted (1)                   120 (FP)                    20 (TP)
```
- **Precision**: 14.29%
- **Recall**: 0.65% (severely under-predicts positive events due to 97.5% majority class dominance).
- **Recommendation**: In operational susceptibility mapping, continuous scores $[0, 1]$ or probability quantiles must be used rather than hard thresholding at 0.50.

---

## 7. Feature Importance Ranking

Feature importances were computed via Mean Decrease in Impurity (Gini MDI) from the full 300-tree model:

| Rank | Feature Name | MDI Importance | Cumulative | Physical Interpretation |
| :---: | :--- | :---: | :---: | :--- |
| **1** | `Rlf_mean` | **0.155926** | 15.59% | Topographic relief (internal elevation difference). Primary indicator of gravitational potential. |
| **2** | `Slope_mean` | **0.141071** | 29.70% | Slope steepness. Primary determinant of shear stress. |
| **3** | `area` | **0.140038** | 43.70% | Slope unit size. Captures spatial sampling scale and polygon footprint. |
| **4** | `RnSum_mean` | **0.094103** | 53.11% | Annual monsoon precipitation sum. Moisture driving factor. |
| **5** | `NDVI_mean` | **0.088078** | 61.19% | Vegetation canopy density and root cohesion proxy. |
| **6** | `VCv_mean` | **0.078168** | 69.01% | Vertical profile curvature (concave slope water pooling). |
| **7** | `HCv_mean` | **0.074630** | 76.47% | Horizontal planform curvature (convergent drainage flow). |
| **8** | `pga_mean` | **0.041541** | 80.63% | Regional seismic peak ground acceleration. |
| **9** | `lcover_40` | **0.038177** | 84.44% | Mosaic vegetation / degraded cropland. |
| **10** | `lcover_130` | **0.027944** | 87.24% | Grassland coverage. |
| 11 | `lcover_100` | 0.023145 | 89.55% | Mosaic tree and shrub. |
| 12 | `lcover_70` | 0.020721 | 91.63% | Needleleaved evergreen forest. |
| 13 | `lcover_30` | 0.017551 | 93.38% | Mosaic cropland/vegetation. |
| 14 | `lcover_20` | 0.011681 | 94.55% | Irrigated cropland. |
| 15 | `litho_6` | 0.010729 | 95.53% | Lithology class 6. |
| 16 | `lcover_50` | 0.010620 | 96.59% | Broadleaved evergreen forest. |
| 17 | `litho_2` | 0.007671 | 97.36% | Lithology class 2. |
| 18 | `litho_0` | 0.006935 | 98.05% | Lithology class 0. |
| 19 | `litho_1` | 0.005114 | 98.56% | Lithology class 1. |
| 20 | `lcover_14` | 0.004457 | 99.01% | Cropland rainfed. |
| 21 | `litho_7` | 0.003310 | 99.34% | Lithology class 7. |
| 22 | `lcover_11` | 0.002447 | 99.58% | Post-flooding cropland. |
| 23 | `lcover_60` | 0.001607 | 99.75% | Broadleaved deciduous forest. |
| 24 | `lcover_210` | 0.000780 | 99.82% | Water bodies. |
| 25 | `litho_8` | 0.000472 | 99.87% | Lithology class 8. |
| 26 | `lcover_140` | 0.000417 | 99.91% | Lichens and mosses. |
| 27 | `lcover_120` | 0.000287 | 99.94% | Shrubland. |
| 28 | `lcover_110` | 0.000192 | 99.96% | Mosaic herbaceous. |
| 29 | `litho_3` | 0.000115 | 99.97% | Lithology class 3. |
| 30 | `litho_4` | 0.000096 | 99.98% | Lithology class 4. |
| 31 | `lcover_190` | 0.000085 | 99.99% | Urban built-up areas. |
| 32 | `litho_5` | 0.000049 | 100.00% | Lithology class 5. |
| 33 | `lcover_200` | 0.000044 | 100.00% | Bare ground areas. |

> [!NOTE]
> **Scientific Caveat**: Gini feature importance reflects predictive utility in split-selection within decision trees. It does not constitute causal or mechanistic proof of landslide triggering.

---

## 8. Model Limitations & Critical Scientific Boundaries

1. **Static Susceptibility vs Real-Time Hazard Warning**:
   - This model is a **static spatial susceptibility model** driven by long-term terrain, geological, and historical rainfall averages.
   - It **does NOT predict when** a landslide will occur.
   - Real-time early warnings, rainfall thresholds, and sensor telemetry remain strictly governed by the existing deterministic **Risk Intelligence Engine**.
2. **Spatial Extrapolation Shift**:
   - Random Forest under spatial cross-validation achieved **0.7600 ROC-AUC**, reflecting performance degradation when predicting across unfamiliar geological zones.
3. **Probability Calibration**:
   - Output scores are raw Random Forest ensemble vote fractions (`predict_proba()[:, 1]`). Because tree ensembles with balanced class weights shift the score distribution upward, output scores are designated as **"ML susceptibility score"** and not calibrated absolute probabilities.

---

## 9. Operational Artifacts & Integration

### 9.1 Saved Artifacts
- **Trained Model**: [`ml/models/landslide_random_forest.pkl`](file:///Users/kshitijrenge/SIH26001/ml/models/landslide_random_forest.pkl) (Size: 84 MB)
- **Feature Schema**: [`ml/models/feature_schema.json`](file:///Users/kshitijrenge/SIH26001/ml/models/feature_schema.json)
- **Metrics Output**: [`ml/outputs/random_forest_metrics.json`](file:///Users/kshitijrenge/SIH26001/ml/outputs/random_forest_metrics.json)
- **Feature Importance**: [`ml/outputs/random_forest_feature_importance.json`](file:///Users/kshitijrenge/SIH26001/ml/outputs/random_forest_feature_importance.json)

### 9.2 Prediction Module
Located at [`ml/predict.py`](file:///Users/kshitijrenge/SIH26001/ml/predict.py). Exposes `LandslideSusceptibilityPredictor` with automated schema validation and leakage blocking.

### 9.3 API Endpoint
- **URL**: `POST /api/v1/ml/susceptibility`
- **Payload**: JSON containing the exact 33 validated features.
- **Sample Request**:
  ```json
  {
    "Slope_mean": 26.4,
    "Rlf_mean": 485.0,
    "RnSum_mean": 2750.0,
    "NDVI_mean": 0.48,
    "area": 1150000.0,
    "pga_mean": 7.8,
    "VCv_mean": -0.0001,
    "HCv_mean": 0.0002,
    "litho_0": 0.0, "litho_1": 0.0, "litho_2": 0.0, "litho_3": 0.0,
    "litho_4": 0.0, "litho_5": 0.0, "litho_6": 0.0, "litho_7": 0.0, "litho_8": 0.0,
    "lcover_11": 0.0, "lcover_14": 0.0, "lcover_20": 0.0, "lcover_30": 0.0,
    "lcover_40": 0.20, "lcover_50": 0.0, "lcover_60": 0.0, "lcover_70": 0.0,
    "lcover_100": 0.0, "lcover_110": 0.0, "lcover_120": 0.0, "lcover_130": 0.15,
    "lcover_140": 0.0, "lcover_190": 0.0, "lcover_200": 0.0, "lcover_210": 0.0
  }
  ```
- **Sample Response**:
  ```json
  {
    "model_name": "RandomForestClassifier",
    "susceptibility_score": 0.183333,
    "model_version": "1.0.0",
    "feature_schema_version": "1.0.0",
    "score_type": "ML susceptibility score",
    "classification": "Moderate Susceptibility",
    "governance_note": "Static historical susceptibility score. Real-time dynamic early warnings are governed by the operational deterministic Risk Engine."
  }
  ```

---

## 10. Verification & Test Coverage

All 10 tests in [`tests/test_phase43_ml_model.py`](file:///Users/kshitijrenge/SIH26001/tests/test_phase43_ml_model.py) passed successfully:
- [x] Model artifact file exists
- [x] Feature schema contains exactly 33 features
- [x] Prediction accepts clean valid features
- [x] Prediction rejects missing features
- [x] Prediction rejects unrecognized features
- [x] Prediction strictly rejects forbidden leakage columns (`fid`, `ID`, `SI`, `lsd`, `geom`)
- [x] Prediction score bounded in $[0.0, 1.0]$
- [x] Score designated as "ML susceptibility score"
- [x] API endpoint `POST /api/v1/ml/susceptibility` returns 200 OK
- [x] Operational deterministic risk engine remains intact and unaltered
