"""
SIH26001 — Phase 4.4: Spatially Safe Feature Engineering Experiment

Tests whether a small number of leakage-free derived features improve
spatial generalization under 5-fold KMeans spatial block cross-validation.

Scientific Invariants:
1. No data leakage: All derived features are element-wise transformations
   requiring NO statistics from the training set (no mean/std fitting).
2. Same 5 spatial folds (ml/models/spatial_folds.npy).
3. Same RF configuration (300 trees, balanced, random_state=42).
4. Same target y, same 124,553 samples.
5. Original model artifacts are never modified or overwritten.
"""

import json
import time
import struct
import sqlite3
import numpy as np
from pathlib import Path
from sklearn.ensemble import RandomForestClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.preprocessing import StandardScaler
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

# ── Paths ──────────────────────────────────────────────────────────────
REPO_ROOT = Path(__file__).resolve().parent.parent.parent
DB_PATH = REPO_ROOT / "India_dataset" / "India_dataset.gpkg"
FOLDS_PATH = REPO_ROOT / "ml" / "models" / "spatial_folds.npy"
SCHEMA_PATH = REPO_ROOT / "ml" / "models" / "feature_schema.json"
OUTPUTS_DIR = REPO_ROOT / "ml" / "outputs"
OUTPUTS_DIR.mkdir(parents=True, exist_ok=True)

# ── Load approved 33-feature schema ────────────────────────────────────
with open(SCHEMA_PATH, "r") as f:
    schema = json.load(f)
FEATURE_NAMES = [feat["name"] for feat in schema["features"]]
assert len(FEATURE_NAMES) == 33

FORBIDDEN = {"fid", "ID", "SI", "lsd", "geom", "geometry"}
assert not any(f in FORBIDDEN for f in FEATURE_NAMES)

# ── Derived feature definitions ────────────────────────────────────────
# All are element-wise (pointwise) transformations.
# They use ONLY the sample's own values → zero leakage risk.
# No statistics (mean, std, quantiles) from any training set are used.
DERIVED_FEATURES = [
    {
        "name": "log1p_area",
        "formula": "np.log1p(area)",
        "explanation": "Log-transform of slope unit surface area (m²). "
                       "Compresses the heavy right tail (range 0.001–33.4 km²) "
                       "and reduces the area exposure confounder identified in "
                       "Phase 4.3.2 (r=+0.1907 with y).",
        "transformation": "element-wise log1p",
        "leakage_prevention": "No fitting required. Uses only the sample's own area value.",
    },
    {
        "name": "slope_squared",
        "formula": "Slope_mean ** 2",
        "explanation": "Quadratic slope term capturing nonlinear acceleration "
                       "of landslide susceptibility at steep angles. The Mohr-Coulomb "
                       "failure criterion implies shear stress grows nonlinearly "
                       "with slope angle.",
        "transformation": "element-wise square",
        "leakage_prevention": "No fitting required. Uses only the sample's own slope value.",
    },
    {
        "name": "slope_x_ndvi",
        "formula": "Slope_mean * NDVI_mean",
        "explanation": "Physically interpretable interaction: steep slopes with "
                       "low vegetation cover lack root cohesion and canopy "
                       "interception, making them more susceptible. Phase 4.3.2 "
                       "showed NDVI has β=-0.3773 (protective) once slope is "
                       "controlled.",
        "transformation": "element-wise multiplication",
        "leakage_prevention": "No fitting required. Uses only the sample's own values.",
    },
    {
        "name": "slope_x_rainfall",
        "formula": "Slope_mean * RnSum_mean",
        "explanation": "Physically interpretable interaction: monsoon rainfall "
                       "on steep slopes increases pore-water pressure, reducing "
                       "effective normal stress and triggering shallow slides. "
                       "RnSum_mean alone had a confusing negative β=-0.1296 "
                       "due to the wet-but-flat Meghalaya Plateau.",
        "transformation": "element-wise multiplication",
        "leakage_prevention": "No fitting required. Uses only the sample's own values.",
    },
    {
        "name": "relief_x_slope",
        "formula": "Rlf_mean * Slope_mean",
        "explanation": "Combined gravitational potential energy proxy. "
                       "High relative relief AND steep slope together indicate "
                       "deep-seated as well as shallow failure mechanisms. "
                       "Rlf_mean and Slope_mean are correlated (r=+0.8852) "
                       "but their product captures a different nonlinear signal.",
        "transformation": "element-wise multiplication",
        "leakage_prevention": "No fitting required. Uses only the sample's own values.",
    },
]


