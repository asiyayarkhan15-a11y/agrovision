"""
Train the rice helper model: a logistic regression on CLIP image vectors for the 6 rice classes, trained on
field photos and close-ups. The backend averages it with the disease model (agrovision_v3) for rice, which raised rice
accuracy on de-duplicated field test photos from 63.9% to 71.7% (docs/RICE_MODEL.md).

Data: field photos from Kaggle hadiurrahmannabil/rice-leaf-spot-disease-annotated-dataset (CC BY-NC-SA 4.0,
YOLO format) and the close-ups in data/raw/rice/RiceLeafsDisease (one folder per class).
Run from C:\\agrovision with the backend venv:

    backend\\venv\\Scripts\\python ml\\scripts\\train_rice_probe.py <RiceLeafAnnotatedDataset> data\\raw\\rice\\RiceLeafsDisease
"""
import collections
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageOps
from sklearn.linear_model import LogisticRegression

REPO = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(REPO / "backend"))
import leaf_check  # noqa: E402  (CLIP image encoder and preprocessing)

# YOLO class ids 0-5 in data.yaml; 6 (neck blast) and 7 (hispa) are not in AGROVision
LABELS = ["rice_bacterial_leaf_blight", "rice_brown_spot", "rice_healthy", "rice_leaf_blast", "rice_leaf_scald",
          "rice_narrow_brown_spot"]


def embed(path):
    img = Image.open(path)
    try:
        img = ImageOps.exif_transpose(img)
    except Exception:
        pass
    v = leaf_check._session.run(None, {"pixel_values": leaf_check._pixels(img.convert("RGB"))})[0][0]
    return v / np.linalg.norm(v)


def main(root, close_ups):
    root = Path(root)
    X, y, seen = [], [], set()
    for split in ("train", "valid", "test"):
        for img_path in sorted((root / split / "images").glob("*")):
            label_file = root / split / "labels" / (img_path.stem + ".txt")
            ids = [int(line.split()[0]) for line in label_file.read_text().splitlines() if line.strip()] \
                if label_file.exists() else []
            ids = [i for i in ids if i < len(LABELS)]
            base = img_path.name.split(".rf.")[0]  # the dataset holds up to 3 flipped copies of each photo
            if not ids or base in seen:
                continue
            seen.add(base)
            X.append(embed(img_path))
            y.append(LABELS[collections.Counter(ids).most_common(1)[0][0]])

    # close-ups (train and validation folders, one subfolder per class): textbook-looking examples, which the
    # field labels alone mixed up (clear brown spot photos were called narrow brown spot)
    for img_path in sorted(Path(close_ups).rglob("*")):
        if img_path.suffix.lower() in (".jpg", ".jpeg", ".png") and "rice_" + img_path.parent.name in LABELS:
            X.append(embed(img_path))
            y.append("rice_" + img_path.parent.name)

    model = LogisticRegression(C=30, class_weight="balanced", max_iter=5000).fit(np.array(X), np.array(y))
    out = REPO / "ml" / "models" / "rice_probe.json"
    out.write_text(json.dumps({
        "classes": model.classes_.tolist(),
        "coef": np.round(model.coef_, 6).tolist(),
        "intercept": np.round(model.intercept_, 6).tolist(),
        "trained_on": dict(collections.Counter(y)),
    }))
    print(f"trained on {len(y)} photos -> {out}")


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
