# Leaf check ("is this a leaf?")

## Problem

The disease model only knows 14 answers, so it gives one of them for any photo. A photo of a shoe, with
wheat selected, came back as **leaf rust, 62%** and was shown as a diagnosis.

## What did not work (measured on the local leaf photos in `data/`)

| Idea | Why it was dropped |
|---|---|
| Share of green pixels | Diseased leaves are often brown: cotton fusarium wilt and rice leaf scald photos have under 2% green, so they would be rejected |
| Disease model's own probability for the chosen crop | The v3 model gives wheat close-ups about 1% "wheat", and gave Windows wallpapers 80–99% confidence |
| A general model's total probability on *all* man-made objects | Long thin rice and wheat leaves are read as "ruler", "matchstick", "obelisk" |

## What is used

A standard ImageNet classifier, **MobileNetV2 1.0 224** (TensorFlow hosted model, Apache 2.0),
`ml/models/leaf_check_mobilenet_v2.tflite`. The backend adds up its probability on a list of everyday
things that are clearly not leaves (`NOT_LEAF_IDS` in `backend/app.py`): footwear, clothing, people,
electronics, furniture, kitchen items, vehicles, dogs and cats, books and screens, balls and toys, fast
food. If that total is **80% or more**, the API answers `status: "not_leaf"` and does not diagnose.

Classes that real leaf photos were mistaken for were removed from the list: cardigan (cotton curl
virus), pop bottle, wine bottle, beer bottle, beer glass, water bottle, ladle (long rice leaves).

## Results

| Photos | Result |
|---|---|
| 5,204 leaf photos (wheat, rice, cotton datasets + 8 phone photos) | **0 rejected**. Highest score 73.9, 99.9th percentile 49.9 |
| 8 own phone photos of leaves | all pass (scores 1.5–14.6) |
| Photo of a person (TensorFlow sample image) | rejected (86.6) |
| Abstract Windows wallpapers | mostly pass (scores up to ~65) |

## Limits

- It catches **clear everyday objects**. Abstract images, landscapes, soil or walls can still reach the
  disease model; they usually end up as "not sure" (below 60%) but not always.
- The threshold can be changed without code changes: `NOT_LEAF_THRESHOLD` environment variable.
- The proper fix is a v4 disease model trained with a 15th "not a leaf" class (future work).
