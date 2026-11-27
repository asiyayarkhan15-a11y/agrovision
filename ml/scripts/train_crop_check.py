"""
Train the crop check: a logistic regression on CLIP image vectors that tells wheat, rice and cotton leaves
from other plants. Writes ml/models/leaf_check_crops.json, which backend/leaf_check.py reads.

Run from C:\\agrovision with the backend venv (about 0.2 s per photo on a laptop CPU):

    backend\\venv\\Scripts\\python ml\\scripts\\train_crop_check.py ^
        --wheat data\\raw\\wheat_leafrust <kaggle wheat-plant-diseases photos> ^
        --rice data\\raw\\rice <RiceLeafAnnotatedDataset (Kaggle hadiurrahmannabil, rice field photos)> ^
        --cotton data\\raw\\cotton ^
        --other <PlantDoc-Dataset\\train> <PlantDoc-Dataset\\test>

Other plants: PlantDoc (github.com/pratikkayal/PlantDoc-Dataset), 27 classes of field photos of apple,
corn, grape, pepper, potato, soybean, squash, strawberry, tomato ... leaves. Results: docs/LEAF_CHECK.md
"""
import argparse
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageOps
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import train_test_split

REPO = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(REPO / "backend"))
import leaf_check  # noqa: E402  (CLIP image encoder and preprocessing)

EXTS = (".jpg", ".jpeg", ".png")


def embed_folder(folder):
    vectors = []
    for f in sorted(p for p in Path(folder).rglob("*") if p.suffix.lower() in EXTS):
        try:
            img = Image.open(f)
            img.load()
        except Exception:
            continue
        try:
            img = ImageOps.exif_transpose(img)
        except Exception:
            pass
        v = leaf_check._session.run(None, {"pixel_values": leaf_check._pixels(img.convert("RGB"))})[0][0]
        vectors.append(v / np.linalg.norm(v))
    print(f"  {folder}: {len(vectors)} photos")
    return vectors


def crop_score(model, X, crop):
    p = model.predict_proba(X)
    accepted = leaf_check.CEREALS if crop in leaf_check.CEREALS else (crop,)
    return sum(p[:, list(model.classes_).index(c)] for c in accepted)


def main():
    parser = argparse.ArgumentParser()
    for name in ("wheat", "rice", "cotton", "other"):
        parser.add_argument(f"--{name}", nargs="+", required=True)
    args = parser.parse_args()

    X, y = [], []
    for name in ("wheat", "rice", "cotton", "other"):
        for folder in getattr(args, name):
            vectors = embed_folder(folder)
            X += vectors
            y += [name] * len(vectors)
    X, y = np.array(X, dtype=np.float32), np.array(y)

    # held-out check before training on everything
    X_tr, X_te, y_tr, y_te = train_test_split(X, y, test_size=0.2, random_state=0, stratify=y)
    model = LogisticRegression(C=10, class_weight="balanced", max_iter=5000).fit(X_tr, y_tr)
    for crop in ("wheat", "rice", "cotton"):
        s = crop_score(model, X_te, crop)
        print(f"{crop:6s}: own photos rejected {int((s[y_te == crop] < 0.2).sum())}/{int((y_te == crop).sum())}, "
              f"other plants accepted {int((s[y_te == 'other'] >= 0.2).sum())}/{int((y_te == 'other').sum())}")

    model = LogisticRegression(C=10, class_weight="balanced", max_iter=5000).fit(X, y)
    out = REPO / "ml" / "models" / "leaf_check_crops.json"
    out.write_text(json.dumps({
        "classes": model.classes_.tolist(),
        "coef": np.round(model.coef_, 6).tolist(),
        "intercept": np.round(model.intercept_, 6).tolist(),
        "trained_on": {c: int((y == c).sum()) for c in model.classes_},
    }))
    print("wrote", out)


if __name__ == "__main__":
    main()
