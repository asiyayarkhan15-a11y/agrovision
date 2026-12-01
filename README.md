# AI's AGROVision

AI-Based Crop Advisory and Crop Disease Detection System
Final Year Project — BS Computer Science (2023–2027)
COMSATS University Islamabad, Attock Campus

## Team
- Asiya Khan — CIIT/FA23-BCS-017/ATK
- Umme Aimen — CIIT/FA23-BCS-027/ATK
- Noor Bibi — CIIT/FA23-BCS-062/ATK

Supervisor: Mr. Syed Usman Anwar

## Modules
1. Crop recommendation (Random Forest, 7 soil + climate inputs, 99.7% test accuracy)
2. Crop disease detection for wheat, rice and cotton (EfficientNetV2-B0, 14 classes, 91.8% test accuracy),
   with a CLIP leaf check and crop check before diagnosis and a CLIP rice helper
3. Treatment & advisory (organic, chemical, preventive), farming tips, scan history (Supabase)
4. Multilingual interface (English now; Urdu by the translator module)

## Structure
- `app/` — React Native (Expo) mobile app
- `backend/` — Flask API (`app.py`), leaf and crop checks (`leaf_check.py`), treatment database
- `ml/models/` — trained models; `ml/notebooks/` — Kaggle training notebook; `ml/scripts/` — helper training scripts
- `docs/` — API contract, model results (`MODEL_V4.md`, `LEAF_CHECK.md`, `RICE_MODEL.md`), result images

## Run
1. Backend: `cd backend`, `.\venv\Scripts\Activate.ps1`, `pip install -r requirements.txt` (first time), `python app.py`
2. App: `cd app`, `npx expo start -c`, scan the QR code with Expo Go (phone and laptop on the same Wi-Fi)

## Note
Datasets are NOT stored in this repo (see `docs/` for the list and links). Locally they live in `data/`, which git ignores.
