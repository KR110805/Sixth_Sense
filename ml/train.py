"""
SIH26001 - Phase 4.3: Landslide Susceptibility ML Model Training Pipeline
Train, validate, and evaluate the supervised Random Forest landslide susceptibility
model using the audited India_dataset.gpkg (layer: 'fit lr').

Strict Scientific Invariants:
1. No data leakage: Excludes fid, ID, SI, lsd, and geom from features.
2. Spatial integrity: 5-fold spatial block cross-validation via polygon centroids.
3. Imbalance handling: Balanced class weights (class_weight='balanced', ~39.47:1).
4. Deterministic baseline comparison against lr crossvalidation (0.7884).
"""

import os
import sys
import json
import time
import pickle
import struct
import sqlite3
import numpy as np
from pathlib import Path
from sklearn.ensemble import RandomForestClassifier
from sklearn.cluster import KMeans
from sklearn.metrics import (
    roc_auc_score,
    average_precision_score,
    brier_score_loss,
    confusion_matrix,
    precision_score,
    recall_score,
    f1_score,
    roc_curve,
    precision_recall_curve,
)

# Root directory setup
REPO_ROOT = Path(__file__).resolve().parent.parent
DB_PATH = REPO_ROOT / "India_dataset" / "India_dataset.gpkg"
MODELS_DIR = REPO_ROOT / "ml" / "models"
OUTPUTS_DIR = REPO_ROOT / "ml" / "outputs"

MODELS_DIR.mkdir(parents=True, exist_ok=True)
OUTPUTS_DIR.mkdir(parents=True, exist_ok=True)

# 33 Approved Candidate Features (Strict Order)
FEATURE_NAMES = [
    # Continuous (8)
    "Slope_mean",
    "Rlf_mean",
    "RnSum_mean",
    "NDVI_mean",
    "area",
    "pga_mean",
    "VCv_mean",
    "HCv_mean",
    # Lithology Minority Proportions (9)
    "litho_0",
    "litho_1",
    "litho_2",
    "litho_3",
    "litho_4",
    "litho_5",
    "litho_6",
    "litho_7",
    "litho_8",
    # Land Cover Minority Proportions (16)
    "lcover_11",
    "lcover_14",
    "lcover_20",
    "lcover_30",
    "lcover_40",
    "lcover_50",
    "lcover_60",
    "lcover_70",
    "lcover_100",
    "lcover_110",
    "lcover_120",
    "lcover_130",
    "lcover_140",
    "lcover_190",
    "lcover_200",
    "lcover_210",
]

FORBIDDEN_FEATURES = {"fid", "ID", "SI", "lsd", "geom"}

# Verification that no forbidden features are included
assert not any(f in FORBIDDEN_FEATURES for f in FEATURE_NAMES), "Forbidden leakage feature detected!"
assert len(FEATURE_NAMES) == 33, f"Expected exactly 33 features, got {len(FEATURE_NAMES)}"


def extract_data(db_path: Path):
    """
    Extracts 33 candidate features, target y, and polygon centroids from 'fit lr' layer.
    """
    print(f"Connecting to {db_path} in read-only mode...")
    conn = sqlite3.connect(f"file:{db_path}?mode=ro", uri=True)
    cur = conn.cursor()

    # Query columns
    cols_query = ", ".join([f'"{c}"' for c in FEATURE_NAMES])
    query = f'SELECT {cols_query}, y, substr(geom, 1, 40) FROM "fit lr" ORDER BY fid ASC'
    rows = cur.execute(query).fetchall()
    conn.close()

    n_rows = len(rows)
    print(f"Extracted {n_rows} rows from 'fit lr'.")

    # Parse X, y, and centroids
    X = np.zeros((n_rows, len(FEATURE_NAMES)), dtype=np.float64)
    y = np.zeros(n_rows, dtype=np.int32)
    centroids = np.zeros((n_rows, 2), dtype=np.float64)

    for i, row in enumerate(rows):
        X[i, :] = row[: len(FEATURE_NAMES)]
        y[i] = int(row[len(FEATURE_NAMES)])
        header = row[len(FEATURE_NAMES) + 1]

        # Extract bounding box from GeoPackage envelope header
        flags = header[3]
        env_ind = (flags & 0b00001110) >> 1
        if env_ind == 1:
            min_x, max_x, min_y, max_y = struct.unpack("<dddd", header[8:40])
            centroids[i, 0] = (min_x + max_x) / 2.0
            centroids[i, 1] = (min_y + max_y) / 2.0
        else:
            raise ValueError(f"Unexpected GeoPackage envelope indicator {env_ind} at row {i}")

    return X, y, centroids


