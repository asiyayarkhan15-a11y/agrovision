# Leaf check ("is this a leaf?")

## Problem

The disease model only knows 14 answers, so it gives one of them for any photo. A photo of a shoe, with
wheat selected, came back as **leaf rust, 62%**; leopard-print heels came back as **leaf rust, 89%**.
Both were shown as real diagnoses.

## Solution: CLIP, zero-shot

**CLIP ViT-B/32** (OpenAI, MIT licence; quantized ONNX export by Xenova on Hugging Face) was trained on
400 million image-caption pairs, so it can compare a photo with any written description without extra
training ("zero-shot").

1. Once, offline: `ml/scripts/build_leaf_check.py` turns fixed descriptions into CLIP text vectors and
   saves them in `ml/models/leaf_check_clip.json`. 9 describe leaves ("a photo of a plant leaf",
   "a close-up photo of a diseased crop leaf", "a photo of a crop plant in a field", ...) and 26 describe
   other things ("a photo of a person", "a photo of high-heeled shoes", "a photo of a car", ...).
2. Every upload: `backend/leaf_check.py` runs the CLIP image encoder on the photo, compares it with all
   35 descriptions and takes the share that goes to the leaf descriptions (the **leaf score**).
3. Leaf score **below 40%** → the API answers `status: "not_leaf"` and does not diagnose. The app shows
   "Please use a picture of a valid leaf."

It runs on the laptop with the rest of the backend: no internet and no API key. The farmer never types
anything; the descriptions are fixed in the code. The 89 MB image model is too large for GitHub, so the
backend downloads it once on first start (pinned version, SHA-256 checked).

## Results

| Photos | Leaf score | Result |
|---|---|---|
| 5,204 leaf photos (wheat, rice, cotton datasets) | lowest 49.8, median 99.1 | **0 rejected** |
| 8 own phone photos of leaves | 72–99 | all pass |
| People, groups of people, rooms, animals, toys, street (COCO photos) | 0.7–7.9 | all rejected |
| Photo of a person (TensorFlow sample) | 21 | rejected |
| Abstract Windows wallpapers | mostly 2–40 | most rejected; some show real plants and pass |

Extra time per scan: about 0.2–0.5 s on the laptop CPU.

## Crop check: is it the crop the farmer selected?

A tomato leaf is a leaf, so it passes the leaf check; with wheat selected the disease model then has to
answer with a wheat class ("healthy wheat", "leaf rust"). A second check therefore asks whether the leaf is
the crop the farmer selected.

**Method: a linear probe on CLIP image vectors.** The same CLIP vector of the photo goes into a small
logistic regression with 4 classes: wheat, rice, cotton, other plant (`ml/models/leaf_check_crops.json`,
42 KB, trained by `ml/scripts/train_crop_check.py`). Training data: our own crop photos (909 wheat
close-ups + 104 wheat field photos, 2,631 rice close-ups + 1,308 rice field photos, 1,712 cotton) and
1,356 PlantDoc field photos of 24 other plant classes (apple, grape,
pepper, potato, soybean, squash, strawberry, tomato ...). The selected crop's probability must be
**20% or more**, otherwise the API answers `status: "wrong_crop"` ("This does not look like a wheat leaf").
Wheat and rice count together, because the two narrow cereal leaves look alike.

Held-out test (photos not used for training: 20% of the crop photos, the PlantDoc *test* folder, the rice
field *test* folder):

| Selected crop | Own photos rejected | Other plants blocked (corn excluded) |
|---|---|---|
| Wheat (close-ups) | 0 / 182 | 170 / 171 (99%) |
| Wheat (field photos) | 0 / 32 | |
| Rice (close-ups) | 0 / 526 | 170 / 171 (99%) |
| Rice (field photos) | 0 / 238 | |
| Cotton | 2 / 343 (0.6%) | 146 / 171 (85%) |

Two problems were found by testing real photos and fixed:

- A version trained without the rice field photos rejected 4% of real rice field photos (52 of 1,308) as
  "wrong crop"; adding them fixed this.
- **Corn was removed from "other plants".** PlantDoc's corn rust photos (orange pustules on a long narrow
  leaf) look like wheat rust, so a textbook wheat stripe rust photo was rejected as "another plant"
  (wheat score 1.4%). Without corn, and with 104 wheat field photos added, it scores 84%. Corn leaves now
  pass as wheat/rice, which is safer than rejecting real wheat.

The final model was then retrained on all photos. Duplicates inside the crop datasets may make the
"own photos rejected" figures slightly optimistic.

**Tried first: text descriptions only (zero-shot).** Comparing the photo with written plant descriptions
("a photo of a cotton leaf", "a photo of a tomato leaf" ...) blocked 85% of other plants for wheat/rice,
but did not work for cotton: a real cotton curl virus photo scored 2.7% "cotton", so any threshold that
blocked tomato also blocked hundreds of real cotton photos. Training on our own photos fixed this.

Threshold without code changes: `CROP_THRESHOLD` environment variable.

## Approaches tried first and dropped

| Idea | Why it was dropped |
|---|---|
| Share of green pixels | Diseased leaves are often brown: cotton fusarium wilt and rice leaf scald photos have under 2% green |
| Disease model's own probability for the chosen crop | The v3 model gives wheat close-ups about 1% "wheat", and gave wallpapers 80–99% confidence |
| ImageNet MobileNetV2 with a list of blocked objects | Long thin leaves are read as "ruler", "matchstick", "hair slide", so leaf-shaped objects (the heels) got through, and widening the list blocked real leaves |

## Limits and future work

- A photo that really shows plants (a garden, a flower wallpaper) passes the leaf check; the crop check
  usually stops it.
- The crop check knows only the 24 other plant classes it was trained on (PlantDoc, without corn). Plants it has never seen (for example
  mango or sugarcane) may still pass, and about 1 in 6 other broad leaves passes as cotton.
- The threshold can be changed without code changes: `LEAF_THRESHOLD` environment variable.
- Future work: a v4 disease model trained with a 15th "not a leaf" class, small enough to run on the phone.
