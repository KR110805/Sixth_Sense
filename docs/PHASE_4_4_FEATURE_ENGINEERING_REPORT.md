# Phase 4.4 — Spatially Safe Feature Engineering Report

**Project**: SIH26001 — AI-Based Early Warning and Landslide Risk Monitoring System in NER  
**Dataset**: `India_dataset/India_dataset.gpkg` (`fit lr` layer)  
**Samples**: 124,553 slope units (3,078 landslide, 121,475 non-landslide)  
**Spatial CV**: 5 KMeans folds using `ml/models/spatial_folds.npy`  
**Random State**: 42 (all models)

---

## 1. What New Features Were Tested?

Five leakage-safe, physically interpretable derived features were added to the existing 33-feature set, creating a 38-feature augmented matrix:

| # | Derived Feature | Formula | Scientific Rationale |
| :---: | :--- | :--- | :--- |
| 34 | `log1p_area` | $\ln(1 + \text{area})$ | Compresses the heavy right tail of slope unit surface area ($0.001$–$33.4\text{ km}^2$). Mitigates the area exposure confounder ($r = +0.1907$ with $y$) identified in Phase 4.3.2. |
| 35 | `slope_squared` | $\text{Slope\_mean}^2$ | Captures nonlinear acceleration of susceptibility at steep angles (Mohr-Coulomb shear stress $\propto \tan(\theta)$). |
| 36 | `slope_x_ndvi` | $\text{Slope\_mean} \times \text{NDVI\_mean}$ | Steep deforested slopes lack root cohesion and canopy interception. NDVI has $\beta = -0.3773$ (protective) when slope is controlled. |
| 37 | `slope_x_rainfall` | $\text{Slope\_mean} \times \text{RnSum\_mean}$ | Monsoon rainfall on steep slopes increases pore-water pressure. Resolves the confusing negative $\beta = -0.1296$ of RnSum_mean alone (caused by the wet-but-flat Meghalaya Plateau). |
| 38 | `relief_x_slope` | $\text{Rlf\_mean} \times \text{Slope\_mean}$ | Combined gravitational potential energy proxy for deep-seated and shallow failure. |

### Derived Feature Statistics

| Feature | Min | Max | Mean | Std |
| :--- | :---: | :---: | :---: | :---: |
| `log1p_area` | 6.94 | 17.11 | 13.50 | 0.99 |
| `slope_squared` | 0.00 | 3,182.17 | 393.42 | 337.55 |
| `slope_x_ndvi` | -0.88 | 29.38 | 8.59 | 4.90 |
| `slope_x_rainfall` | 0.00 | 157,367 | 45,802 | 21,296 |
| `relief_x_slope` | 0.00 | 59,049 | 6,867 | 7,010 |

---

## 2. Were They Created Without Leakage?

**YES — Zero leakage by construction.**

All 5 derived features are **element-wise (pointwise) transformations**. Each sample's derived value depends **only on that sample's own original feature values**. No global statistics (mean, standard deviation, quantiles, or any parameters fitted from training data) are used in any transformation.

| Transformation Type | Leakage Risk | Assessment |
| :--- | :---: | :--- |
| $\ln(1 + x)$ | **Zero** | Depends only on the sample's own `area` value |
| $x^2$ | **Zero** | Depends only on the sample's own `Slope_mean` value |
| $x_1 \times x_2$ | **Zero** | Depends only on the sample's own feature values |

No normalization statistics, no target encoding, no grouped aggregation was used. The same transformation function applied identically to training and validation portions of every fold.

---

## 3. Did Spatial Performance Improve?

### Summary Comparison Table

| Model | Features | Mean Fold AUC | Pooled OOF AUC | PR-AUC | Brier | F1 |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **RF Baseline** | 33 | **0.7446** | **0.7600** | 0.0694 | **0.0261** | 0.1335 |
| **RF Engineered** | 38 | 0.7411 | 0.7525 | 0.0654 | 0.0264 | 0.1224 |
| **LR Baseline** | 33 | 0.7643 | 0.7891 | 0.1021 | 0.1881 | 0.1640 |
| **LR Engineered** | 38 | **0.7849** | **0.7977** | 0.1008 | 0.1926 | **0.1736** |

