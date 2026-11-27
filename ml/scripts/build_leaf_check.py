"""
Build ml/models/leaf_check_clip.json: CLIP text vectors for the fixed descriptions the leaf check compares
every photo against. Run once (again only if the descriptions change), from C:\\agrovision:

    backend\\venv\\Scripts\\pip install tokenizers
    backend\\venv\\Scripts\\python ml\\scripts\\build_leaf_check.py

Model: CLIP ViT-B/32 (OpenAI, MIT licence), quantized ONNX export by Xenova on Hugging Face.
The backend only needs the image half; it downloads it on first start (see backend/leaf_check.py).
"""
import json
import urllib.request
from pathlib import Path

import numpy as np
import onnxruntime as ort
from tokenizers import Tokenizer

MODELS = Path(__file__).resolve().parents[1] / "models"
REPO = "https://huggingface.co/Xenova/clip-vit-base-patch32/resolve/6b7c523703ae26e39be4b03774966f8571c7f523"

# a photo counts as a leaf when the leaf descriptions together win; the farmer never sees these
LEAF = [
    "a photo of a plant leaf",
    "a close-up photo of a diseased crop leaf",
    "a photo of a wheat leaf",
    "a photo of a rice leaf",
    "a photo of a cotton leaf",
    "a photo of green leaves on a plant",
    "a photo of a leaf with brown or yellow spots",
    "a photo of a dry yellow leaf",
    "a photo of a crop plant in a field",
]
OTHER = [
    "a photo of a person",
    "a selfie of a face",
    "a photo of a group of people",
    "a photo of a car",
    "a photo of a motorbike",
    "a photo of shoes",
    "a photo of high-heeled shoes",
    "a photo of clothes",
    "a photo of a bag",
    "a photo of a mobile phone",
    "a photo of a computer or laptop",
    "a screenshot of a screen",
    "a photo of a document with text",
    "a photo of furniture in a room",
    "a photo of food on a plate",
    "a photo of a cup or bottle",
    "a photo of a dog",
    "a photo of a cat",
    "a photo of an animal",
    "a photo of a toy",
    "a photo of a building",
    "a photo of a street",
    "a photo of the sky",
    "a photo of a wall",
    "a photo of a floor or carpet",
    "an abstract pattern",
]


def fetch(name, target):
    if not target.exists():
        print("downloading", name)
        urllib.request.urlretrieve(f"{REPO}/{name}", target)
    return target


def main():
    cache = MODELS / "clip_cache"
    cache.mkdir(exist_ok=True)
    tokenizer = Tokenizer.from_file(str(fetch("tokenizer.json", cache / "tokenizer.json")))
    text = ort.InferenceSession(str(fetch("onnx/text_model_quantized.onnx", cache / "text_model_quantized.onnx")),
                                providers=["CPUExecutionProvider"])

    vectors = []
    for prompt in LEAF + OTHER:
        ids = np.array([tokenizer.encode(prompt).ids], dtype=np.int64)
        v = text.run(None, {"input_ids": ids})[0][0]
        vectors.append((v / np.linalg.norm(v)).round(6).tolist())

    out = MODELS / "leaf_check_clip.json"
    out.write_text(json.dumps({"leaf": LEAF, "other": OTHER, "text_embeds": vectors}))
    print(f"wrote {out} ({len(LEAF)} leaf + {len(OTHER)} other descriptions)")


if __name__ == "__main__":
    main()
