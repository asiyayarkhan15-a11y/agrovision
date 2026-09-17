# Deploying the AGROVision backend to Render

## Render settings (Web Service)

| Setting | Value |
|---|---|
| Repository | `asiyayarkhan15-a11y/agrovision` |
| Branch | `main` |
| **Root Directory** | **leave empty** |
| Runtime | Python |
| Build Command | `pip install -r backend/requirements.txt` |
| Start Command | `gunicorn --chdir backend app:app` |
| Instance type | Free |

## Why Root Directory must stay empty

1. **Python version** — Render reads `.python-version` (`3.11.9`) from the service's root directory.
   That file is at the top of the repo. If Root Directory were `backend`, Render would not see it and
   would use a newer Python.
2. **Model files** — `backend/app.py` loads the models from `ml/models/`, which is outside `backend/`.
   With Root Directory set to `backend`, the models may not be reachable.

## Before deploying

- These must be pushed to GitHub: `.python-version`, `backend/app.py`, `backend/requirements.txt`,
  `ml/models/agrovision_v1.tflite`, `ml/models/labels.json`,
  `ml/models/crop_recommender_v1.pkl`, `ml/models/crop_recommender_v1.json`.
- `backend/venv/` must **not** be pushed (it is gitignored).

## After deploying

- Open `https://<service-name>.onrender.com/api/health` — expect `"status": "ok"`.
- The free tier **sleeps after ~15 minutes without requests**. The first request after that takes
  ~30–60 seconds while it wakes up. Open `/api/health` a minute before any demo.