### Random Forest Result: **Feature engineering HURT performance**
- Mean Fold AUC: $0.7446 \to 0.7411$ ($\Delta = \mathbf{-0.0036}$)
- Pooled OOF AUC: $0.7600 \to 0.7525$ ($\Delta = \mathbf{-0.0075}$)

### Logistic Regression Result: **Feature engineering IMPROVED performance**
- Mean Fold AUC: $0.7643 \to 0.7849$ ($\Delta = \mathbf{+0.0206}$)
- Pooled OOF AUC: $0.7891 \to 0.7977$ ($\Delta = \mathbf{+0.0086}$)

---

## 4. Which Model Performed Best?

**Feature-Engineered Logistic Regression (38 features)** achieved the highest spatial generalization:

- **Mean Fold ROC-AUC: 0.7849** (best of all 4 configurations)
- **Pooled OOF ROC-AUC: 0.7977** (best of all 4 configurations)

This surpasses even the original `lr crossvalidation` benchmark from the GeoPackage ($0.7884$ pooled), which used different cross-validation folds.

---

## 5. Was Improvement Consistent Across Geographic Folds?

### Fold-Wise ROC-AUC Comparison

| Fold | RF Baseline | RF Engineered | $\Delta$ RF | LR Baseline | LR Engineered | $\Delta$ LR |
| :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **1** (Mizoram) | 0.7967 | 0.7809 | $\mathbf{-0.0158}$ | 0.8311 | 0.8390 | $\mathbf{+0.0079}$ |
| **2** (C. Assam) | 0.7135 | 0.7211 | $+0.0077$ | 0.7311 | 0.7678 | $\mathbf{+0.0367}$ |
| **3** (Upper Assam/Nagaland) | 0.7837 | 0.7702 | $\mathbf{-0.0135}$ | 0.8239 | 0.8312 | $\mathbf{+0.0073}$ |
| **4** (Manipur) | 0.7184 | 0.7233 | $+0.0049$ | 0.7521 | 0.7592 | $\mathbf{+0.0072}$ |
| **5** (Meghalaya Plateau) | 0.7109 | 0.7098 | $\mathbf{-0.0012}$ | 0.6836 | 0.7271 | $\mathbf{+0.0436}$ |
| **Mean** | **0.7446** | **0.7411** | $\mathbf{-0.0036}$ | **0.7643** | **0.7849** | $\mathbf{+0.0206}$ |

### Random Forest Consistency: **INCONSISTENT — REJECT**
- Improved in 2 folds (Fold 2: +0.0077, Fold 4: +0.0049)
- **Degraded in 3 folds** (Fold 1: -0.0158, Fold 3: -0.0135, Fold 5: -0.0012)
- The degradation in Fold 1 (largest fold, 32,128 samples) is substantial.
- Adding derived features diluted the tree splitting candidates with redundant correlated features, causing information fragmentation.

### Logistic Regression Consistency: **CONSISTENT — KEEP**
- **Improved in ALL 5 folds without exception**
- Largest gains were in the two hardest folds:
  - Fold 5 (Meghalaya Plateau, 0.83% prevalence): $+0.0436$ (6.4% relative improvement)
  - Fold 2 (Central Assam, 1.77% prevalence): $+0.0367$ (5.0% relative improvement)
- The interaction terms (`slope_x_rainfall`, `slope_x_ndvi`) allowed LR to capture physically meaningful nonlinear relationships that its purely additive linear equation could not express with the original 33 features alone.

---

## 6. Should We Keep These Features?

### For Random Forest: **REJECT**

The derived features **degraded** RF spatial generalization ($\Delta = -0.0036$ mean fold AUC). Random Forest already captures nonlinear interactions and log-scale splits through its recursive tree splitting, so adding pre-computed interaction terms and transforms does not provide new information but instead fragments the splitting process.

### For Logistic Regression: **KEEP**

