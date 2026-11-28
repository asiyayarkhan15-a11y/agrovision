# Rice: disease model + CLIP helper

## Problem

Rice was the weakest crop of disease model v3: 62% on its own test set, and in a full test through the
backend only 7 of 25 confident rice answers on close-up photos were right. On field photos v3 showed a
diagnosis for half of the photos, and 1 in 4 of those was wrong.

## Method

A second, small rice model reads the same CLIP image vector the leaf check already computes (no extra
time per scan): a logistic regression over the 6 rice classes (`ml/models/rice_probe.json`, trained by
`ml/scripts/train_rice_probe.py`). For rice, the backend combines its probabilities with the disease
model's (75% helper). The measurements below were made with v3; since 29 Nov the disease model is v4
(docs/MODEL_V4.md), and v4 + helper got all 6 of our own rice photos right, against 0 of 6 for v4 alone.
Wheat and cotton use the disease model alone (a wheat CLIP helper was tried and gave no gain; see the end of
this file).

Training data: **field photos** (Kaggle `hadiurrahmannabil/rice-leaf-spot-disease-annotated-dataset`,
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

**Field + close-up photos (final version, 28 Nov).** The first helper used field photos only. Testing with
textbook brown spot photos (round brown spots with grey centres) showed it called them narrow brown spot with
72-94% confidence: in the field dataset, "brown spot" photos mostly show one or two small spots, while several
oval brown spots appear under "narrow brown spot", so its labels teach the wrong picture of brown spot. Adding
the 2,628 close-ups (rice leaves on white paper, with clear textbook examples per class) kept field accuracy
the same (71.7%; diagnoses shown 102/233, 92.2% correct) and fixed the confident mistakes:

| Photo | Field-only helper | Field + close-up helper |
|---|---|---|
| Own phone photo, bacterial leaf blight | leaf scald first | **bacterial leaf blight first** (not sure, 52%) |
| Own phone photo, brown spot | narrow brown spot first | **brown spot first** (not sure, 49%) |
| Own phone photo, healthy | not sure (41%) | **healthy 74%** |
| Textbook brown spot photos (2) | narrow brown spot 72-81% | not sure, brown spot a close second (42%) |

The final helper was retrained on all 1,308 field photos and 2,628 close-ups. The crop check (docs/LEAF_CHECK.md) was also
retrained with these field photos, because it had only seen rice close-ups and rejected 4% of real rice
field photos as "wrong crop"; afterwards 0 of 238 field test photos were rejected.

## Wheat: the same helper was tried and not used

A wheat helper trained the same way on 793 Kaggle wheat photos (leaf rust, stripe rust, septoria, healthy)
scored 70.8-72.9% alone and 67.7-71.9% combined with v3, against 72.9% for v3 with the centre crop, and
it changed a correct stripe rust answer on our own test photo into leaf rust. The Kaggle wheat test folder
largely duplicates its train folder (56 of 152 test photos had a near-identical training photo, including
every septoria test photo), so there was little new wheat data to learn from. Wheat septoria versus leaf
rust remains the main wheat weakness.

## Future work

A v4 disease model trained with more, consistently labelled rice field photos; the classes most often
confused are brown spot, narrow brown spot and leaf blast.
