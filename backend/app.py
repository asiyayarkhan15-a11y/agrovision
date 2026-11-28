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

import leaf_check

MODELS = Path(__file__).resolve().parents[1] / "ml" / "models"
DATA = Path(__file__).resolve().parent / "data"
DISEASE_MODEL = "agrovision_v3"
CROP_MODEL = "crop_recommender_v1"

IMG_SIZE = 224
CONFIDENCE_THRESHOLD = float(os.environ.get("CONFIDENCE_THRESHOLD", 60))
# rice answers come from two models averaged; at 60, 94% of shown rice diagnoses were right (docs/RICE_MODEL.md)
RICE_CONFIDENCE_THRESHOLD = float(os.environ.get("RICE_CONFIDENCE_THRESHOLD", 60))
RICE_HELPER_WEIGHT = 0.75  # share of the CLIP rice helper in the rice answer; the rest is v3
# measured on the training photos: 99% of sharp photos score above 12.7, heavy blur never above 4.8
BLUR_THRESHOLD = float(os.environ.get("BLUR_THRESHOLD", 5))
# leaf check (CLIP, see leaf_check.py): below this leaf score the photo is rejected before diagnosis,
# because the disease model alone gives one of its 14 answers for any photo, even a shoe
LEAF_THRESHOLD = float(os.environ.get("LEAF_THRESHOLD", 40))
# crop check: below this the leaf looks like another plant than the selected crop, e.g. tomato with wheat selected
CROP_THRESHOLD = float(os.environ.get("CROP_THRESHOLD", 20))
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


def disease_probabilities(image):
    pixels = np.asarray(image.resize((IMG_SIZE, IMG_SIZE), Image.BILINEAR), dtype=np.float32)[None]
    interpreter.set_tensor(INPUT["index"], pixels)
    interpreter.invoke()
    return interpreter.get_tensor(OUTPUT["index"])[0].astype(np.float64)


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

    leaf, crop_match, clip_vector = leaf_check.check(image, crop)
    if leaf < LEAF_THRESHOLD:
        return jsonify({"status": "not_leaf", "crop": crop, "prediction": None,
                        "top3": None, "treatment": None, "model_version": DISEASE_MODEL})
    if crop_match is not None and crop_match < CROP_THRESHOLD:
        return jsonify({"status": "wrong_crop", "crop": crop, "prediction": None,
                        "top3": None, "treatment": None, "model_version": DISEASE_MODEL})

    if blur_score(image) < BLUR_THRESHOLD:
        return jsonify({"status": "unclear_image", "crop": crop, "prediction": None,
                        "top3": None, "treatment": None, "model_version": DISEASE_MODEL})

    probs = disease_probabilities(image)
    if crop != "rice":
        # also look closer: average with the centre 70% of the photo, so a spotted leaf among healthy leaves and
        # soil is not missed (wheat field photos 70.8% -> 77.1%, cotton 91.9% -> 93.8%; rice did not improve)
        w, h = image.size
        centre = image.crop((round(w * 0.15), round(h * 0.15), round(w * 0.85), round(h * 0.85)))
        probs = (probs + disease_probabilities(centre)) / 2

    # only compare the diseases of the crop the farmer selected
    candidates = [i for i, label in enumerate(DISEASE_LABELS) if crop is None or label.startswith(crop + "_")]
    scores = probs[candidates] / probs[candidates].sum() * 100
    if crop == "rice":
        # combine with the rice helper model, weighted towards it (docs/RICE_MODEL.md): v3 alone mixes up brown spot
        # and narrow brown spot on clear photos
        helper = leaf_check.rice_probabilities(clip_vector)
        helper_scores = np.array([helper[DISEASE_LABELS[i]] * 100 for i in candidates])
        scores = RICE_HELPER_WEIGHT * helper_scores + (1 - RICE_HELPER_WEIGHT) * scores
    order = np.argsort(scores)[::-1]
    top3 = [{"label": DISEASE_LABELS[candidates[i]], "confidence": round(float(scores[i]), 1)} for i in order[:3]]

    best = top3[0]
    threshold = RICE_CONFIDENCE_THRESHOLD if crop == "rice" else CONFIDENCE_THRESHOLD
    return jsonify({
        "status": "ok" if best["confidence"] >= threshold else "not_confident",
        "crop": crop or best["label"].split("_")[0],
        "prediction": {
            "label": best["label"],
            "is_healthy": best["label"].endswith("_healthy"),
            "confidence": best["confidence"],
        },
        "top3": top3,
        # only for a confident, unhealthy result: healthy leaves need no treatment
        "treatment": TREATMENTS.get(best["label"]) if best["confidence"] >= threshold else None,
        "model_version": f"{DISEASE_MODEL}+rice_probe" if crop == "rice" else DISEASE_MODEL,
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
