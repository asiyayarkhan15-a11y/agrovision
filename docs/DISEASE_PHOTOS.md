# Example disease photos (Home → tap a crop)

One example photo per disease, shown next to its name so farmers can compare it with their own leaf.
Each one was taken from a dataset folder already labelled with that disease, and checked by eye.
Files: `app/assets/images/diseases/<label>.jpg` (full photo) and `<label>_thumb.jpg` (square close-up).

| Disease | Source dataset | File |
|---|---|---|
| Wheat leaf rust | Kaggle `kushagra3204/wheat-plant-diseases` (Brown Rust) | `data/test/brown_rust_test/brown_rust_test_22.png` |
| Wheat stripe rust | Kaggle `kushagra3204/wheat-plant-diseases` (Yellow Rust) | `data/test/yellow_rust_test/yellow_rust_test_2.png` |
| Wheat septoria | Kaggle `kushagra3204/wheat-plant-diseases` (Septoria) | `data/test/septoria_test/septoria_1.png` |
| Rice bacterial leaf blight | Kaggle `dedeikhsandwisaputra/rice-leafs-disease-dataset` | `validation/bacterial_leaf_blight/bacterial_val (87).jpg` |
| Rice brown spot | same | `validation/brown_spot/brown_val (25).jpg` |
| Rice leaf blast | same | `validation/leaf_blast/leaf_blast_val (40).jpg` |
| Rice leaf scald | same | `validation/leaf_scald/leaf_scald_val (87).jpg` |
| Rice narrow brown spot | same | `validation/narrow_brown_spot/narrow_brown_val (40).jpg` |
| Cotton bacterial blight | Kaggle `seroshkarim/cotton-leaf-disease-dataset` (Noon, Serosh Karim et al. 2021) | `bacterial_blight/bact149.png` |
| Cotton leaf curl virus | same | `curl_virus/curl174.jpg` |
| Cotton fusarium wilt | same | `fussarium_wilt/fus103.jpg` |

Rice photos were cropped to the leaf. Photos with watermarks or text were skipped. Cite these datasets in
the report; check each dataset's licence before any public release of the app.
