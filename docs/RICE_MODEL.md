# Rice: disease model + CLIP helper

## Problem

Rice was the weakest crop of disease model v3: 62% on its own test set, and in a full test through the
backend only 7 of 25 confident rice answers on close-up photos were right. On field photos v3 showed a
diagnosis for half of the photos, and 1 in 4 of those was wrong.

## Method

A second, small rice model reads the same CLIP image vector the leaf check already computes (no extra
time per scan): a logistic regression over the 6 rice classes (`ml/models/rice_probe.json`, trained by
`ml/scripts/train_rice_probe.py`). For rice, the backend averages its probabilities with v3's.
Wheat and cotton still use v3 alone.

Training data: **field photos only** (Kaggle `hadiurrahmannabil/rice-leaf-spot-disease-annotated-dataset`,
CC BY-NC-SA 4.0), phone photos of a leaf on the plant in the field, which is how farmers take them.
The dataset stores up to 3 flipped copies of each photo; only one copy is kept (1,308 photos,
213-229 per class). The image label is the most frequent box class in its YOLO label file.

## Results

Test: the dataset's own test folder, 233 photos after removing 5 near-duplicates of training photos
(CLIP similarity > 0.97).

| Model | Accuracy |
|---|---|
| v3 alone | 63.9% (optimistic: v3 may have trained on some of these photos) |
| CLIP helper alone | 69.1% |
| **v3 + CLIP helper (average)** | **71.7%** |

With the app's 60% confidence rule ("not sure" below it):

| | Diagnoses shown | Correct |
|---|---|---|
| v3 alone | 115 / 233 | 75.7% |
| **v3 + CLIP helper** | 97 / 233 | **93.8%** |

So the app shows a rice diagnosis slightly less often, but wrong rice answers drop from about 1 in 4 to
about 1 in 16. A stricter threshold was measured (70%: 98.5% correct but only 28% of photos answered) and
not used, because most rice photos would then get "not sure". It can be changed without code changes:
`RICE_CONFIDENCE_THRESHOLD`.

Training on field + close-up photos (rice leaves on white paper) was also tried: 70.4% combined, slightly
below field-only, so the final helper uses field photos only.

The final helper was retrained on all 1,308 field photos. The crop check (docs/LEAF_CHECK.md) was also
retrained with these field photos, because it had only seen rice close-ups and rejected 4% of real rice
field photos as "wrong crop"; afterwards 0 of 238 field test photos were rejected.

## Future work

A v4 disease model trained with more rice field photos; the two rice classes most often confused are leaf
blast and narrow brown spot.
