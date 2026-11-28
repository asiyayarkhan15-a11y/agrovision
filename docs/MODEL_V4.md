# Disease model v4 (EfficientNetV2-B0)

## Why

v3 (MobileNetV2) reached 79.4% and confused wheat septoria with leaf rust. Adding more public wheat data was
tried first and dropped: the extra datasets turned out to be copies of the one we had (see the end of this
file). So v4 keeps **exactly the same data and split as v3** and changes the network and the training.

## Training (`ml/notebooks/agrovision_train_v4_efficientnet.ipynb`, Kaggle, GPU T4)

- Same photos and the same train / val / test split as v3 (3,309 / 709 / 710), so the comparison is fair.
- **EfficientNetV2-B0**, pre-trained on ImageNet, instead of MobileNetV2. It includes its own input scaling,
  so it takes the same plain 0-255 pixels as v3 and the backend did not change.
- Same augmentation and class weights as v3.
- **Stage 1, transfer learning:** backbone frozen, new layer trained (Adam 1e-3, up to 15 epochs).
- **Stage 2, fine-tuning:** last 60 backbone layers unfrozen, batch normalisation kept frozen
  (AdamW 1e-4, learning rate lowered on plateaus, up to 30 epochs, early stopping).
- The stage with the better *validation* accuracy is kept; the test set is never used for choices.

## Results on the 710 test photos

| Model | Accuracy | Macro F1 | Cotton | Rice | Wheat |
|---|---|---|---|---|---|
| v3 (MobileNetV2, TFLite) | 79.4% | 74.7% | 91.1% | 62.2% | 82.5% |
| v4 stage 1: transfer learning only | 84.1% | 80.6% | 93.3% | 67.9% | 89.0% |
| v4 stage 2: fine-tuned | 91.7% | 91.0% | 99.4% | 85.5% | 91.1% |
| **v4 TFLite (used by the app, 6.6 MB)** | **91.8%** | **91.1%** | **99.4%** | **85.5%** | **91.4%** |

Fine-tuning added 7.6 points over transfer learning alone. For v3 it had added nothing.

## Check on our own photos (not used for training)

22 photos with a clear label: 14 test uploads from the app and 8 own phone photos.

| Setup | Top answer right |
|---|---|
| v3 + centre crop + rice helper (previous app) | 19 / 22 |
| v4 alone | 15 / 22 (0 of 6 rice photos) |
| v4 + centre crop | 14 / 22 |
| **v4 for wheat and cotton, v4 + rice helper (75%) for rice (app now)** | **21 / 22** |

- **Wheat:** v4 fixed the septoria photos v3 called leaf rust or stripe rust (7 of 8 right, v3 5 of 8).
- **Cotton:** all right, now with high confidence.
- **Rice:** v4 alone called clear brown spot photos "narrow brown spot". The rice helper (docs/RICE_MODEL.md)
  is kept at 75%; combined, all 6 rice photos are right.
- The centre-crop averaging, which helped v3, made v4 worse (a stripe rust photo became leaf rust), so it was
  removed.

Full backend test (200 real photos, other plants and non-leaves): every real photo still passes the leaf and
crop checks; confident answers went from 164 to 182 with the same share correct (91%); the leaf and crop
checks block exactly as before.

## Limits

- Healthy wheat close-ups on a black background (the older Mendeley style) are often called a disease; field
  photos of healthy wheat do better.
- Wheat diseases outside the 3 classes (for example tan spot) get the closest of the 3 answers.
- The test set comes from the same datasets as training; real farm photos can be harder.

## Extra wheat data that did not help

Two more Kaggle wheat datasets were checked with perceptual hashing: all 407 photos of
`olyadgetch/wheat-leaf-dataset` already exist in `kushagra3204/wheat-plant-diseases`, 208 of them under a
different disease label, and `shamimkabirkazim/wheat-leaf-disease-dataset` is a de-duplicated copy of the
same data. Septoria stayed at 446 unique photos, so the data was left unchanged for v4.
