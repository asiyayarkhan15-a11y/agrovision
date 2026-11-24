"""
AGROVision backend - serves the disease detection and crop recommendation models.
The request/response format is defined in docs/API_CONTRACT.md.

Run locally from C:\\agrovision\\backend (with the venv activated):
    python app.py
"""
import io
import json
import math
import os
from pathlib import Path

import joblib
import numpy as np
import pandas as pd
from ai_edge_litert.interpreter import Interpreter
from flask import Flask, jsonify, request
from flask_cors import CORS
from PIL import Image, ImageOps, UnidentifiedImageError
from werkzeug.exceptions import HTTPException

MODELS = Path(__file__).resolve().parents[1] / "ml" / "models"
DATA = Path(__file__).resolve().parent / "data"
DISEASE_MODEL = "agrovision_v3"
CROP_MODEL = "crop_recommender_v1"

IMG_SIZE = 224
CONFIDENCE_THRESHOLD = float(os.environ.get("CONFIDENCE_THRESHOLD", 60))
# measured on the training photos: 99% of sharp photos score above 12.7, heavy blur never above 4.8
BLUR_THRESHOLD = float(os.environ.get("BLUR_THRESHOLD", 5))
# leaf check: a general ImageNet model (MobileNetV2) scores how much the photo looks like an everyday
# object (shoe, person, phone, cup, car, dog ...); the disease model alone accepts any photo
LEAF_CHECK_MODEL = "leaf_check_mobilenet_v2"
NOT_LEAF_THRESHOLD = float(os.environ.get("NOT_LEAF_THRESHOLD", 80))
# a lower bar when the disease model is unsure as well (a person beside a car scores only partly)
NOT_LEAF_UNSURE_THRESHOLD = float(os.environ.get("NOT_LEAF_UNSURE_THRESHOLD", 30))
MIN_CROP_CONFIDENCE = 10
MAX_RECOMMENDATIONS = 3
DISEASE_CROPS = ("wheat", "rice", "cotton")

app = Flask(__name__)
app.config["MAX_CONTENT_LENGTH"] = 10 * 1024 * 1024
CORS(app)

# ---------------------------------------------------------------- load models once at startup
DISEASE_LABELS = json.loads((MODELS / "labels.json").read_text())
interpreter = Interpreter(model_path=str(MODELS / f"{DISEASE_MODEL}.tflite"))
interpreter.allocate_tensors()
INPUT = interpreter.get_input_details()[0]
OUTPUT = interpreter.get_output_details()[0]

leaf_check = Interpreter(model_path=str(MODELS / f"{LEAF_CHECK_MODEL}.tflite"))
leaf_check.allocate_tensors()
LEAF_INPUT = leaf_check.get_input_details()[0]
LEAF_OUTPUT = leaf_check.get_output_details()[0]


def _ids(*groups):
    return np.array(sorted({i for g in groups for i in g}))


# ImageNet class ids (0-based) of things that are clearly not a leaf. Classes that real leaf photos get
# mistaken for (cardigan, bottles, ladle, ...) are left out; see docs/LEAF_CHECK.md
NOT_LEAF_IDS = _ids(
    [502, 514, 630, 770, 774, 806, 788],                                           # footwear
    [399, 400, 411, 414, 433, 445, 451, 452, 457, 459, 501, 515, 529, 568, 578, 601, 608, 610, 614, 617,
     638, 639, 643, 652, 655, 658, 679, 689, 697, 735, 748, 775, 793, 796, 808, 834, 836, 837, 841, 842,
     869, 887, 893, 903, 906, 981, 982, 983],                                      # clothing, people
    [409, 487, 508, 527, 530, 531, 545, 590, 605, 619, 620, 632, 662, 664, 673, 732, 759, 761, 782, 810,
     846, 851, 878, 892],                                                          # electronics
    [423, 435, 453, 493, 495, 516, 520, 526, 532, 534, 539, 548, 559, 564, 651, 721, 750, 760, 765, 794,
     799, 831, 857, 859, 861, 894, 896, 897, 905, 999],                            # furniture, home
    [478, 504, 505, 567, 572, 659, 692, 720, 725, 728, 809, 813, 849, 899, 909, 910, 923, 968],  # kitchen
    [407, 436, 444, 468, 479, 511, 555, 569, 581, 609, 627, 654, 656, 661, 665, 670, 671, 675, 717, 734,
     751, 779, 817, 864, 867, 870, 880, 475, 785],                                 # vehicles
    [703, 704, 919, 920],                                                          # street
    range(151, 294),                                                    # dogs, wolves, cats, big cats (leopard print)
    [446, 549, 681, 916, 917, 918, 921, 922],                                      # paper, books, screens
    [429, 430, 768, 805, 850, 852, 890],                                           # balls, toys
    [930, 931, 933, 934, 963, 965],                                                # fast food
)