def extract_data(db_path: Path):
    """Extract 33 features, target y, and centroids from 'fit lr' layer."""
    conn = sqlite3.connect(f"file:{db_path}?mode=ro", uri=True)
    cols_query = ", ".join([f'"{c}"' for c in FEATURE_NAMES])
    query = f'SELECT {cols_query}, y, substr(geom, 1, 40) FROM "fit lr" ORDER BY fid ASC'
    rows = conn.execute(query).fetchall()
    conn.close()

    n = len(rows)
    X = np.zeros((n, len(FEATURE_NAMES)), dtype=np.float64)
    y = np.zeros(n, dtype=np.int32)

    for i, row in enumerate(rows):
        X[i, :] = row[:len(FEATURE_NAMES)]
        y[i] = int(row[len(FEATURE_NAMES)])

    return X, y


def create_derived_features(X_orig: np.ndarray) -> np.ndarray:
    """
    Create derived features from original 33 features.
    All transformations are element-wise (pointwise).
    No statistics from any external data are used.
    """
    # Column indices in FEATURE_NAMES
    idx_slope = FEATURE_NAMES.index("Slope_mean")
    idx_rlf = FEATURE_NAMES.index("Rlf_mean")
    idx_rnsum = FEATURE_NAMES.index("RnSum_mean")
    idx_ndvi = FEATURE_NAMES.index("NDVI_mean")
    idx_area = FEATURE_NAMES.index("area")

    slope = X_orig[:, idx_slope]
    rlf = X_orig[:, idx_rlf]
    rnsum = X_orig[:, idx_rnsum]
    ndvi = X_orig[:, idx_ndvi]
    area = X_orig[:, idx_area]

    derived = np.column_stack([
        np.log1p(area),            # log1p_area
        slope ** 2,                # slope_squared
        slope * ndvi,              # slope_x_ndvi
        slope * rnsum,             # slope_x_rainfall
        rlf * slope,               # relief_x_slope
    ])

    return derived


def evaluate_model(name, model_class, model_kwargs, X, y, folds, n_folds=5,
                   scale=False):
    """Run spatial CV, return metrics dict."""
    oof_preds = np.zeros(len(y), dtype=np.float64)
    fold_metrics = []

    for f in range(n_folds):
        val_mask = (folds == f)
        train_mask = ~val_mask
        X_tr, y_tr = X[train_mask], y[train_mask]
        X_val, y_val = X[val_mask], y[val_mask]

        if scale:
            scaler = StandardScaler()
            X_tr = scaler.fit_transform(X_tr)
            X_val = scaler.transform(X_val)

        model = model_class(**model_kwargs)
        t0 = time.time()
        model.fit(X_tr, y_tr)
        t_fit = time.time() - t0

        if hasattr(model, "predict_proba"):
            val_probs = model.predict_proba(X_val)[:, 1]
        else:
            val_probs = model.decision_function(X_val)

        oof_preds[val_mask] = val_probs

        fold_auc = roc_auc_score(y_val, val_probs)
        fold_prauc = average_precision_score(y_val, val_probs)
        fold_brier = brier_score_loss(y_val, val_probs)

        print(f"  [{name}] Fold {f+1}: ROC-AUC={fold_auc:.4f} | "
              f"PR-AUC={fold_prauc:.4f} | Brier={fold_brier:.4f} | "
              f"Fit={t_fit:.1f}s | Train={len(y_tr)} Val={len(y_val)}")

        fold_metrics.append({
            "fold": f + 1,
            "val_samples": int(len(y_val)),
            "val_positive": int(np.sum(y_val == 1)),
            "roc_auc": float(fold_auc),
            "pr_auc": float(fold_prauc),
            "brier_score": float(fold_brier),
        })

    # Overall OOF metrics
    oof_auc = roc_auc_score(y, oof_preds)
    oof_prauc = average_precision_score(y, oof_preds)
    oof_brier = brier_score_loss(y, oof_preds)

    # Optimal F1 threshold
    precs, recs, threshs = precision_recall_curve(y, oof_preds)
    f1s = 2 * (precs * recs) / (precs + recs + 1e-10)
    best_idx = np.argmax(f1s)
    best_thresh = float(threshs[min(best_idx, len(threshs) - 1)])

    binary = (oof_preds >= best_thresh).astype(int)
    cm = confusion_matrix(y, binary)
    prec = precision_score(y, binary, zero_division=0)
    rec = recall_score(y, binary, zero_division=0)
    f1 = f1_score(y, binary, zero_division=0)

    mean_fold_auc = float(np.mean([fm["roc_auc"] for fm in fold_metrics]))

    result = {
        "model_name": name,
        "n_features": int(X.shape[1]),
        "fold_results": fold_metrics,
        "mean_fold_roc_auc": mean_fold_auc,
        "oof_roc_auc": float(oof_auc),
        "oof_pr_auc": float(oof_prauc),
        "oof_brier_score": float(oof_brier),
        "optimal_threshold": best_thresh,
        "precision": float(prec),
        "recall": float(rec),
        "f1_score": float(f1),
        "confusion_matrix": {
            "TN": int(cm[0, 0]),
            "FP": int(cm[0, 1]),
            "FN": int(cm[1, 0]),
            "TP": int(cm[1, 1]),
        },
    }

    print(f"\n  [{name}] SUMMARY:")
    print(f"    Mean Fold ROC-AUC: {mean_fold_auc:.4f}")
    print(f"    Pooled OOF ROC-AUC: {oof_auc:.4f}")
    print(f"    PR-AUC: {oof_prauc:.4f}")
    print(f"    Brier: {oof_brier:.4f}")
    print(f"    F1@{best_thresh:.4f}: {f1:.4f} (P={prec:.4f}, R={rec:.4f})")
    print(f"    CM: TN={cm[0,0]} FP={cm[0,1]} FN={cm[1,0]} TP={cm[1,1]}")
    print()

    return result