def validate_data(X: np.ndarray, y: np.ndarray):
    """
    Validates data integrity against the audit baseline.
    """
    print("\n" + "=" * 60)
    print("STEP 2: DATA VALIDATION REPORT")
    print("=" * 60)

    n_samples, n_features = X.shape
    print(f"Total Rows: {n_samples}")
    print(f"Total Features: {n_features}")

    # Expected values
    EXPECTED_TOTAL = 124553
    EXPECTED_Y0 = 121475
    EXPECTED_Y1 = 3078

    if n_samples != EXPECTED_TOTAL:
        raise ValueError(f"Row count mismatch! Expected {EXPECTED_TOTAL}, got {n_samples}")

    uniques, counts = np.unique(y, return_counts=True)
    class_dist = dict(zip(uniques.tolist(), counts.tolist()))
    print(f"Class Distribution: {class_dist}")

    if set(uniques) != {0, 1}:
        raise ValueError(f"Target contains invalid classes: {uniques}")

    if class_dist.get(0) != EXPECTED_Y0 or class_dist.get(1) != EXPECTED_Y1:
        raise ValueError(
            f"Class count mismatch! Expected y=0: {EXPECTED_Y0}, y=1: {EXPECTED_Y1}. Got {class_dist}"
        )

    # Missing / NaN check
    nan_count = np.isnan(X).sum()
    print(f"Missing Values (NaN): {nan_count}")
    if nan_count != 0:
        raise ValueError(f"Dataset contains {nan_count} NaN values!")

    # Infinite check
    inf_count = np.isinf(X).sum()
    print(f"Infinite Values: {inf_count}")
    if inf_count != 0:
        raise ValueError(f"Dataset contains {inf_count} infinite values!")

    # Duplicate rows check
    # Check on unique continuous sub-features to avoid memory blowout
    n_unique_slope = len(np.unique(X[:, 0]))
    print(f"Unique values in Slope_mean: {n_unique_slope} / {n_samples}")

    # Feature ranges check
    for idx, name in enumerate(FEATURE_NAMES):
        col_min = float(np.min(X[:, idx]))
        col_max = float(np.max(X[:, idx]))
        col_mean = float(np.mean(X[:, idx]))
        print(f"  [{idx:02d}] {name:15s}: Min={col_min:10.4f} | Max={col_max:10.4f} | Mean={col_mean:10.4f}")

    print("Data validation PASSED with zero anomalies.")
    print("=" * 60 + "\n")


def create_spatial_folds(centroids: np.ndarray, y: np.ndarray, n_folds: int = 5):
    """
    Creates 5 spatial blocks using polygon centroids via KMeans.
    Ensures spatial isolation between train and validation folds.
    """
    print("STEP 3: SPATIAL BLOCK CROSS-VALIDATION CREATION")
    coords_norm = (centroids - centroids.mean(axis=0)) / centroids.std(axis=0)

    kmeans = KMeans(n_clusters=n_folds, random_state=42, n_init=10)
    fold_labels = kmeans.fit_predict(coords_norm)

    print(f"Spatial clustering created {n_folds} spatial blocks.")
    for f in range(n_folds):
        idx = (fold_labels == f)
        n_tot = int(np.sum(idx))
        n_pos = int(np.sum((y == 1) & idx))
        n_neg = int(np.sum((y == 0) & idx))
        pct_pos = (n_pos / n_tot) * 100.0
        print(f"  Block {f+1}: Total={n_tot:6d} | y=0: {n_neg:6d} | y=1: {n_pos:5d} ({pct_pos:.2f}%)")
        if n_pos == 0 or n_neg == 0:
            raise ValueError(f"Spatial fold {f+1} lacks representation for one of the classes!")

    return fold_labels