# organic / chemical / preventive advice per disease, with the source it was taken from
TREATMENTS = json.loads((DATA / "treatments.json").read_text(encoding="utf-8"))

crop_model = joblib.load(MODELS / f"{CROP_MODEL}.pkl")
CROP_META = json.loads((MODELS / f"{CROP_MODEL}.json").read_text())
CROP_FEATURES = CROP_META["feature_order"]
CROP_RANGES = CROP_META["feature_ranges_in_training_data"]


def error(status, code, message, fields=None):
    body = {"code": code, "message": message}
    if fields:
        body["fields"] = fields
    return jsonify({"error": body}), status


# ---------------------------------------------------------------- health
@app.get("/api/health")
def health():
    return jsonify({"status": "ok", "models": {"disease": DISEASE_MODEL, "crop": CROP_MODEL}})


# ---------------------------------------------------------------- crop recommendation
@app.post("/api/recommend-crop")
def recommend_crop():
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return error(400, "invalid_input", "Send a JSON object with the 7 soil and climate fields",
                     CROP_FEATURES)

    missing = [f for f in CROP_FEATURES if f not in data]
    if missing:
        return error(400, "invalid_input", f"Missing fields: {', '.join(missing)}", missing)

    def is_number(v):
        return isinstance(v, (int, float)) and not isinstance(v, bool) and math.isfinite(v)

    bad = [f for f in CROP_FEATURES if not is_number(data[f])]
    if bad:
        return error(400, "invalid_input", f"Fields must be numbers: {', '.join(bad)}", bad)

    values = {f: float(data[f]) for f in CROP_FEATURES}
    warnings = [
        {"field": f, "value": v, "min": round(CROP_RANGES[f]["min"], 1), "max": round(CROP_RANGES[f]["max"], 1)}
        for f, v in values.items()
        if not CROP_RANGES[f]["min"] <= v <= CROP_RANGES[f]["max"]
    ]

    probs = crop_model.predict_proba(pd.DataFrame([values], columns=CROP_FEATURES))[0] * 100
    ranked = sorted(zip(crop_model.classes_, probs), key=lambda cp: cp[1], reverse=True)
    picks = [(c, p) for c, p in ranked[:MAX_RECOMMENDATIONS] if p >= MIN_CROP_CONFIDENCE] or ranked[:1]

    return jsonify({
        "recommendations": [{"crop": c, "confidence": round(float(p), 1)} for c, p in picks],
        "warnings": warnings,
        "model_version": CROP_MODEL,
    })


# ---------------------------------------------------------------- disease detection
def blur_score(image):
    gray = image.convert("L")
    gray = gray.resize((512, max(1, round(512 * gray.height / gray.width))))
    a = np.asarray(gray, dtype=np.float32)
    laplacian = a[1:-1, 2:] + a[1:-1, :-2] + a[2:, 1:-1] + a[:-2, 1:-1] - 4 * a[1:-1, 1:-1]
    return float(laplacian.var())


def not_leaf_response(crop):
    return jsonify({"status": "not_leaf", "crop": crop, "prediction": None,
                    "top3": None, "treatment": None, "model_version": DISEASE_MODEL})


