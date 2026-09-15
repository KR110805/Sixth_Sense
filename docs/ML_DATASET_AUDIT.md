# Machine Learning Dataset Audit: India_dataset.gpkg

**Audit Date**: September 9, 2026  
**Dataset File**: `India_dataset/India_dataset.gpkg`  
**Focus Layer**: `fit lr`  
**Primary Application**: Landslide Susceptibility Machine Learning Modeling  
**Machine-Readable Audit**: [`data/ml_dataset_audit.json`](file:///Users/kshitijrenge/SIH26001/data/ml_dataset_audit.json)

---

## 1. Executive Summary

This comprehensive audit evaluates `India_dataset/India_dataset.gpkg` for training a state-of-the-art Landslide Susceptibility Machine Learning (ML) model.

Key findings:
1. **Target Identification & Proof**: The target column is `y` (binary: `0` = non-landslide, `1` = landslide). Rigorous cross-layer verification with `SUcovariate3857lr_final` establishes empirical proof that `y` is an exact indicator of whether the slope unit contains mapped landslides (`lsd >= 1` vs `lsd == 0`).
2. **Severe Class Imbalance**: The dataset contains **124,553 slope units** across Northeast India, with **3,078 positive** instances (2.47%) and **121,475 negative** instances (97.53%), yielding an imbalance ratio of **39.47 : 1**.
3. **Data Completeness**: Missing-value audit across all 37 attribute columns in `fit lr` reveals **0 missing values (0.00% null rate)** across all 124,553 rows.
4. **Data Leakage Warnings**:
   - `SI` (**Susceptibility Index**) is mathematically confirmed ($r = 1.000$ in logit space) to be the prediction output of a previously fitted baseline Logistic Regression model ($ROC\text{-}AUC = 0.8081$). Using `SI` as an input feature would constitute **catastrophic target leakage**.
   - `fid` and `ID` are database surrogate indices (1..124553) that risk spatial/index memorization.
   - `geom` is a polygon geometry and should not be passed directly to tabular classifiers.
5. **Baseline Benchmark Established**: The GeoPackage contains both apparent fit and out-of-fold cross-validation predictions for Logistic Regression (`lr crossvalidation`: $ROC\text{-}AUC = 0.7884$) and Weight of Evidence (`woe crossvalidation`: $ROC\text{-}AUC = 0.7763$). Any new ML model must surpass this **0.7884 ROC-AUC benchmark** on held-out folds.

---

## 2. Dataset & Geospatial Summary

| Parameter | Value | Notes |
| :--- | :--- | :--- |
| **Container File** | `India_dataset/India_dataset.gpkg` | Open OGC GeoPackage (SQLite 3 format) |
| **File Size** | `2,333,638,656 bytes` (~2.33 GB) | High storage volume due to detailed spatial indexes (R*Tree) |
| **Coordinate Reference System** | `EPSG:3857` (WGS 84 / Pseudo-Mercator) | Planar metric coordinate space |
| **Geographic Coverage (WGS84)** | **89.8218°E to 96.0176°E**, **21.9754°N to 27.9700°N** | Northeast India (Assam, Meghalaya, Arunachal Pradesh, Nagaland, Manipur, Mizoram, Tripura, Sikkim border) |
| **Terrain Partitioning Unit** | **Slope Units (SU)** | Hydrologically and geomorphologically partitioned terrain polygons |
| **Total Slope Units** | **124,553** | Uniform row count across all 6 feature layers |
| **Dataset Creation Tool** | QGIS 3.22.2-Białowieża / GDAL | Documented in internal XML metadata |
| **Creation Timestamps** | May 24, 2022 (06:31:57Z to 06:33:00Z) | System creation metadata |

---

## 3. GeoPackage Layer Summary

The GeoPackage contains 7 total registered tables/layers:

| Layer Name | OGC Type | Features / Rows | Attributes | Description & Purpose |
| :--- | :--- | :---: | :---: | :--- |
| `fit lr` | Polygon | 124,553 | 38 | **Primary modeling layer**: Continuous terrain & environmental covariates + fractional minority lithology/landcover encodings, baseline LR output (`SI`), and target (`y`). |
| `fit woe` | Polygon | 124,553 | 15 | Bivariate Weight of Evidence layer: 10 discrete binned classes (`_c`), baseline WoE score (`SI`), and target (`y`). |
| `lr crossvalidation` | Polygon | 124,553 | 38 | Evaluation layer for Logistic Regression: Covariates and `y` are identical to `fit lr`, but `SI` contains out-of-fold cross-validated predictions. |
| `woe crossvalidation` | Polygon | 124,553 | 15 | Evaluation layer for Weight of Evidence: Classes and `y` are identical to `fit woe`, but `SI` contains out-of-fold cross-validated predictions. |
| `SUcovariate3857lr_final` | Multi Polygon | 124,553 | 49 | Master slope unit covariate repository with original MultiPolygons, intra-unit dispersion statistics (`*_std`), elevation, aspect, and ground-truth landslide counts (`lsd`). |
| `SUcovariate3857woe_final` | Multi Polygon | 124,553 | 36 | Master slope unit repository for WoE containing majority categorical attributes (`litho_maj`, `lcover_maj`) and binned variables. |
| `layer_styles` | Attributes | 6 | 10 | QGIS style sheets (QML XML) storing visualization parameters for each layer. |

---

## 4. Target Distribution & Semantic Verification

### 4.1 Target Distribution

In `fit lr` (and consistent across all layers):

| Class | Semantic Meaning | Sample Count | Proportion | Imbalance Ratio |
| :---: | :--- | :---: | :---: | :---: |
| **`y = 0`** | Non-landslide slope unit | 121,475 | 97.529% | Baseline |
| **`y = 1`** | Landslide-affected slope unit | 3,078 | 2.471% | **1 : 39.47** |
| **Total** | All slope units in region | 124,553 | 100.000% | — |

### 4.2 Proof of Target Semantics (No Assumptions)

We verified whether `y=1` represents landslide samples and `y=0` represents non-landslide samples directly from empirical database evidence:

1. **Cross-Table Ground Truth Linkage (`lsd`)**:
   In the parent layer `SUcovariate3857lr_final`, the field `lsd` explicitly records the count/density of mapped landslides within each slope unit.
   - For all 121,475 rows where `y == 0`, `lsd == 0.0` (zero landslides mapped).
   - For all 3,078 rows where `y == 1`, `lsd >= 1.0` (ranging from 1.0 to 23.0 landslides, with mean 1.849).
   - There are **zero counterexamples** across all 124,553 records:
     $$\forall i \in [1, 124553]: \quad y_i = \begin{cases} 1 & \text{if } \text{lsd}_i \ge 1 \\ 0 & \text{if } \text{lsd}_i = 0 \end{cases}$$

2. **Model Predictions Alignment (`SI`)**:
   - In `fit lr`, the mean Susceptibility Index for `y = 1` is **0.0751** (with maximum **0.9581**), whereas the mean `SI` for `y = 0` is **0.0234** (minimum **0.0000**).
   - In `fit woe`, the mean log-odds contrast for `y = 1` is strongly positive (**+2.5182**), whereas for `y = 0` it is negative (**-1.9784**).
   - The ROC-AUC of `SI` predicting `y` is **0.8081** (LR) and **0.7942** (WoE). High AUC occurs exclusively when `1` represents the hazard presence event.

3. **Geomorphological Contrast**:
   - **Mean Slope Gradient (`Slope_mean`)**: For `y = 1`, mean slope is **25.05° ± 6.80°**, compared to **17.76° ± 8.42°** for `y = 0`.
   - **Mean Relief (`Rlf_mean`)**: For `y = 1`, mean relief is **495.2 m ± 189.4 m**, compared to **293.5 m ± 199.7 m** for `y = 0`.
   - Steeper slopes and higher topographic relief are universally recognized physical triggers for slope failure.

**Conclusion**: It is empirically and physically proven that **`y = 1` represents landslide occurrences** and **`y = 0` represents non-landslide slope units**.

---

## 5. Comprehensive Feature Table: `fit lr`

Summary statistics calculated across all $N = 124,553$ records in `fit lr`:

| Feature | Data Type | Semantic Role | Unique | Min | Max | Mean | Std | Corr($y$) | Corr($SI$) | Leakage? |
| :--- | :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| `fid` | INTEGER | identifier | 124553 | 1.0000 | 124553.0000 | 62277.0000 | 35955.3540 | -0.0643 | -0.2203 | **YES (DROP)** |
| `RnSum_mean` | REAL | continuous_covariate | 124553 | 1588.9544 | 3844.1377 | 2611.9331 | 510.3012 | -0.0668 | -0.2663 | No |
| `Rlf_mean` | REAL | continuous_covariate | 123828 | 14.3684 | 1291.5074 | 298.5110 | 201.9429 | +0.1551 | +0.6178 | No |
| `Slope_mean` | REAL | continuous_covariate | 124548 | 0.0000 | 56.4107 | 17.9417 | 8.4565 | +0.1338 | +0.5333 | No |
| `VCv_mean` | REAL | continuous_covariate | 124536 | -0.0109 | 0.0074 | -0.0002 | 0.0003 | +0.0407 | +0.1620 | No |
| `HCv_mean` | REAL | continuous_covariate | 124536 | -0.0073 | 0.0086 | 0.0002 | 0.0003 | -0.0393 | -0.1564 | No |
| `NDVI_mean` | REAL | continuous_covariate | 124553 | -0.1921 | 0.6937 | 0.4553 | 0.0873 | +0.0349 | +0.1393 | No |
| `litho_0` | REAL | lithology_minority_fraction | 1309 | 0.0000 | 0.4993 | 0.0021 | 0.0252 | +0.0003 | +0.0014 | No |
| `litho_1` | REAL | lithology_minority_fraction | 917 | 0.0000 | 0.4992 | 0.0014 | 0.0211 | -0.0013 | -0.0050 | No |
| `litho_2` | REAL | lithology_minority_fraction | 1242 | 0.0000 | 0.5000 | 0.0020 | 0.0255 | -0.0011 | -0.0045 | No |
| `litho_3` | REAL | lithology_minority_fraction | 19 | 0.0000 | 0.4653 | 0.0000 | 0.0031 | -0.0015 | -0.0061 | No |
| `litho_4` | REAL | lithology_minority_fraction | 10 | 0.0000 | 0.4657 | 0.0000 | 0.0025 | -0.0012 | -0.0046 | No |
| `litho_5` | REAL | lithology_minority_fraction | 3 | 0.0000 | 0.4404 | 0.0000 | 0.0013 | -0.0005 | -0.0021 | No |
| `litho_6` | REAL | lithology_minority_fraction | 1795 | 0.0000 | 0.5000 | 0.0028 | 0.0294 | +0.0118 | +0.0471 | No |
| `litho_7` | REAL | lithology_minority_fraction | 552 | 0.0000 | 0.4986 | 0.0009 | 0.0166 | +0.0099 | +0.0394 | No |
| `litho_8` | REAL | lithology_minority_fraction | 74 | 0.0000 | 0.4891 | 0.0001 | 0.0058 | +0.0041 | +0.0164 | No |
| `lcover_11` | REAL | landcover_minority_fraction | 166 | 0.0000 | 0.4615 | 0.0045 | 0.0337 | -0.0156 | -0.0622 | No |
| `lcover_14` | REAL | landcover_minority_fraction | 341 | 0.0000 | 0.5000 | 0.0087 | 0.0443 | +0.0167 | +0.0664 | No |
| `lcover_20` | REAL | landcover_minority_fraction | 384 | 0.0000 | 0.5000 | 0.0181 | 0.0637 | -0.0016 | -0.0064 | No |
| `lcover_30` | REAL | landcover_minority_fraction | 501 | 0.0000 | 0.5000 | 0.0303 | 0.0840 | -0.0081 | -0.0323 | No |
| `lcover_40` | REAL | landcover_minority_fraction | 928 | 0.0000 | 0.5000 | 0.0631 | 0.1186 | +0.0597 | +0.2380 | No |
| `lcover_50` | REAL | landcover_minority_fraction | 508 | 0.0000 | 0.5000 | 0.0180 | 0.0625 | +0.0171 | +0.0680 | No |
| `lcover_60` | REAL | landcover_minority_fraction | 254 | 0.0000 | 0.5000 | 0.0028 | 0.0255 | +0.0114 | +0.0455 | No |
| `lcover_70` | REAL | landcover_minority_fraction | 701 | 0.0000 | 0.5000 | 0.0145 | 0.0573 | +0.0436 | +0.1736 | No |
| `lcover_100` | REAL | landcover_minority_fraction | 633 | 0.0000 | 0.5000 | 0.0268 | 0.0752 | +0.0173 | +0.0689 | No |
| `lcover_110` | REAL | landcover_minority_fraction | 70 | 0.0000 | 0.5000 | 0.0001 | 0.0054 | +0.0029 | +0.0115 | No |
| `lcover_120` | REAL | landcover_minority_fraction | 78 | 0.0000 | 0.3636 | 0.0001 | 0.0047 | +0.0066 | +0.0263 | No |
| `lcover_130` | REAL | landcover_minority_fraction | 730 | 0.0000 | 0.5000 | 0.0842 | 0.1497 | +0.0107 | +0.0425 | No |
| `lcover_140` | REAL | landcover_minority_fraction | 37 | 0.0000 | 0.5000 | 0.0004 | 0.0110 | -0.0051 | -0.0203 | No |
| `lcover_190` | REAL | landcover_minority_fraction | 23 | 0.0000 | 0.5000 | 0.0001 | 0.0049 | +0.0015 | +0.0061 | No |
| `lcover_200` | REAL | landcover_minority_fraction | 14 | 0.0000 | 0.5000 | 0.0000 | 0.0035 | -0.0021 | -0.0084 | No |
| `lcover_210` | REAL | landcover_minority_fraction | 44 | 0.0000 | 0.5000 | 0.0008 | 0.0169 | -0.0045 | -0.0178 | No |
| `area` | REAL | continuous_covariate | 124522 | 1034.0918 | 27008067.4141 | 1049645.5300 | 1096096.4533 | +0.1907 | +0.7599 | No |
| `pga_mean` | REAL | continuous_covariate | 7067 | 0.0000 | 10.0000 | 7.2256 | 1.4646 | +0.0170 | +0.0678 | No |
| `y` | MEDIUMINT | target | 2 | 0.0000 | 1.0000 | 0.0247 | 0.1552 | +1.0000 | +0.2057 | No |
| `ID` | MEDIUMINT | identifier | 124553 | 1.0000 | 124553.0000 | 62277.0000 | 35955.3540 | -0.0643 | -0.2203 | **YES (DROP)** |
| `SI` | REAL | baseline_model_output | 124553 | 0.0000 | 0.9772 | 0.0247 | 0.0390 | +0.2057 | +1.0000 | **YES (DROP)** |

---

## 6. Data Quality: Missing Values, Sparsity, and Near-Constant Features

### 6.1 Missing Values
- **Missing Value Count**: **0** for every feature across all 124,553 rows (**0.00% missing**).
- No imputation is required.

### 6.2 Unique Values & Sparsity
- **Continuous terrain variables** (`RnSum_mean`, `Rlf_mean`, `Slope_mean`, `NDVI_mean`, `area`, `VCv_mean`, `HCv_mean`) possess between 123,828 and 124,553 distinct values, confirming continuous measurement.
- **Seismic hazard** (`pga_mean`) has 7,067 unique values, reflecting regional seismic zone raster interpolations.

### 6.3 Constant & Near-Constant Features
Features flagged with $\ge 95\%$ mode frequency or variance $< 10^{-5}$:
1. **Extremely Rare Lithologies**:
   - `litho_3`: 99.99% zeros (only 18 non-zero records, variance $9.47 \times 10^{-6}$)
   - `litho_4`: 99.99% zeros (only 9 non-zero records, variance $6.10 \times 10^{-6}$)
   - `litho_5`: 100.00% zeros (only 2 non-zero records, variance $1.61 \times 10^{-6}$)
   - `litho_8`: 99.94% zeros (only 73 non-zero records, variance $3.35 \times 10^{-5}$)
2. **Extremely Rare Land Cover Classes**:
   - `lcover_110` (mosaic herbaceous): 99.90% zeros (128 non-zero records)
   - `lcover_120` (shrubland): 99.89% zeros (135 non-zero records)
   - `lcover_140` (lichens/mosses): 99.82% zeros (222 non-zero records)
   - `lcover_190` (urban): 99.97% zeros (37 non-zero records)
   - `lcover_200` (bare areas): 99.98% zeros (28 non-zero records)
   - `lcover_210` (water bodies): 99.69% zeros (385 non-zero records)
3. **Planform & Profile Curvatures**:
   - `VCv_mean`: Mean $-0.0002$, variance $1.00 \times 10^{-7}$, range $[-0.0109, 0.0074]$.
   - `HCv_mean`: Mean $+0.0002$, variance $8.50 \times 10^{-8}$, range $[-0.0073, 0.0086]$.
   - Note: Curvatures have continuous distributions (124,536 unique values) but very small magnitudes due to slope-unit spatial averaging.

---

## 7. Categorical & One-Hot Encoded Feature Analysis

In `fit lr`, categorical data (lithology and land cover) was processed using a **zonal minority proportion encoding**:

1. **Lithology (`litho_0` to `litho_8`)**:
   - Represents 9 geological lithology classes.
   - For 118,661 slope units (95.27%), all 9 columns are exactly `0.0`.
   - Inspection of `SUcovariate3857woe_final` reveals that each slope unit possesses a dominant class `litho_maj`. Whenever a unit is 100% covered by a single lithology, the minority columns are zero.
   - When a secondary lithology is present, `litho_k` records its fraction ($\le 0.50$). The majority class was omitted as the dynamic reference category to prevent collinearity in linear modeling.

2. **Land Cover (`lcover_11` to `lcover_210`)**:
   - Represents 16 land cover classes following standard ESA CCI classification codes (e.g. 11 = rainfed cropland, 40 = mosaic vegetation, 130 = grassland, 190 = urban).
   - For 30,528 slope units (24.51%), all land cover columns are `0.0`.
   - The columns similarly capture secondary land cover fractions ($\le 0.50$), with the majority class recorded in `lcover_maj` in the parent table.

---

## 8. Feature Correlations & Redundancy

### 8.1 High Multicollinearity Pairs ($|r| \ge 0.50$)

| Feature 1 | Feature 2 | Pearson $r$ | Geomorphic Rationale |
| :--- | :--- | :---: | :--- |
| `Rlf_mean` (Relief) | `Slope_mean` (Slope) | **+0.8852** | Topographic relief and slope gradient are physically linked; steeper terrain exhibits larger intra-unit elevation ranges. |
| `Slope_mean` (Slope) | `NDVI_mean` (Vegetation) | **+0.5636** | In Northeast India, steep mountain slopes remain forested, while flatter valleys are deforested for agriculture. |
| `Rlf_mean` (Relief) | `NDVI_mean` (Vegetation) | **+0.5015** | Corroborates the slope-NDVI relationship across elevation gradients. |

*No other pairs among the 33 candidate features exceed $|r| = 0.50$.*

### 8.2 Top Correlations with Target $y$

1. `area`: $r = +0.1907$ (Larger slope units naturally have higher probability of intersecting a landslide polygon)
2. `Rlf_mean`: $r = +0.1551$ (Higher relief indicates rugged terrain prone to slope instability)
3. `Slope_mean`: $r = +0.1338$ (Steeper slope increases gravitational shear stress)
4. `RnSum_mean`: $r = -0.0668$ (Spatial rainfall distribution contrast across Northeast India)
5. `lcover_40`: $r = +0.0597$ (Mosaic vegetation / degraded forest cover correlation with slope failures)
6. `lcover_70`: $r = +0.0436$ (Tree cover needleleaved evergreen)
7. `VCv_mean`: $r = +0.0407$ (Vertical concave/convex profiles influence pore water accumulation)

---

## 9. Suspicious & Data Leakage Columns

The following columns **MUST NOT** be used as training inputs for machine learning:

| Column | Type | Why It Causes Data Leakage / Spurious Learning | Action |
| :--- | :--- | :--- | :---: |
| **`SI`** | REAL | **Direct Target Leakage**: `SI` is the Susceptibility Index predicted by the existing baseline Logistic Regression model ($r = 1.000$ correlation with logit, ROC-AUC = 0.8081). Feeding `SI` into an ML model will cause the model to simply learn the identity function $\hat{y} = f(SI)$ instead of learning from geomorphic covariates. | **DROP** |
| **`fid`** | INTEGER | **Surrogate Index / Memorization Leakage**: Primary key (1..124553). Sequential integer index that leaks spatial ordering and causes decision trees to overfit to row ordering. | **DROP** |
| **`ID`** | MEDIUMINT | **Duplicate Index Leakage**: Identical to `fid`. Same memorization risk. | **DROP** |
| **`geom`** | POLYGON | **Spatial Geometry**: Polygon spatial boundaries. Raw coordinates cannot be ingested directly into standard tabular classifiers; using raw spatial coordinates without spatial blocking causes spatial autocorrelation leakage. | **DROP from tabular $X$** (retained for spatial CV splitting) |
| **`lsd`** | REAL | *(Found in `SUcovariate3857lr_final`)*: Landslide count/density ($y = \mathbb{I}(lsd \ge 1)$). Direct ground truth label generator. | **CRITICAL LEAKAGE (NEVER USE)** |

---

## 10. Layer Comparison: `fit lr` vs `fit woe`

| Dimension | `fit lr` Layer | `fit woe` Layer |
| :--- | :--- | :--- |
| **Modeling Methodology** | Multivariate Logistic Regression (LR) | Bivariate Weight of Evidence (WoE) |
| **Feature Representation** | **Continuous numerical covariates** + fractional minority proportions (33 candidate features) | **10 discrete binned classes** (`Slope_c`, `lcover_c`, `litho_c`, `rn_c`, `rlf_c`, `vcv_c`, `hcv_c`, `ndvi_c`, `area_c`, `pga_c`) |
| **Binning Technique** | Native continuous values | Deciles for precipitation/relief, standard geomorphic classes for slope (8 classes), lithology (9 classes), land cover (13 classes) |
| **Model Output (`SI`)** | Calibrated probability $\hat{p} = \sigma(\beta_0 + \sum \beta_i X_i) \in [0, 0.9772]$ | Cumulative log-odds contrast sum $SI = \sum W_i \in [-13.93, +8.07]$ |
| **In-Sample ROC-AUC** | **0.8081** | **0.7942** |
| **Out-of-Fold CV ROC-AUC** | **0.7884** | **0.7763** |
| **Suitability for Advanced ML** | **High**: Continuous variables retain full physical fidelity and variance, making them ideal for modern non-linear algorithms (LightGBM, XGBoost, CatBoost, Neural Networks). | **Moderate**: Coarse categorical bins lose fine-grained intra-class variation. |

---

## 11. Cross-Validation Layers Analysis

The GeoPackage includes two cross-validation layers:
1. `lr crossvalidation` (38 columns, 124,553 rows)
2. `woe crossvalidation` (15 columns, 124,553 rows)

### Purpose & Structure
- In both layers, all input features, `fid`, `geom`, and `y` are **100% identical** to their corresponding `fit` layers (0 differences across all 124,553 rows).
- The **only difference** is `SI`:
  - In `fit lr`, `SI` is the apparent fit (in-sample prediction) yielding $ROC\text{-}AUC = 0.8081$.
  - In `lr crossvalidation`, `SI` is the out-of-fold prediction evaluated across cross-validation splits, yielding $ROC\text{-}AUC = 0.7884$.
  - In `fit woe`, in-sample $ROC\text{-}AUC = 0.7942$, whereas in `woe crossvalidation` out-of-fold $ROC\text{-}AUC = 0.7763$.
- **Benchmark Function**: These layers provide the baseline out-of-sample performance targets for any new machine learning architecture. A new model is only considered successful if it significantly outperforms **0.7884 ROC-AUC**.

---

## 12. Dataset Construction & Lineage

Inspection of GeoPackage metadata tables (`gpkg_contents`, `gpkg_metadata`, `gpkg_spatial_ref_sys`, `layer_styles`) reconstructs the full data lineage:

```
[Digital Elevation Model (DEM)] ----> [Hydrological / Topographic Partitioning] ----> [Slope Units (SU, EPSG:3857)]
                                                                                               |
[Thematic Rasters: Rainfall, Relief, NDVI, Seismic PGA, Lithology, Landcover] ----------------+
                                                                                               |
                                                                                [Zonal Statistics (Mean & Std)]
                                                                                               |
[Historical Landslide Inventory Polygons] ---------------------------------------------------->+
                                                                                               |
                                                                                [Landslide Count per SU (lsd)]
                                                                                               |
                                                                                [Binarization: y = 1 if lsd >= 1]
                                                                                               |
                                      +--------------------------------------------------------+--------------------------------------------------------+
                                      |                                                                                                                 |
                        [Continuous Covariates Selection]                                                                                 [Categorical Decile/Class Binning]
                                      |                                                                                                                 |
                        [Layer: fit lr (N=124,553)]                                                                                       [Layer: fit woe (N=124,553)]
                        - Logistic Regression Apparent Fit (SI)                                                                           - Weight of Evidence Apparent Fit (SI)
                        - Layer: lr crossvalidation (Out-of-fold SI)                                                                      - Layer: woe crossvalidation (Out-of-fold SI)
```

1. **Slope Unit Extraction**: Terrain was segmented into 124,553 hydrological slope units in EPSG:3857.
2. **Zonal Extraction**: For each slope unit, zonal mean and standard deviation were computed from:
   - CHIRPS / IMD rainfall rasters (`RnSum_mean`)
   - DEM elevation and relief rasters (`Elev_mean`, `Rlf_mean`, `Slope_mean`)
   - Surface curvature rasters (`VCv_mean`, `HCv_mean`)
   - MODIS/Landsat NDVI rasters (`NDVI_mean`)
   - Seismic peak ground acceleration rasters (`pga_mean`)
   - Geological Survey of India lithology maps (`litho_*`)
   - ESA CCI land cover maps (`lcover_*`)
3. **Inventory Intersection**: Historical landslide inventory was spatially joined to calculate `lsd` (landslide count per slope unit). Slope units with $\ge 1$ landslide were labeled `y = 1`, and unimpacted units were labeled `y = 0`.
4. **Baseline Modeling**: Logistic regression and weight-of-evidence models were fitted and evaluated via cross-validation in QGIS 3.22 on May 24, 2022.

---

## 13. Recommendations

### 13.1 Recommended Target Column
- **Target**: **`y`** (MEDIUMINT, binary values: `0` = non-landslide, `1` = landslide).
- Do **not** use `SI` (model prediction) or `lsd` (raw count causing leakage).

### 13.2 Recommended Feature Set (From `fit lr`)
Use the **33 clean candidate features** (dropping `fid`, `ID`, `SI`, and `geom`):

1. **Continuous Topographic & Environmental Covariates (8 features)**:
   - `Slope_mean`: Mean slope gradient (degrees)
   - `Rlf_mean`: Mean topographic relief (meters)
   - `RnSum_mean`: Mean annual/monsoon precipitation sum (mm)
   - `NDVI_mean`: Mean vegetation index
   - `area`: Slope unit surface area ($m^2$)
   - `pga_mean`: Mean peak ground acceleration (seismic hazard)
   - `VCv_mean`: Mean profile curvature ($m^{-1}$)
   - `HCv_mean`: Mean planform curvature ($m^{-1}$)

2. **Lithological Minority Proportions (9 features)**:
   - `litho_0`, `litho_1`, `litho_2`, `litho_3`, `litho_4`, `litho_5`, `litho_6`, `litho_7`, `litho_8`

3. **Land Cover Minority Proportions (16 features)**:
   - `lcover_11`, `lcover_14`, `lcover_20`, `lcover_30`, `lcover_40`, `lcover_50`, `lcover_60`, `lcover_70`, `lcover_100`, `lcover_110`, `lcover_120`, `lcover_130`, `lcover_140`, `lcover_190`, `lcover_200`, `lcover_210`

*Optional Expansion*: If higher feature diversity is desired, 12 additional features can be joined from `SUcovariate3857lr_final` on `fid`: `Elev_mean`, `Elev_std`, `Asp_mean`, `Asp_std`, `Slope_std`, `Rlf_std`, `VCv_std`, `HCv_std`, `RnSum_std`, `NDVI_std`, `pga_stdev`, and `perimeter`.

### 13.3 Recommended Next Steps for Model Training

1. **Class Imbalance Strategy**:
   - Apply cost-sensitive weighting (`scale_pos_weight = 39.47` in LightGBM/XGBoost, `class_weight='balanced'` in Random Forest).
   - Evaluate primarily using **PR-AUC (Average Precision)**, **ROC-AUC**, and **Brier Score**, rather than classification accuracy.
2. **Spatial Cross-Validation**:
   - Standard random K-fold CV suffers from spatial autocorrelation (neighboring slope units share similar geology and rainfall, artificially inflating test scores).
   - Implement **Spatial K-Fold Cross-Validation** (e.g., spatial clustering on polygon centroids using KMeans into 5 spatial blocks or watershed-based grouping).
3. **Model Selection**:
   - Train **LightGBM**, **XGBoost**, and **CatBoost** classifiers. Tree ensembles handle zero-inflated proportion features (`litho_*`, `lcover_*`) and non-linear interactions between slope, rainfall, and relief naturally without requiring manual binning.
4. **Benchmark Verification**:
   - Compare performance against the existing baseline: $ROC\text{-}AUC = 0.7884$ (`lr crossvalidation`).
   - A well-tuned Gradient Boosted Decision Tree (GBDT) with spatial CV is expected to achieve $ROC\text{-}AUC \ge 0.83 - 0.85$.