def main():
    print("=" * 70)
    print("PHASE 4.4 — SPATIALLY SAFE FEATURE ENGINEERING EXPERIMENT")
    print("=" * 70)

    # ── Step 1: Extract data ───────────────────────────────────────────
    print("\n[1] Extracting data from GeoPackage...")
    X_orig, y = extract_data(DB_PATH)
    folds = np.load(FOLDS_PATH)

    assert X_orig.shape == (124553, 33), f"Shape mismatch: {X_orig.shape}"
    assert len(y) == 124553
    assert len(folds) == 124553
    assert set(np.unique(folds)) == {0, 1, 2, 3, 4}

    n_pos = int(np.sum(y == 1))
    n_neg = int(np.sum(y == 0))
    print(f"  Samples: {len(y)} | Pos: {n_pos} | Neg: {n_neg}")

    # ── Step 2: Create derived features ────────────────────────────────
    print("\n[2] Creating derived features (element-wise, zero leakage)...")
    X_derived = create_derived_features(X_orig)
    print(f"  Derived features shape: {X_derived.shape}")
    derived_names = [d["name"] for d in DERIVED_FEATURES]
    for i, d in enumerate(DERIVED_FEATURES):
        vals = X_derived[:, i]
        print(f"    {d['name']:20s}: min={np.min(vals):.4f} max={np.max(vals):.4f} "
              f"mean={np.mean(vals):.4f} std={np.std(vals):.4f}")

    # ── Step 3: Concatenate original + derived ─────────────────────────
    X_augmented = np.hstack([X_orig, X_derived])
    print(f"\n  Augmented matrix: {X_augmented.shape[0]} × {X_augmented.shape[1]} "
          f"(33 original + {len(DERIVED_FEATURES)} derived)")
    assert X_augmented.shape == (124553, 33 + len(DERIVED_FEATURES))

    # ── Step 4: RF configuration (same as Phase 4.3) ──────────────────
    rf_kwargs = {
        "n_estimators": 300,
        "class_weight": "balanced",
        "random_state": 42,
        "n_jobs": -1,
    }

    lr_kwargs = {
        "class_weight": "balanced",
        "max_iter": 1000,
        "random_state": 42,
    }

    # ── Step 5: Run experiments ────────────────────────────────────────
    results = {}

    print("\n" + "=" * 70)
    print("EXPERIMENT A: Baseline 33-Feature Random Forest")
    print("=" * 70)
    results["RF_baseline_33"] = evaluate_model(
        "RF_baseline_33", RandomForestClassifier, rf_kwargs,
        X_orig, y, folds
    )

    print("=" * 70)
    print(f"EXPERIMENT B: Feature-Engineered Random Forest ({33 + len(DERIVED_FEATURES)} features)")
    print("=" * 70)
    results["RF_engineered"] = evaluate_model(
        f"RF_engineered_{33 + len(DERIVED_FEATURES)}",
        RandomForestClassifier, rf_kwargs,
        X_augmented, y, folds
    )

    print("=" * 70)
    print("EXPERIMENT C: Feature-Engineered Logistic Regression (scaled)")
    print("=" * 70)
    results["LR_engineered"] = evaluate_model(
        f"LR_engineered_{33 + len(DERIVED_FEATURES)}",
        LogisticRegression, lr_kwargs,
        X_augmented, y, folds, scale=True
    )

    print("=" * 70)
    print("EXPERIMENT D: Baseline 33-Feature Logistic Regression (scaled)")
    print("=" * 70)
    results["LR_baseline_33"] = evaluate_model(
        "LR_baseline_33", LogisticRegression, lr_kwargs,
        X_orig, y, folds, scale=True
    )

    # ── Step 6: Comparison table ───────────────────────────────────────
    print("\n" + "=" * 70)
    print("FINAL COMPARISON TABLE")
    print("=" * 70)
    print(f"{'Model':<35s} {'MeanFoldAUC':>12s} {'PooledAUC':>11s} "
          f"{'PR-AUC':>8s} {'Brier':>8s} {'F1':>8s}")
    print("-" * 82)
    for key in ["RF_baseline_33", "RF_engineered", "LR_baseline_33", "LR_engineered"]:
        r = results[key]
        print(f"  {r['model_name']:<33s} {r['mean_fold_roc_auc']:>11.4f} "
              f"{r['oof_roc_auc']:>11.4f} {r['oof_pr_auc']:>8.4f} "
              f"{r['oof_brier_score']:>8.4f} {r['f1_score']:>8.4f}")

    # ── Step 7: Fold-wise comparison ───────────────────────────────────
    print("\n\nFOLD-WISE ROC-AUC COMPARISON:")
    print(f"{'Fold':<6s} {'RF_base':>10s} {'RF_eng':>10s} {'Δ RF':>10s} "
          f"{'LR_base':>10s} {'LR_eng':>10s} {'Δ LR':>10s}")
    print("-" * 66)
    for f in range(5):
        rf_b = results["RF_baseline_33"]["fold_results"][f]["roc_auc"]
        rf_e = results["RF_engineered"]["fold_results"][f]["roc_auc"]
        lr_b = results["LR_baseline_33"]["fold_results"][f]["roc_auc"]
        lr_e = results["LR_engineered"]["fold_results"][f]["roc_auc"]
        print(f"  {f+1:<4d} {rf_b:>10.4f} {rf_e:>10.4f} {rf_e - rf_b:>+10.4f} "
              f"{lr_b:>10.4f} {lr_e:>10.4f} {lr_e - lr_b:>+10.4f}")

    rf_b_mean = results["RF_baseline_33"]["mean_fold_roc_auc"]
    rf_e_mean = results["RF_engineered"]["mean_fold_roc_auc"]
    lr_b_mean = results["LR_baseline_33"]["mean_fold_roc_auc"]
    lr_e_mean = results["LR_engineered"]["mean_fold_roc_auc"]
    print(f"  {'Mean':<4s} {rf_b_mean:>10.4f} {rf_e_mean:>10.4f} "
          f"{rf_e_mean - rf_b_mean:>+10.4f} "
          f"{lr_b_mean:>10.4f} {lr_e_mean:>10.4f} "
          f"{lr_e_mean - lr_b_mean:>+10.4f}")

    # ── Step 8: Save experiment output ─────────────────────────────────
    experiment_output = {
        "phase": "4.4",
        "experiment_name": "Spatially Safe Feature Engineering",
        "timestamp": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        "dataset": {
            "source": "India_dataset/India_dataset.gpkg",
            "layer": "fit lr",
            "total_samples": 124553,
            "positive_samples": n_pos,
            "negative_samples": n_neg,
        },
        "original_feature_count": 33,
        "original_feature_names": FEATURE_NAMES,
        "derived_features": DERIVED_FEATURES,
        "augmented_feature_count": 33 + len(DERIVED_FEATURES),
        "augmented_feature_names": FEATURE_NAMES + derived_names,
        "spatial_folds": "ml/models/spatial_folds.npy",
        "n_folds": 5,
        "random_state": 42,
        "rf_config": rf_kwargs,
        "results": results,
        "comparison": {
            "rf_baseline_mean_fold_auc": rf_b_mean,
            "rf_engineered_mean_fold_auc": rf_e_mean,
            "rf_delta_mean_fold_auc": rf_e_mean - rf_b_mean,
            "rf_baseline_pooled_auc": results["RF_baseline_33"]["oof_roc_auc"],
            "rf_engineered_pooled_auc": results["RF_engineered"]["oof_roc_auc"],
            "rf_delta_pooled_auc": (results["RF_engineered"]["oof_roc_auc"]
                                    - results["RF_baseline_33"]["oof_roc_auc"]),
            "lr_baseline_mean_fold_auc": lr_b_mean,
            "lr_engineered_mean_fold_auc": lr_e_mean,
            "lr_delta_mean_fold_auc": lr_e_mean - lr_b_mean,
        },
    }

    output_path = OUTPUTS_DIR / "feature_engineering_experiment.json"
    with open(output_path, "w") as f:
        json.dump(experiment_output, f, indent=2, default=str)
    print(f"\n[✓] Saved experiment output to: {output_path}")

    print("\n" + "=" * 70)
    print("PHASE 4.4 EXPERIMENT COMPLETE")
    print("=" * 70)


if __name__ == "__main__":
    main()