def not_leaf_score(image):
    """Percent of the ImageNet model's belief that goes to everyday objects (see NOT_LEAF_IDS)."""
    x = np.asarray(image.resize((IMG_SIZE, IMG_SIZE), Image.BILINEAR), dtype=np.float32) / 127.5 - 1.0
    leaf_check.set_tensor(LEAF_INPUT["index"], x[None])
    leaf_check.invoke()
    p = leaf_check.get_tensor(LEAF_OUTPUT["index"])[0][1:].astype(np.float64)  # [0] is "background"
    return float(p[NOT_LEAF_IDS].sum() / p.sum() * 100)


@app.post("/api/detect-disease")
def detect_disease():
    upload = request.files.get("image")
    if upload is None or upload.filename == "":
        return error(400, "no_image", "Upload a leaf photo in the 'image' field")

    crop = (request.form.get("crop") or "").strip().lower() or None
    if crop is not None and crop not in DISEASE_CROPS:
        return error(400, "invalid_input", f"crop must be one of: {', '.join(DISEASE_CROPS)}", ["crop"])

    try:
        image = Image.open(io.BytesIO(upload.read()))
        image.load()
    except (UnidentifiedImageError, OSError):
        return error(400, "bad_image", "The file is not a readable JPEG or PNG image")
    try:
        image = ImageOps.exif_transpose(image)   # phone photos carry a rotation tag
    except Exception:
        pass   # a broken EXIF block: use the photo as it is rather than fail
    image = image.convert("RGB")

    object_score = not_leaf_score(image)
    if object_score >= NOT_LEAF_THRESHOLD:
        return not_leaf_response(crop)

    if blur_score(image) < BLUR_THRESHOLD:
        return jsonify({"status": "unclear_image", "crop": crop, "prediction": None,
                        "top3": None, "treatment": None, "model_version": DISEASE_MODEL})

    pixels = np.asarray(image.resize((IMG_SIZE, IMG_SIZE), Image.BILINEAR), dtype=np.float32)[None]
    interpreter.set_tensor(INPUT["index"], pixels)
    interpreter.invoke()
    probs = interpreter.get_tensor(OUTPUT["index"])[0].astype(np.float64)

    # only compare the diseases of the crop the farmer selected
    candidates = [i for i, label in enumerate(DISEASE_LABELS) if crop is None or label.startswith(crop + "_")]
    scores = probs[candidates] / probs[candidates].sum() * 100
    order = np.argsort(scores)[::-1]
    top3 = [{"label": DISEASE_LABELS[candidates[i]], "confidence": round(float(scores[i]), 1)} for i in order[:3]]

    best = top3[0]
    if best["confidence"] < CONFIDENCE_THRESHOLD and object_score >= NOT_LEAF_UNSURE_THRESHOLD:
        return not_leaf_response(crop)

    return jsonify({
        "status": "ok" if best["confidence"] >= CONFIDENCE_THRESHOLD else "not_confident",
        "crop": crop or best["label"].split("_")[0],
        "prediction": {
            "label": best["label"],
            "is_healthy": best["label"].endswith("_healthy"),
            "confidence": best["confidence"],
        },
        "top3": top3,
        # only for a confident, unhealthy result: healthy leaves need no treatment
        "treatment": TREATMENTS.get(best["label"]) if best["confidence"] >= CONFIDENCE_THRESHOLD else None,
        "model_version": DISEASE_MODEL,
    })


# ---------------------------------------------------------------- errors always use the contract's JSON shape
@app.errorhandler(413)
def too_large(_):
    return error(413, "image_too_large", "Image must be 10 MB or smaller")


@app.errorhandler(HTTPException)
def http_error(e):
    codes = {404: "not_found", 405: "method_not_allowed"}
    return error(e.code, codes.get(e.code, "invalid_input" if e.code < 500 else "server_error"), e.description)


@app.errorhandler(Exception)
def server_error(e):
    app.logger.exception(e)
    return error(500, "server_error", "Something went wrong on the server")


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=int(os.environ.get("PORT", 5000)), debug=False)