def train_and_evaluate(X: np.ndarray, y: np.ndarray, fold_labels: np.ndarray, n_folds: int = 5):
    """
    Runs spatial cross-validation, evaluates out-of-fold predictions,
    and trains the final model on the full dataset.
    """
    print("\n" + "=" * 60)
    print("STEP 4 & 5: RANDOM FOREST TRAINING & SPATIAL CV EVALUATION")
    print("=" * 60)

    oof_preds = np.zeros(len(y), dtype=np.float64)
    fold_metrics = []

    for f in range(n_folds):
        val_mask = (fold_labels == f)
        train_mask = ~val_mask

        X_train, y_train = X[train_mask], y[train_mask]
        X_val, y_val = X[val_mask], y[val_mask]

        print(f"\n--- Training Spatial Fold {f+1} / {n_folds} ---")
        print(f"  Train: {len(y_train)} samples (y=1: {np.sum(y_train==1)})")
        print(f"  Val:   {len(y_val)} samples (y=1: {np.sum(y_val==1)})")

        rf_fold = RandomForestClassifier(
            n_estimators=300,
            class_weight="balanced",
            random_state=42,
            n_jobs=-1,
        )

        t0 = time.time()
        rf_fold.fit(X_train, y_train)
        t_fit = time.time() - t0

        # Predict probability for positive class
        val_probs = rf_fold.predict_proba(X_val)[:, 1]
        oof_preds[val_mask] = val_probs

        fold_auc = roc_auc_score(y_val, val_probs)
        fold_prauc = average_precision_score(y_val, val_probs)
        fold_brier = brier_score_loss(y_val, val_probs)

        print(f"  Fold {f+1} Fit Time: {t_fit:.2f}s | ROC-AUC: {fold_auc:.4f} | PR-AUC: {fold_prauc:.4f} | Brier: {fold_brier:.4f}")

        fold_metrics.append({
            "fold": f + 1,
            "val_samples": int(len(y_val)),
            "val_positive": int(np.sum(y_val == 1)),
            "roc_auc": float(fold_auc),
            "pr_auc": float(fold_prauc),
            "brier_score": float(fold_brier),
        })

    # Overall Out-Of-Fold Evaluation
    oof_auc = roc_auc_score(y, oof_preds)
    oof_prauc = average_precision_score(y, oof_preds)
    oof_brier = brier_score_loss(y, oof_preds)

    # Determine threshold maximizing F1 score
    precisions, recalls, thresholds = precision_recall_curve(y, oof_preds)
    f1_scores = 2 * (precisions * recalls) / (precisions + recalls + 1e-10)
    best_idx = np.argmax(f1_scores)
    best_threshold = float(thresholds[min(best_idx, len(thresholds) - 1)])
    best_f1 = float(f1_scores[best_idx])

    # Evaluate at best F1 threshold and at standard 0.50 threshold
    for thresh, label in [(best_threshold, f"Optimal F1 (thresh={best_threshold:.4f})"), (0.50, "Default (thresh=0.5000)")]:
        binary_preds = (oof_preds >= thresh).astype(int)
        cm = confusion_matrix(y, binary_preds)
        prec = precision_score(y, binary_preds, zero_division=0)
        rec = recall_score(y, binary_preds, zero_division=0)
        f1 = f1_score(y, binary_preds, zero_division=0)

        print(f"\n=== Overall Metrics at {label} ===")
        print(f"  Confusion Matrix:")
        print(f"    TN: {cm[0, 0]:6d} | FP: {cm[0, 1]:6d}")
        print(f"    FN: {cm[1, 0]:6d} | TP: {cm[1, 1]:6d}")
        print(f"  Precision: {prec:.4f}")
        print(f"  Recall:    {rec:.4f}")
        print(f"  F1 Score:  {f1:.4f}")

    print("\n" + "=" * 60)
    print("FINAL OUT-OF-FOLD PERFORMANCE SUMMARY")
    print(f"  ROC-AUC:                {oof_auc:.4f}")
    print(f"  PR-AUC (Avg Precision): {oof_prauc:.4f}")
    print(f"  Brier Score:            {oof_brier:.4f}")
    print(f"  Audited Baseline (LR):  0.7884")
    diff_baseline = oof_auc - 0.7884
    print(f"  Delta vs Baseline:      {diff_baseline:+.4f} ({'SUPERIOR' if diff_baseline > 0 else 'INFERIOR'})")
    print("=" * 60 + "\n")

    # Step 6 & 7: Train final model on FULL dataset
    print("Training final model on full 124,553 dataset...")
    t0 = time.time()
    final_rf = RandomForestClassifier(
        n_estimators=300,
        class_weight="balanced",
        random_state=42,
        n_jobs=-1,
    )
    final_rf.fit(X, y)
    print(f"Full model trained in {time.time() - t0:.2f}s.")

    # Calculate Feature Importance
    importances = final_rf.feature_importances_
    feat_importance_list = [
        {"feature": name, "importance": float(imp), "rank": 0}
        for name, imp in zip(FEATURE_NAMES, importances)
    ]
    feat_importance_list.sort(key=lambda x: x["importance"], reverse=True)
    for r, item in enumerate(feat_importance_list):
        item["rank"] = r + 1

    print("\nTop 10 Most Important Features (MDI Gini):")
    for item in feat_importance_list[:10]:
        print(f"  Rank {item['rank']:02d}: {item['feature']:15s} -> {item['importance']:.6f}")

    # Package metrics
    binary_best = (oof_preds >= best_threshold).astype(int)
    cm_best = confusion_matrix(y, binary_best).tolist()
    binary_default = (oof_preds >= 0.50).astype(int)
    cm_default = confusion_matrix(y, binary_default).tolist()

    metrics_payload = {
        "model_name": "RandomForestClassifier",
        "model_version": "1.0.0",
        "training_timestamp": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        "hyperparameters": {
            "n_estimators": 300,
            "class_weight": "balanced",
            "random_state": 42,
            "n_jobs": -1,
        },
        "dataset": {
            "source_file": "India_dataset/India_dataset.gpkg",
            "layer": "fit lr",
            "total_samples": len(y),
            "target_variable": "y",
            "negative_samples_y0": int(np.sum(y == 0)),
            "positive_samples_y1": int(np.sum(y == 1)),
            "class_imbalance_ratio": float(np.sum(y == 0) / np.sum(y == 1)),
        },
        "spatial_cross_validation": {
            "n_folds": n_folds,
            "method": "Centroid-based spatial clustering (KMeans)",
            "fold_results": fold_metrics,
        },
        "out_of_fold_metrics": {
            "roc_auc": float(oof_auc),
            "pr_auc": float(oof_prauc),
            "brier_score": float(oof_brier),
            "baseline_lr_cv_roc_auc": 0.7884,
            "delta_vs_baseline": float(diff_baseline),
            "is_superior_to_baseline": bool(diff_baseline > 0),
            "optimal_threshold_metrics": {
                "threshold": float(best_threshold),
                "precision": float(precision_score(y, binary_best, zero_division=0)),
                "recall": float(recall_score(y, binary_best, zero_division=0)),
                "f1_score": float(f1_score(y, binary_best, zero_division=0)),
                "confusion_matrix_tn_fp_fn_tp": cm_best,
            },
            "default_0_5_threshold_metrics": {
                "threshold": 0.50,
                "precision": float(precision_score(y, binary_default, zero_division=0)),
                "recall": float(recall_score(y, binary_default, zero_division=0)),
                "f1_score": float(f1_score(y, binary_default, zero_division=0)),
                "confusion_matrix_tn_fp_fn_tp": cm_default,
            },
        },
    }

    # Save artifacts
    model_path = MODELS_DIR / "landslide_random_forest.pkl"
    with open(model_path, "wb") as f:
        pickle.dump(final_rf, f, protocol=pickle.HIGHEST_PROTOCOL)
    print(f"Saved model to: {model_path}")

    schema_path = MODELS_DIR / "feature_schema.json"
    schema_payload = {
        "model_name": "RandomForestClassifier",
        "model_version": "1.0.0",
        "schema_version": "1.0.0",
        "feature_count": len(FEATURE_NAMES),
        "features": [
            {"index": idx, "name": name, "dtype": "float64"}
            for idx, name in enumerate(FEATURE_NAMES)
        ],
        "target": {"name": "y", "dtype": "int32", "positive_class": 1, "negative_class": 0},
    }
    with open(schema_path, "w") as f:
        json.dump(schema_payload, f, indent=2)
    print(f"Saved schema to: {schema_path}")

    metrics_path = OUTPUTS_DIR / "random_forest_metrics.json"
    with open(metrics_path, "w") as f:
        json.dump(metrics_payload, f, indent=2)
    print(f"Saved metrics to: {metrics_path}")

    importance_path = OUTPUTS_DIR / "random_forest_feature_importance.json"
    with open(importance_path, "w") as f:
        json.dump(feat_importance_list, f, indent=2)
    print(f"Saved feature importance to: {importance_path}")

    return metrics_payload, feat_importance_list


def main():
    print("STARTING PHASE 4.3 ML TRAINING PIPELINE...")
    t_start = time.time()

    # Step 1
    X, y, centroids = extract_data(DB_PATH)

    # Step 2
    validate_data(X, y)

    # Step 3
    fold_labels = create_spatial_folds(centroids, y, n_folds=5)

    # Step 4, 5, 6, 7
    metrics, importances = train_and_evaluate(X, y, fold_labels, n_folds=5)

    print(f"ALL TRAINING STEPS COMPLETED IN {time.time() - t_start:.2f}s!")


if __name__ == "__main__":
    main()