The derived features **improved** LR spatial generalization **consistently across all 5 geographic folds** ($\Delta = +0.0206$ mean fold AUC). This is a meaningful improvement because:

1. The improvement is directionally consistent in **every single fold** (no cherry-picking).
2. The largest gains appeared in the **hardest folds** (Folds 2 and 5), where severe covariate shift causes baseline LR to struggle.
3. The new best mean fold AUC of **0.7849** is the highest achieved by any model configuration tested in this project.
4. The pooled OOF AUC of **0.7977** surpasses the original GeoPackage benchmark of $0.7884$.

> [!IMPORTANT]
> **KEEP Verdict for LR**: The 5 derived features should be retained as candidates for the Logistic Regression susceptibility model. They provide a scientifically interpretable, leakage-free improvement that generalizes across all geographic regions in Northeast India.

> [!WARNING]
> **REJECT Verdict for RF**: The 5 derived features should NOT be used with Random Forest. They degrade mean fold AUC by 0.0036 and pooled AUC by 0.0075.

---

## 7. Should We Proceed to Phase 5?

**YES**, with the following clear state:

### Current Best Model Configurations

| Model | Features | Mean Fold AUC | Pooled OOF AUC | Status |
| :--- | :---: | :---: | :---: | :--- |
| **LR Engineered 38-feat** | 38 | **0.7849** | **0.7977** | **Best spatial generalization** |
| LR Baseline 33-feat | 33 | 0.7643 | 0.7891 | Second best |
| RF Baseline 33-feat | 33 | 0.7446 | 0.7600 | Current production model |
| RF Engineered 38-feat | 38 | 0.7411 | 0.7525 | Rejected |
| XGBoost 33-feat | 33 | 0.7357 | 0.7424 | Rejected (Phase 4.3.1) |

### Rationale for Proceeding

1. With 2 days remaining, the system needs to be deployable and demonstrable.
2. The Feature-Engineered LR achieves the best spatial generalization (+0.0206 mean fold AUC over baseline LR).
3. The existing Random Forest model in the API works correctly and should remain as-is for production.
4. Phase 5 should focus on integration, deployment, and demonstration rather than further ML experimentation.

---

## Artifacts Created

| File | Description |
| :--- | :--- |
| [`ml/experiments/feature_engineering_experiment.py`](file:///Users/kshitijrenge/SIH26001/ml/experiments/feature_engineering_experiment.py) | Experiment script (self-contained, reproducible) |
| [`ml/outputs/feature_engineering_experiment.json`](file:///Users/kshitijrenge/SIH26001/ml/outputs/feature_engineering_experiment.json) | Complete experiment results with all metrics |
| [`docs/PHASE_4_4_FEATURE_ENGINEERING_REPORT.md`](file:///Users/kshitijrenge/SIH26001/docs/PHASE_4_4_FEATURE_ENGINEERING_REPORT.md) | This report |

### Artifacts NOT Modified

| File | Status |
| :--- | :--- |
| `ml/models/landslide_random_forest.pkl` | **Preserved** (256 MB, untouched) |
| `ml/models/xgboost_landslide_model.pkl` | **Preserved** (1.0 MB, untouched) |
| `ml/models/feature_schema.json` | **Preserved** (33 features, untouched) |
| `ml/models/spatial_folds.npy` | **Preserved** (124,553 entries, untouched) |
| `ml/outputs/random_forest_metrics.json` | **Preserved** (untouched) |
| `ml/outputs/xgboost_metrics.json` | **Preserved** (untouched) |
| `India_dataset/India_dataset.gpkg` | **Preserved** (read-only, untouched) |
| Backend API, Risk Engine | **Preserved** (zero modifications) |

---

## Final Verdict

| Model Architecture | Feature Set | Decision |
| :--- | :--- | :--- |
| **Logistic Regression** | **38 features (33 original + 5 derived)** | **KEEP** ✅ |
| Random Forest | 38 features (33 original + 5 derived) | **REJECT** ❌ |
| Random Forest | 33 original features | Keep as production model |
| XGBoost | 33 original features | Rejected in Phase 4.3.1 |
