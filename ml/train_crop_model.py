"""
AGROVision - crop recommendation model (Random Forest).

Trains on the atharvaingle Crop Recommendation dataset, keeps only crops grown in
Pakistan, compares a few classic models, and saves the Random Forest for the backend.

Run from C:\\agrovision:
    py -3.11 ml/train_crop_model.py
"""
import json
from pathlib import Path

import joblib
import numpy as np
import pandas as pd
import sklearn
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import accuracy_score, classification_report
from sklearn.model_selection import StratifiedKFold, cross_val_score, train_test_split
from sklearn.naive_bayes import GaussianNB
from sklearn.neighbors import KNeighborsClassifier
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.tree import DecisionTreeClassifier

ROOT = Path(__file__).resolve().parents[1]
CSV = ROOT / "data" / "raw" / "crop_csv" / "atharvaingle" / "Crop_recommendation.csv"
OUT = ROOT / "ml" / "models"

FEATURES = ["N", "P", "K", "temperature", "humidity", "ph", "rainfall"]
NOT_GROWN_IN_PAKISTAN = ["coconut", "coffee", "jute", "papaya"]
SEED = 42

# ---------------------------------------------------------------- 1. load and filter
df = pd.read_csv(CSV)
print(f"Loaded {len(df)} rows, {df.label.nunique()} crops")
df = df[~df.label.isin(NOT_GROWN_IN_PAKISTAN)].reset_index(drop=True)
CROPS = sorted(df.label.unique())
print(f"Kept {len(df)} rows, {len(CROPS)} crops (dropped: {', '.join(NOT_GROWN_IN_PAKISTAN)})")

X, y = df[FEATURES], df.label
X_train, X_test, y_train, y_test = train_test_split(
    X, y, test_size=0.20, stratify=y, random_state=SEED)
print(f"Train {len(X_train)} | Test {len(X_test)}\n")

# ---------------------------------------------------------------- 2. compare models (5-fold CV on train)
candidates = {
    "Decision Tree": DecisionTreeClassifier(random_state=SEED),
    "KNN (k=5)": make_pipeline(StandardScaler(), KNeighborsClassifier(n_neighbors=5)),
    "Naive Bayes": GaussianNB(),
    "Random Forest": RandomForestClassifier(n_estimators=200, random_state=SEED, n_jobs=-1),
}
cv = StratifiedKFold(n_splits=5, shuffle=True, random_state=SEED)
comparison = {}
print("5-fold cross-validation on the training set:")
for name, model in candidates.items():
    scores = cross_val_score(model, X_train, y_train, cv=cv)
    comparison[name] = {"mean": round(scores.mean() * 100, 2), "std": round(scores.std() * 100, 2)}
    print(f"  {name:15s} {scores.mean() * 100:6.2f}% +/- {scores.std() * 100:.2f}")

# ---------------------------------------------------------------- 3. final Random Forest on the untouched test set
rf = candidates["Random Forest"].fit(X_train, y_train)
y_pred = rf.predict(X_test)
test_acc = accuracy_score(y_test, y_pred)
print(f"\nRandom Forest TEST accuracy: {test_acc * 100:.2f}% on {len(X_test)} rows")
print(classification_report(y_test, y_pred, digits=3))

importance = pd.Series(rf.feature_importances_, index=FEATURES).sort_values(ascending=False)
print("Feature importance (which inputs matter most):")
for f, v in importance.items():
    print(f"  {f:12s} {v * 100:5.1f}%  {'#' * int(v * 100)}")

# ---------------------------------------------------------------- 4. top-3 recommendation, as the app will show it
def recommend(sample, top_k=3):
    probs = rf.predict_proba(pd.DataFrame([sample], columns=FEATURES))[0]
    best = np.argsort(probs)[::-1][:top_k]
    return [(rf.classes_[i], round(probs[i] * 100, 1)) for i in best]

example = {"N": 90, "P": 42, "K": 43, "temperature": 21, "humidity": 82, "ph": 6.5, "rainfall": 203}
print(f"\nExample farm {example}")
for crop, conf in recommend(example):
    print(f"  {crop:12s} {conf}%")

# ---------------------------------------------------------------- 5. save for the backend
OUT.mkdir(parents=True, exist_ok=True)
joblib.dump(rf, OUT / "crop_recommender_v1.pkl")
metadata = {
    "model": "RandomForestClassifier(n_estimators=200)",
    "dataset": "atharvaingle/crop-recommendation-dataset (Kaggle), filtered to Pakistan-relevant crops",
    "feature_order": FEATURES,
    "feature_ranges_in_training_data": {
        f: {"min": float(df[f].min()), "max": float(df[f].max())} for f in FEATURES},
    "notes": {
        "rainfall": "annual/seasonal rainfall in mm - NOT a live weather reading",
        "temperature": "average temperature in deg C - NOT a live weather reading",
    },
    "crops": CROPS,
    "dropped_crops": NOT_GROWN_IN_PAKISTAN,
    "test_accuracy_percent": round(test_acc * 100, 2),
    "cv_comparison_percent": comparison,
    "feature_importance_percent": {f: round(v * 100, 1) for f, v in importance.items()},
    "sklearn_version": sklearn.__version__,
}
(OUT / "crop_recommender_v1.json").write_text(json.dumps(metadata, indent=2))
print(f"\nSaved {OUT / 'crop_recommender_v1.pkl'}")
print(f"Saved {OUT / 'crop_recommender_v1.json'}")
