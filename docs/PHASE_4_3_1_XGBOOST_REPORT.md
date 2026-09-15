# Phase 4.3.1 — XGBoost Landslide Susceptibility Experiment Report

**Project**: SIH26001 — AI-Based Early Warning and Landslide Risk Monitoring System in Northeast India (NER)  
**Experiment Date**: September 9, 2026  
**Model Architecture**: Extreme Gradient Boosting Classifier (`XGBClassifier` v3.4.1)  
**Dataset**: `India_dataset/India_dataset.gpkg` (Layer: `fit lr`, $N=124,553$)  
**Experiment Script**: [`ml/experiments/xgboost_train.py`](file:///Users/kshitijrenge/SIH26001/ml/experiments/xgboost_train.py)  
**Trained Model File**: [`ml/models/xgboost_landslide_model.pkl`](file:///Users/kshitijrenge/SIH26001/ml/models/xgboost_landslide_model.pkl)  
**Spatial Folds Artifact**: [`ml/models/spatial_folds.npy`](file:///Users/kshitijrenge/SIH26001/ml/models/spatial_folds.npy)  
**Metrics Output**: [`ml/outputs/xgboost_metrics.json`](file:///Users/kshitijrenge/SIH26001/ml/outputs/xgboost_metrics.json)  
**Feature Importance Output**: [`ml/outputs/xgboost_feature_importance.json`](file:///Users/kshitijrenge/SIH26001/ml/outputs/xgboost_feature_importance.json)  
**Automated Test Suite**: [`tests/test_phase431_xgboost.py`](file:///Users/kshitijrenge/SIH26001/tests/test_phase431_xgboost.py)

---

## 1. Executive Summary & Core Experimental Findings

This experiment evaluated an **XGBoost gradient-boosted decision tree classifier** against the Phase 4.3 Random Forest model and the audited Logistic Regression spatial baseline under **identical 5-fold spatial block cross-validation**.

### Benchmark Comparison Scoreboard:

| Evaluation Metric | XGBoost Experiment (Phase 4.3.1) | Random Forest (Phase 4.3) | Logistic Regression Spatial Baseline | Outcome vs Benchmarks |
| :--- | :---: | :---: | :---: | :--- |
| **Out-of-Fold ROC-AUC** | **0.7424** | **0.7600** | **0.7884** | **Failed to beat RF (-0.0176)**<br>**Failed to beat LR (-0.0460)** |
| **PR-AUC (Avg Precision)** | **0.0636** | **0.0694** | Not reported in baseline | RF remains higher (+0.0058) |
| **Brier Score** | **0.1000** | **0.0261** | Not reported in baseline | RF has superior calibration |
| **Optimal F1 Threshold** | $\tau = \mathbf{0.6629}$ | $\tau = 0.1500$ | — | Shifted due to `scale_pos_weight` |
| **Precision (at Optimal F1)** | **0.0808** (8.08%) | **0.0883** (8.83%) | — | RF is slightly higher |
| **Recall (at Optimal F1)** | **0.2050** (20.50%) | **0.2736** (27.36%) | — | RF captures more landslides |
| **F1 Score (at Optimal F1)** | **0.1159** | **0.1335** | — | RF achieves higher F1 |

> [!CAUTION]
> **Scientific Integrity & Empirical Conclusion**:
> 1. **Did XGBoost beat Random Forest (0.7600)?** **NO.** XGBoost achieved an out-of-fold ROC-AUC of **0.7424** ($\Delta = -0.0176$).
> 2. **Did XGBoost beat Logistic Regression (0.7884)?** **NO.** XGBoost achieved an out-of-fold ROC-AUC of **0.7424** ($\Delta = -0.0460$).
> 3. **Operational Decision**: The existing Phase 4.3 **Random Forest model (`ml/models/landslide_random_forest.pkl`) is retained as the active ML susceptibility model** in `POST /api/v1/ml/susceptibility`. XGBoost is archived as an experimental finding. The deterministic Risk Engine remains the authoritative source for real-time alerts.

---

## 2. Dataset & Target Definition

- **Container**: `India_dataset/India_dataset.gpkg`
- **Layer**: `fit lr`
- **Total Slope Units**: **124,553**
- **Coordinate Reference System**: EPSG:3857 (WGS 84 / Pseudo-Mercator)
- **Target Variable**: `y` (integer `{0, 1}`)
  - `y = 0` (Non-landslide slope units): **121,475 samples (97.529%)**
  - `y = 1` (Landslide-affected slope units): **3,078 samples (2.471%)**
  - **Class Imbalance Ratio**: **39.47 : 1**

---

## 3. Feature Inventory & Leakage Prevention

### 3.1 Features Used (Exact 33 Validated Covariates)
- **8 Continuous Topographic, Environmental & Seismic Covariates**:
  `Slope_mean`, `Rlf_mean`, `RnSum_mean`, `NDVI_mean`, `area`, `pga_mean`, `VCv_mean`, `HCv_mean`
- **9 Lithological Minority Proportions**:
  `litho_0`, `litho_1`, `litho_2`, `litho_3`, `litho_4`, `litho_5`, `litho_6`, `litho_7`, `litho_8`
- **16 Land Cover Minority Proportions**:
  `lcover_11`, `lcover_14`, `lcover_20`, `lcover_30`, `lcover_40`, `lcover_50`, `lcover_60`, `lcover_70`, `lcover_100`, `lcover_110`, `lcover_120`, `lcover_130`, `lcover_140`, `lcover_190`, `lcover_200`, `lcover_210`

### 3.2 Forbidden Data Leakage Features (Strictly Excluded)
- `SI` (Susceptibility Index): Output of existing baseline Logistic Regression model ($r=1.000$ logit correlation). Target leakage.
- `fid` & `ID`: Database surrogate index (1..124553). Memorization leakage.
- `geom`: Polygon geometry; centroids used exclusively to generate spatial folds, never used as tabular features.
- `lsd`: Landslide count in master covariate table. Label leakage.

---

## 4. Spatial Block Cross-Validation Methodology

To guarantee a scientifically fair comparison with Phase 4.3, we used the exact same 5 spatial blocks derived from polygon bounding box centroids via KMeans ($k=5$, `random_state=42`) and permanently serialized them to [`ml/models/spatial_folds.npy`](file:///Users/kshitijrenge/SIH26001/ml/models/spatial_folds.npy).

### Fold-Wise Performance Breakdown:

| Fold / Block | Validation Samples | Non-Landslide ($y=0$) | Landslide ($y=1$) | Pos % | XGBoost ROC-AUC | Random Forest ROC-AUC | Delta (XGB - RF) |
| :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Block 1** | 32,128 | 31,238 | 890 | 2.77% | **0.8063** | 0.7967 | **+0.0096** |
| **Block 2** | 26,122 | 25,659 | 463 | 1.77% | **0.7167** | 0.7135 | **+0.0032** |
| **Block 3** | 21,024 | 20,116 | 908 | 4.32% | **0.7210** | 0.7837 | **-0.0627** |
| **Block 4** | 24,128 | 23,487 | 641 | 2.66% | **0.7128** | 0.7184 | **-0.0056** |
| **Block 5** | 21,151 | 20,975 | 176 | 0.83% | **0.7218** | 0.7109 | **+0.0109** |
| **Overall OOF** | **124,553** | **121,475** | **3,078** | **2.47%** | **0.7424** | **0.7600** | **-0.0176** |

---

## 5. Exact XGBoost Configuration

The model was instantiated with the conservative baseline configuration specified in the protocol:

```python
xgb.XGBClassifier(
    n_estimators=300,
    max_depth=6,
    learning_rate=0.05,
    subsample=0.8,
    colsample_bytree=0.8,
    scale_pos_weight=39.47,
    random_state=42,
    n_jobs=-1,
    eval_metric="logloss",
    tree_method="hist",
)
```

- **Fit Times**: ~1.28s per fold; 1.43s for final full-dataset fit (10.04s total execution time).

---

## 6. Comprehensive Confusion Matrices

### 6.1 At Optimal F1 Threshold ($\tau = 0.6629$)
Due to `scale_pos_weight = 39.47`, predicted probabilities are shifted upward. The F1-maximizing threshold is $\tau = 0.6629$:

```
                   Actual Non-Landslide (0)     Actual Landslide (1)
Predicted (0)               114,292 (TN)                 2,447 (FN)
Predicted (1)                 7,183 (FP)                   631 (TP)
```
- **True Negatives (TN)**: 114,292
- **False Positives (FP)**: 7,183
- **False Negatives (FN)**: 2,447
- **True Positives (TP)**: 631
- **Precision**: $\frac{631}{631 + 7183} = \mathbf{0.0808}$ (8.08%)
- **Recall**: $\frac{631}{631 + 2447} = \mathbf{0.2050}$ (20.50%)
- **F1 Score**: $\mathbf{0.1159}$

### 6.2 At Standard Classification Threshold ($\tau = 0.5000$)
```
                   Actual Non-Landslide (0)     Actual Landslide (1)
Predicted (0)               105,459 (TN)                 1,940 (FN)
Predicted (1)                16,016 (FP)                 1,138 (TP)
```
- **Precision**: 6.63%
- **Recall**: 36.97%
- **F1 Score**: 0.1125

---

## 7. Feature Importance Analysis (XGBoost Gain & Split Weight)

| Rank | Feature Name | Gain Importance | Split Weight (Frequency) | Physical Role in Landslide Occurrence |
| :---: | :--- | :---: | :---: | :--- |
| **1** | `Rlf_mean` | **276.8911** | 1,410 | Topographic relief (elevation range). Primary driver of gravitational potential energy. |
| **2** | `Slope_mean` | **218.8329** | 1,175 | Slope steepness. Direct determinant of gravitational shear stress. |
| **3** | `area` | **197.5505** | 1,251 | Slope unit footprint area. Geometric exposure scaling factor. |
| **4** | `NDVI_mean` | **118.8303** | 1,353 | Vegetation canopy density and root reinforcement proxy. |
| **5** | `pga_mean` | **110.3955** | 714 | Seismic peak ground acceleration (ground shaking intensity). |
| **6** | `RnSum_mean` | **105.9662** | 1,792 | Annual monsoon rainfall sum. Hydrological pore-pressure trigger. |
| **7** | `litho_0` | **97.3320** | 30 | Lithological formation class 0. |
| **8** | `lcover_14` | **96.9036** | 147 | Rainfed cropland land use. |
| **9** | `litho_7` | **95.6546** | 41 | Lithological formation class 7. |
| **10** | `lcover_50` | **83.4364** | 283 | Tree cover broadleaved evergreen forest. |

*(Full 33-feature ranking serialized to [`ml/outputs/xgboost_feature_importance.json`](file:///Users/kshitijrenge/SIH26001/ml/outputs/xgboost_feature_importance.json)).*

### Inter-Model Feature Consensus:
Both Random Forest and XGBoost independently identified the same top 3 features with overwhelming consistency:
1. `Rlf_mean` (Topographic Relief)
2. `Slope_mean` (Slope Gradient)
3. `area` (Slope Unit Area)

---

## 8. Why Did XGBoost Underperform the Baseline Models?

A detailed scientific diagnosis of why XGBoost (0.7424) underperformed both Random Forest (0.7600) and Logistic Regression (0.7884):

1. **Spatial Domain Shift & Tree Axis-Splits**:
   - In spatial block validation, the model is trained on 4 mountain blocks and evaluated on a 5th unseen mountain block.
   - Decision trees make sharp orthogonal cuts in feature space. In Block 3 (where XGBoost dropped sharply to 0.7210 vs RF's 0.7837), the local rainfall-relief distribution differed from the training blocks. Gradient boosting prioritized fitting complex feature interactions within the training blocks, which failed to generalize to the held-out terrain.
2. **Bagging vs Boosting in Spatial Regimes**:
   - Random Forest uses bagging (bootstrap aggregation of 300 independent randomized trees), which acts as a strong variance-reduction smoother.
   - Logistic Regression fits a global monotonic hyperplane that extrapolates smoothly across regional terrain gradients without sharp boundaries.
3. **Probability Distortion from `scale_pos_weight`**:
   - In XGBoost, `scale_pos_weight = 39.47` aggressively scales the gradient for positive instances. While this improves recall, it heavily distorts predicted probabilities, resulting in a higher Brier score (**0.1000** for XGBoost vs **0.0261** for Random Forest).

---

## 9. Limitations & Governance Architecture

1. **Experimental Status**:
   - This XGBoost model is preserved as an experimental benchmark. It is **NOT deployed** to the live API or operational alert engine.
2. **Operational Source of Truth**:
   - The operational deterministic Risk Engine (`services/risk/risk_model.py`) remains the sole authority for real-time hazard warnings.
   - The production ML susceptibility endpoint (`POST /api/v1/ml/susceptibility`) continues to serve the superior Phase 4.3 **Random Forest model**.
