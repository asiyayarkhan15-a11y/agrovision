# AGROVision API Contract — v1

The agreement between the mobile app and the Flask backend.
**Once frozen, neither side changes a field name or type without updating this file first.**

- Base URL (local): `http://<laptop-ip>:5000`
- Base URL (deployed): `https://<name>.onrender.com`
- All responses are JSON. All confidences are percentages from `0` to `100`, rounded to 1 decimal.
- The backend returns **keys** (e.g. `wheat_leaf_rust`, `rice`). The app turns keys into English or
  Urdu display names using its own `en.json` / `ur.json` files.

---

## 1. Health check

`GET /api/health`

**200**
```json
{
  "status": "ok",
  "models": {
    "disease": "agrovision_v4",
    "crop": "crop_recommender_v1"
  }
}
```

---

## 2. Crop recommendation

`POST /api/recommend-crop`
`Content-Type: application/json`

### Request
All 7 fields are required numbers.

| Field | Unit | Meaning |
|---|---|---|
| `N` | kg/ha | Nitrogen in soil |
| `P` | kg/ha | Phosphorus in soil |
| `K` | kg/ha | Potassium in soil |
| `temperature` | °C | **Average** temperature for the season — not a live reading |
| `humidity` | % | Average relative humidity |
| `ph` | 0–14 | Soil pH |
| `rainfall` | mm | **Seasonal/annual** rainfall — not today's rain |

```json
{ "N": 90, "P": 42, "K": 43, "temperature": 21, "humidity": 82, "ph": 6.5, "rainfall": 203 }
```

### 200 — success
```json
{
  "recommendations": [
    { "crop": "rice",  "confidence": 88.5 },
    { "crop": "maize", "confidence": 11.5 }
  ],
  "warnings": [],
  "model_version": "crop_recommender_v1"
}
```
- At most **3** recommendations, sorted by confidence, highest first.
- Only crops with confidence **≥ 10** are included — but **always at least 1**.
- `crop` is one of the 18 keys: `apple, banana, blackgram, chickpea, cotton, grapes, kidneybeans,
  lentil, maize, mango, mothbeans, mungbean, muskmelon, orange, pigeonpeas, pomegranate, rice,
  watermelon`.
- `warnings` lists inputs **outside the range seen in training**. The request still succeeds, but the
  app should show the warning, because the recommendation is less reliable.
  ```json
  "warnings": [ { "field": "ph", "value": 11.2, "min": 3.5, "max": 9.9 } ]
  ```

---

## 3. Disease detection

`POST /api/detect-disease`
`Content-Type: multipart/form-data`

### Request
| Field | Required | Value |
|---|---|---|
| `image` | yes | JPEG or PNG photo of one leaf, max 10 MB |
| `crop` | recommended | `wheat`, `rice` or `cotton` — the crop the farmer selected |

When `crop` is sent, the backend only considers that crop's diseases. This is more accurate and
prevents answers like "rice disease" for a wheat photo.

### 200 — success
```json
{
  "status": "ok",
  "crop": "wheat",
  "prediction": {
    "label": "wheat_leaf_rust",
    "is_healthy": false,
    "confidence": 97.4
  },
  "top3": [
    { "label": "wheat_leaf_rust",   "confidence": 97.4 },
    { "label": "wheat_stripe_rust", "confidence": 2.1 },
    { "label": "wheat_healthy",     "confidence": 0.5 }
  ],
  "treatment": null,
  "model_version": "agrovision_v4"
}
```

`status` tells the app which screen to show:

| `status` | Meaning | App shows |
|---|---|---|
| `ok` | Confident answer | Disease result + treatment |
| `not_confident` | Top confidence below **60** | 40-60: "Most likely: …" with example photos to compare; below 40: "Not sure — please retake the photo" + `top3` |
| `unclear_image` | Photo is too blurry to judge | "Photo is blurry — please retake" (`prediction` and `top3` are `null`) |
| `not_leaf` | CLIP leaf check: not a leaf (see `docs/LEAF_CHECK.md`) | "Please use a picture of a valid leaf." (`prediction` and `top3` are `null`) |
| `wrong_crop` | CLIP crop check: a leaf, but of another plant than the selected crop | "This does not look like a wheat leaf" (`prediction` and `top3` are `null`) |

The 14 `label` keys:

| Crop | Labels |
|---|---|
| cotton | `cotton_bacterial_blight`, `cotton_curl_virus`, `cotton_fusarium_wilt`, `cotton_healthy` |
| rice | `rice_bacterial_leaf_blight`, `rice_brown_spot`, `rice_healthy`, `rice_leaf_blast`, `rice_leaf_scald`, `rice_narrow_brown_spot` |
| wheat | `wheat_healthy`, `wheat_leaf_rust`, `wheat_septoria`, `wheat_stripe_rust` |

### `treatment`
`null` until the treatment database is added (Step 3). Its shape is fixed now so the app can be built
against it. It is also `null` for healthy labels.

```json
"treatment": {
  "organic":    { "en": ["..."], "ur": ["..."] },
  "chemical":   { "en": ["..."], "ur": ["..."] },
  "prevention": { "en": ["..."], "ur": ["..."] },
  "source": "Name of the agricultural extension source"
}
```

---

## 4. Errors

Every error uses the same shape:

```json
{ "error": { "code": "invalid_input", "message": "Missing fields: ph, rainfall", "fields": ["ph", "rainfall"] } }
```

| HTTP | `code` | When |
|---|---|---|
| 400 | `invalid_input` | Missing or non-numeric field, bad `crop` value |
| 400 | `no_image` | No `image` field in the upload |
| 400 | `bad_image` | File is not a readable JPEG/PNG |
| 404 | `not_found` | Wrong address, e.g. `/api/recomend-crop` |
| 405 | `method_not_allowed` | Wrong method, e.g. `GET` on a `POST` endpoint |
| 413 | `image_too_large` | Image over 10 MB |
| 500 | `server_error` | Anything unexpected |
