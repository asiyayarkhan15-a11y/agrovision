"""
Leaf check: is the uploaded photo a leaf at all? Runs before disease detection.

CLIP (OpenAI, MIT licence) compares the photo with fixed descriptions such as "a photo of a plant leaf" and
"a photo of a person" (ml/models/leaf_check_clip.json, built by ml/scripts/build_leaf_check.py). The share
of CLIP's belief that goes to the leaf descriptions is the leaf score. Works offline; the 89 MB image model
is downloaded once on first start, because it is too large for GitHub. Details: docs/LEAF_CHECK.md
"""
import hashlib
import json
import urllib.request
from pathlib import Path

import numpy as np
import onnxruntime as ort
from PIL import Image

MODELS = Path(__file__).resolve().parents[1] / "ml" / "models"
VISION_MODEL = MODELS / "clip_vision_quantized.onnx"
VISION_URL = ("https://huggingface.co/Xenova/clip-vit-base-patch32/resolve/"
              "6b7c523703ae26e39be4b03774966f8571c7f523/onnx/vision_model_quantized.onnx")
VISION_SHA256 = "583fd1110a514667812fee7d684952aaf82a99b959760c8d7dca7e0ab9839299"

SIZE = 224
MEAN = np.array([0.48145466, 0.4578275, 0.40821073], dtype=np.float32)
STD = np.array([0.26862954, 0.26130258, 0.27577711], dtype=np.float32)
LOGIT_SCALE = 100.0  # CLIP's own temperature


def _download_vision_model():
    print(f"[leaf check] downloading the CLIP image model (89 MB, one time) to {VISION_MODEL}", flush=True)
    partial = VISION_MODEL.with_suffix(".part")
    urllib.request.urlretrieve(VISION_URL, partial)
    if hashlib.sha256(partial.read_bytes()).hexdigest() != VISION_SHA256:
        partial.unlink()
        raise RuntimeError("CLIP download is corrupt; delete it and start the backend again")
    partial.replace(VISION_MODEL)


if not VISION_MODEL.exists():
    _download_vision_model()

_session = ort.InferenceSession(str(VISION_MODEL), providers=["CPUExecutionProvider"])
_prompts = json.loads((MODELS / "leaf_check_clip.json").read_text())
_text = np.array(_prompts["text_embeds"], dtype=np.float32)
_n_leaf = len(_prompts["leaf"])
_names = _prompts["leaf"] + _prompts["other"]
# crop check: logistic regression on CLIP image vectors (wheat / rice / cotton / other plant),
# trained by ml/scripts/train_crop_check.py on our crop photos and PlantDoc photos of other plants
_crops = json.loads((MODELS / "leaf_check_crops.json").read_text())
_crop_classes = _crops["classes"]
_crop_coef = np.array(_crops["coef"], dtype=np.float32)
_crop_bias = np.array(_crops["intercept"], dtype=np.float32)
CEREALS = ("wheat", "rice")
# rice helper: 6 rice classes, trained by ml/scripts/train_rice_probe.py on field photos (docs/RICE_MODEL.md)
_rice = json.loads((MODELS / "rice_probe.json").read_text())
_rice_coef = np.array(_rice["coef"], dtype=np.float32)
_rice_bias = np.array(_rice["intercept"], dtype=np.float32)


def _pixels(image):
    """CLIP preprocessing: shortest side to 224 (bicubic), centre crop 224x224, normalise, channels first."""
    w, h = image.size
    scale = SIZE / min(w, h)
    image = image.resize((max(SIZE, round(w * scale)), max(SIZE, round(h * scale))), Image.BICUBIC)
    left, top = (image.width - SIZE) // 2, (image.height - SIZE) // 2
    image = image.crop((left, top, left + SIZE, top + SIZE))
    x = (np.asarray(image, dtype=np.float32) / 255.0 - MEAN) / STD
    return x.transpose(2, 0, 1)[None]


def _softmax(logits):
    p = np.exp(logits - logits.max())
    return p / p.sum()


def rice_probabilities(vector):
    """Rice helper model (logistic regression on the CLIP vector, field photos): {label: probability}."""
    q = _softmax(_rice_coef @ vector + _rice_bias)
    return dict(zip(_rice["classes"], q.tolist()))


def check(image, crop=None, log=True):
    """
    Returns (leaf score, crop score, CLIP vector); the scores are in percent.
    leaf score: share of CLIP's belief on the leaf descriptions.
    crop score: the crop classifier's probability that the leaf is the selected crop rather than another
    plant (tomato, potato ...). Wheat and rice count together: the two narrow cereal leaves look alike.
    None when no crop was selected.
    """
    v = _session.run(None, {"pixel_values": _pixels(image)})[0][0]
    v = v / np.linalg.norm(v)

    p = _softmax(LOGIT_SCALE * (_text @ v))
    leaf = float(p[:_n_leaf].sum() * 100)

    crop_score, q = None, None
    if crop:
        q = _softmax(_crop_coef @ v + _crop_bias)
        accepted = CEREALS if crop in CEREALS else (crop,)
        crop_score = float(sum(q[_crop_classes.index(c)] for c in accepted) * 100)

    if log:
        best = int(p.argmax())
        line = f'[leaf check] leaf score {leaf:.1f}% | best match: "{_names[best]}" {p[best] * 100:.0f}%'
        if q is not None:
            plant = ", ".join(f"{c} {q[i] * 100:.0f}%" for i, c in enumerate(_crop_classes))
            line += f" | {crop} score {crop_score:.1f}% ({plant})"
        print(line, flush=True)
    return leaf, crop_score, v
