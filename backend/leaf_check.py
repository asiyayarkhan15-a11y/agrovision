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


def _pixels(image):
    """CLIP preprocessing: shortest side to 224 (bicubic), centre crop 224x224, normalise, channels first."""
    w, h = image.size
    scale = SIZE / min(w, h)
    image = image.resize((max(SIZE, round(w * scale)), max(SIZE, round(h * scale))), Image.BICUBIC)
    left, top = (image.width - SIZE) // 2, (image.height - SIZE) // 2
    image = image.crop((left, top, left + SIZE, top + SIZE))
    x = (np.asarray(image, dtype=np.float32) / 255.0 - MEAN) / STD
    return x.transpose(2, 0, 1)[None]


def leaf_score(image, log=True):
    """Percent of CLIP's belief that the RGB photo matches one of the leaf descriptions."""
    v = _session.run(None, {"pixel_values": _pixels(image)})[0][0]
    logits = LOGIT_SCALE * (_text @ (v / np.linalg.norm(v)))
    p = np.exp(logits - logits.max())
    p /= p.sum()
    score = float(p[:_n_leaf].sum() * 100)
    if log:
        best = int(p.argmax())
        print(f'[leaf check] leaf score {score:.1f}% | best match: "{_names[best]}" {p[best] * 100:.0f}%', flush=True)
    return score
