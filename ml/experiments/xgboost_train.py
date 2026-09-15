"""
SIH26001 - Phase 4.3.1: XGBoost Landslide Susceptibility Experiment

Trains a gradient-boosted decision tree (XGBoost) classifier using the exact
same 33 slope unit features and identical 5 spatial KMeans blocks as Phase 4.3.

Scientific Invariants:
1. Zero Data Leakage: Strictly excludes fid, ID, SI, lsd, and geom.
2. Identical Spatial Evaluation: 5-fold spatial block CV matching Random Forest.
3. Imbalance Handling: scale_pos_weight = 39.47.
4. Objective Empirical Comparison: Directly evaluates against Random Forest (0.7600)
   and Logistic Regression baseline (0.7884).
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
import xgboost as xgb
from sklearn.cluster import KMeans
from sklearn.metrics import (
    roc_auc_score,
    average_precision_score,
    brier_score_loss,
    confusion_matrix,
    precision_score,
    recall_score,
    f1_score,
    precision_recall_curve,
)

# Directory paths
REPO_ROOT = Path(__file__).resolve().parent.parent.parent
DB_PATH = REPO_ROOT / "India_dataset" / "India_dataset.gpkg"
MODELS_DIR = REPO_ROOT / "ml" / "models"
OUTPUTS_DIR = REPO_ROOT / "ml" / "outputs"
EXPERIMENTS_DIR = REPO_ROOT / "ml" / "experiments"

MODELS_DIR.mkdir(parents=True, exist_ok=True)
OUTPUTS_DIR.mkdir(parents=True, exist_ok=True)

# 33 Approved Candidate Features (Exact Phase 4.3 Order)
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

# Verify features integrity
assert not any(f in FORBIDDEN_FEATURES for f in FEATURE_NAMES), "Forbidden leakage feature detected!"
assert len(FEATURE_NAMES) == 33, f"Expected 33 features, got {len(FEATURE_NAMES)}"


def extract_data(db_path: Path):
    """
    Extracts features, target y, and centroids from 'fit lr' layer.
    """
    print(f"Connecting to {db_path} in read-only mode...")
    conn = sqlite3.connect(f"file:{db_path}?mode=ro", uri=True)
    cur = conn.cursor()

    cols_query = ", ".join([f'"{c}"' for c in FEATURE_NAMES])
    query = f'SELECT {cols_query}, y, substr(geom, 1, 40) FROM "fit lr" ORDER BY fid ASC'
    rows = cur.execute(query).fetchall()
    conn.close()

    n_rows = len(rows)
    print(f"Extracted {n_rows} rows from 'fit lr'.")

    X = np.zeros((n_rows, len(FEATURE_NAMES)), dtype=np.float64)
    y = np.zeros(n_rows, dtype=np.int32)
    centroids = np.zeros((n_rows, 2), dtype=np.float64)

    for i, row in enumerate(rows):
        X[i, :] = row[: len(FEATURE_NAMES)]
        y[i] = int(row[len(FEATURE_NAMES)])
        header = row[len(FEATURE_NAMES) + 1]

        flags = header[3]
        env_ind = (flags & 0b00001110) >> 1
        if env_ind == 1:
            min_x, max_x, min_y, max_y = struct.unpack("<dddd", header[8:40])
            centroids[i, 0] = (min_x + max_x) / 2.0
            centroids[i, 1] = (min_y + max_y) / 2.0
        else:
            raise ValueError(f"Invalid GeoPackage envelope indicator {env_ind} at index {i}")

    return X, y, centroids


def get_or_create_spatial_folds(centroids: np.ndarray, y: np.ndarray, n_folds: int = 5):
    """
    Retrieves or creates identical 5 spatial KMeans folds as in Phase 4.3 and persists them.
    """
    folds_file = MODELS_DIR / "spatial_folds.npy"

    if folds_file.exists():
        print(f"Loading existing spatial folds from: {folds_file}")
        fold_labels = np.load(folds_file)
    else:
        print("Generating 5 spatial KMeans blocks on polygon centroids...")
        coords_norm = (centroids - centroids.mean(axis=0)) / centroids.std(axis=0)
        kmeans = KMeans(n_clusters=n_folds, random_state=42, n_init=10)
        fold_labels = kmeans.fit_predict(coords_norm)
        np.save(folds_file, fold_labels)
        print(f"Persisted identical spatial folds to: {folds_file}")

    print("Spatial Block Class Distribution:")
    for f in range(n_folds):
        idx = (fold_labels == f)
        n_tot = int(np.sum(idx))
        n_pos = int(np.sum((y == 1) & idx))
        n_neg = int(np.sum((y == 0) & idx))
        pct_pos = (n_pos / n_tot) * 100.0
        print(f"  Block {f+1}: Total={n_tot:6d} | y=0: {n_neg:6d} | y=1: {n_pos:5d} ({pct_pos:.2f}%)")

    return fold_labels


def train_xgboost_experiment(X: np.ndarray, y: np.ndarray, fold_labels: np.ndarray, n_folds: int = 5):
    """
    Runs 5-fold spatial cross-validation with XGBoost, computes out-of-fold metrics,
    and trains the final full-dataset model.
    """
    print("\n" + "=" * 60)
    print("PHASE 4.3.1: XGBOOST SPATIAL CROSS-VALIDATION EXPERIMENT")
    print("=" * 60)

    # Base XGBoost hyperparameters
    xgb_params = {
        "n_estimators": 300,
        "max_depth": 6,
        "learning_rate": 0.05,
        "subsample": 0.8,
        "colsample_bytree": 0.8,
        "scale_pos_weight": 39.47,
        "random_state": 42,
        "n_jobs": -1,
        "eval_metric": "logloss",
        "tree_method": "hist",
    }
    print(f"Configuration: {json.dumps(xgb_params, indent=2)}")

    oof_preds = np.zeros(len(y), dtype=np.float64)
    fold_metrics = []

    for f in range(n_folds):
        val_mask = (fold_labels == f)
        train_mask = ~val_mask

        X_train, y_train = X[train_mask], y[train_mask]
        X_val, y_val = X[val_mask], y[val_mask]

        print(f"\n--- Training XGBoost Fold {f+1} / {n_folds} ---")
        print(f"  Train: {len(y_train)} | Val: {len(y_val)} (y=1: {np.sum(y_val==1)})")

        model_fold = xgb.XGBClassifier(**xgb_params)

        t0 = time.time()
        model_fold.fit(X_train, y_train)
        fit_time = time.time() - t0

        val_probs = model_fold.predict_proba(X_val)[:, 1]
        oof_preds[val_mask] = val_probs

        fold_auc = roc_auc_score(y_val, val_probs)
        fold_prauc = average_precision_score(y_val, val_probs)
        fold_brier = brier_score_loss(y_val, val_probs)

        print(f"  Fold {f+1} Fit Time: {fit_time:.2f}s | ROC-AUC: {fold_auc:.4f} | PR-AUC: {fold_prauc:.4f} | Brier: {fold_brier:.4f}")

        fold_metrics.append({
            "fold": f + 1,
            "val_samples": int(len(y_val)),
            "val_positive": int(np.sum(y_val == 1)),
            "roc_auc": float(fold_auc),
            "pr_auc": float(fold_prauc),
            "brier_score": float(fold_brier),
        })

    # Overall Out-of-Fold Evaluation
    oof_auc = roc_auc_score(y, oof_preds)
    oof_prauc = average_precision_score(y, oof_preds)
    oof_brier = brier_score_loss(y, oof_preds)

    # Optimal F1 threshold search
    precisions, recalls, thresholds = precision_recall_curve(y, oof_preds)
    f1_scores = 2 * (precisions * recalls) / (precisions + recalls + 1e-10)
    best_idx = np.argmax(f1_scores)
    best_threshold = float(thresholds[min(best_idx, len(thresholds) - 1)])
    best_f1 = float(f1_scores[best_idx])

    # Confusion matrix and metrics at optimal F1 threshold
    binary_best = (oof_preds >= best_threshold).astype(int)
    cm_best = confusion_matrix(y, binary_best).tolist()
    prec_best = float(precision_score(y, binary_best, zero_division=0))
    rec_best = float(recall_score(y, binary_best, zero_division=0))

    # Confusion matrix and metrics at default 0.50 threshold
    binary_default = (oof_preds >= 0.50).astype(int)
    cm_default = confusion_matrix(y, binary_default).tolist()
    prec_default = float(precision_score(y, binary_default, zero_division=0))
    rec_default = float(recall_score(y, binary_default, zero_division=0))
    f1_default = float(f1_score(y, binary_default, zero_division=0))

    # Benchmark comparisons
    rf_oof_auc = 0.7600
    lr_baseline_auc = 0.7884

    delta_vs_rf = float(oof_auc - rf_oof_auc)
    delta_vs_lr = float(oof_auc - lr_baseline_auc)
    beat_rf = bool(oof_auc > rf_oof_auc)
    beat_lr = bool(oof_auc > lr_baseline_auc)

    print("\n" + "=" * 60)
    print("XGBOOST OUT-OF-FOLD PERFORMANCE EVALUATION")
    print("=" * 60)
    print(f"  ROC-AUC:                         {oof_auc:.4f}")
    print(f"  PR-AUC (Average Precision):      {oof_prauc:.4f}")
    print(f"  Brier Score:                     {oof_brier:.4f}")
    print(f"  Comparison vs Random Forest:     {delta_vs_rf:+.4f} ({'BEAT RF' if beat_rf else 'FAILED TO BEAT RF'}) [RF={rf_oof_auc:.4f}]")
    print(f"  Comparison vs Logistic Reg:      {delta_vs_lr:+.4f} ({'BEAT LR' if beat_lr else 'FAILED TO BEAT LR'}) [LR={lr_baseline_auc:.4f}]")
    print(f"  Optimal Threshold (F1):          {best_threshold:.4f}")
    print(f"    Precision:                     {prec_best:.4f}")
    print(f"    Recall:                        {rec_best:.4f}")
    print(f"    F1 Score:                      {best_f1:.4f}")
    print(f"    Confusion Matrix [TN, FP, FN, TP]: {cm_best[0][0]}, {cm_best[0][1]}, {cm_best[1][0]}, {cm_best[1][1]}")
    print("=" * 60 + "\n")

    # Train final full-dataset XGBoost model
    print("Training final XGBoost model on the full 124,553 dataset...")
    t0 = time.time()
    final_xgb = xgb.XGBClassifier(**xgb_params)
    final_xgb.fit(X, y)
    print(f"Final model trained in {time.time() - t0:.2f}s.")

    # Calculate Feature Importances (Weight, Gain, and Cover)
    booster = final_xgb.get_booster()
    score_gain = booster.get_score(importance_type="gain")
    score_weight = booster.get_score(importance_type="weight")

    feature_importances = []
    for idx, feat_name in enumerate(FEATURE_NAMES):
        # XGBoost booster uses f0, f1... or feature names
        col_key = f"f{idx}"
        gain = score_gain.get(col_key, score_gain.get(feat_name, 0.0))
        weight = score_weight.get(col_key, score_weight.get(feat_name, 0.0))
        feature_importances.append({
            "feature": feat_name,
            "gain": float(gain),
            "weight": float(weight),
            "rank_by_gain": 0
        })

    feature_importances.sort(key=lambda x: x["gain"], reverse=True)
    for r, item in enumerate(feature_importances):
        item["rank_by_gain"] = r + 1

    print("Top 10 Most Important Features by Gain:")
    for item in feature_importances[:10]:
        print(f"  Rank {item['rank_by_gain']:02d}: {item['feature']:15s} -> Gain={item['gain']:.4f} | Weight={item['weight']:.0f}")

    # Prepare JSON output
    metrics_payload = {
        "experiment_name": "Phase 4.3.1 XGBoost Landslide Susceptibility",
        "timestamp": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        "model_architecture": "XGBClassifier",
        "hyperparameters": xgb_params,
        "dataset": {
            "file": "India_dataset/India_dataset.gpkg",
            "layer": "fit lr",
            "total_samples": len(y),
            "positive_samples": int(np.sum(y == 1)),
            "negative_samples": int(np.sum(y == 0)),
            "imbalance_ratio": float(np.sum(y == 0) / np.sum(y == 1)),
        },
        "spatial_cross_validation": {
            "n_folds": n_folds,
            "folds_distribution": fold_metrics,
        },
        "out_of_fold_metrics": {
            "roc_auc": float(oof_auc),
            "pr_auc": float(oof_prauc),
            "brier_score": float(oof_brier),
            "comparisons": {
                "random_forest_roc_auc": rf_oof_auc,
                "delta_vs_random_forest": delta_vs_rf,
                "beat_random_forest": beat_rf,
                "logistic_regression_roc_auc": lr_baseline_auc,
                "delta_vs_logistic_regression": delta_vs_lr,
                "beat_logistic_regression": beat_lr,
            },
            "optimal_threshold_f1": {
                "threshold": float(best_threshold),
                "precision": float(prec_best),
                "recall": float(rec_best),
                "f1_score": float(best_f1),
                "confusion_matrix_tn_fp_fn_tp": cm_best,
            },
            "default_0_5_threshold": {
                "threshold": 0.50,
                "precision": float(prec_default),
                "recall": float(rec_default),
                "f1_score": float(f1_default),
                "confusion_matrix_tn_fp_fn_tp": cm_default,
            },
        },
    }

    # Save artifacts
    model_path = MODELS_DIR / "xgboost_landslide_model.pkl"
    with open(model_path, "wb") as f:
        pickle.dump(final_xgb, f, protocol=pickle.HIGHEST_PROTOCOL)
    print(f"Saved XGBoost model to: {model_path}")

    metrics_path = OUTPUTS_DIR / "xgboost_metrics.json"
    with open(metrics_path, "w") as f:
        json.dump(metrics_payload, f, indent=2)
    print(f"Saved XGBoost metrics to: {metrics_path}")

    importance_path = OUTPUTS_DIR / "xgboost_feature_importance.json"
    with open(importance_path, "w") as f:
        json.dump(feature_importances, f, indent=2)
    print(f"Saved XGBoost feature importance to: {importance_path}")

    return metrics_payload, feature_importances


def main():
    print("STARTING PHASE 4.3.1 XGBOOST EXPERIMENT PIPELINE...")
    t_start = time.time()

    # 1. Extraction
    X, y, centroids = extract_data(DB_PATH)

    # 2. Spatial Folds (identical to Phase 4.3)
    fold_labels = get_or_create_spatial_folds(centroids, y, n_folds=5)

    # 3. XGBoost Training & Evaluation
    metrics, importances = train_xgboost_experiment(X, y, fold_labels, n_folds=5)

    print(f"PHASE 4.3.1 EXPERIMENT COMPLETED IN {time.time() - t_start:.2f}s!")


if __name__ == "__main__":
    main()
