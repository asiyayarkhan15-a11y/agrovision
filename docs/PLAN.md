# AGROVision — 40% Milestone Plan

**Goal:** show 40% of the project working at the milestone evaluation (~15 Oct 2026).
**Built by:** Asiya Khan (solo). **Started:** 15 Sep 2026.

Status: ✅ done · 🔄 in progress · ⬜ not started · ⭐ optional (only if ahead)

---

## What the 40% includes

| In scope | Out of scope (next phase) |
|---|---|
| Disease detection (wheat, rice, cotton — 14 classes) | Yield prediction |
| Crop recommendation (18 crops) | User profiles, scan history |
| Treatment advice for detected diseases | GPS location |
| Flask REST API on the laptop (phone connects over Wi-Fi) | Online deployment (Render) |
| Mobile app screens connected to the API | Wheat & sugarcane in crop recommendation |
| Urdu support (labels, crop & disease names) | IoT sensors, offline mode |
| Supabase login: sign up, log in, password reset, stay logged in, guest | |
| ⭐ Weather card (OpenWeatherMap) | |

---

## Week 1 — Setup, data, models, backend

| Day | Date | Task | Status |
|---|---|---|---|
| 1 | Tue 15 Sep | Setup: Python 3.11, Git + private GitHub repo, Kaggle, Colab, Expo app scaffold | ✅ |
| 2 | Wed 16 Sep | Datasets on Kaggle; data prep (375 duplicates removed, 5,228 images); disease model v1 **92.6%**; v2 experiment rejected; crop model **99.7%**; API contract; backend written | ✅ |
| 3 | Thu 17 Sep | Run backend locally + 3 tests ✅; push. **Render deploy dropped 20 Sep — the backend runs on the laptop and the phone reaches it over Wi-Fi.** The app now auto-detects the laptop's address (Expo host) and Profile has a server address + connection test | ✅ |
| 4 | Fri 18 Sep | App foundation: navigation, colours from mockups, API client (one place for the server URL), `en.json` / `ur.json` set up; Home screen (static) — **done early on 17 Sep** | ✅ |
| 4b | Thu 17 Sep | Welcome (swipe) + Log in / Sign up screens; **Supabase Authentication** (email/password, reset link, stay logged in, guest) — tested on phone | ✅ |
| 5 | Sat 19 Sep | Soil input screen (7 fields, units, validation) → calls `/api/recommend-crop` — built 20 Sep | 🔄 |
| 6 | Sun 20 Sep | Crop result screen: top crops, confidence bars, out-of-range warnings, loading + error states — built, needs phone test | 🔄 |
| 7 | Mon 21 Sep | **Buffer** / catch-up. Start collecting field test photos | ⬜ |

## Week 2 — Disease flow, treatments, Urdu

| Day | Date | Task | Status |
|---|---|---|---|
| 8 | Tue 22 Sep | Disease screen: pick crop (wheat/rice/cotton) → camera or gallery → upload to `/api/detect-disease` — built 20 Sep | 🔄 |
| 9 | Wed 23 Sep | Result screen for all 3 statuses: `ok`, `not_confident` (retake + top 3), `unclear_image` (retake) — built, needs phone test | 🔄 |
| 10 | Thu 24 Sep | Treatment research: organic, chemical, prevention for the **11 diseases**, from agricultural extension sources — **no invented dosages** — done 20 Sep (IRRI, AHDB, WSU, NMSU, NC State, CottonInfo, Plantwise Pakistan) | ✅ |
| 11 | Fri 25 Sep | `backend/data/treatments.json` served in the API; Treatment screen in app — built 20 Sep, needs phone test | 🔄 |
| 12 | Sat 26 Sep | Urdu: translate labels, crop & disease names, treatments; RTL; language switch | ⬜ |
| 13 | Sun 27 Sep | Field test set (10–15 real photos per class) → evaluate → **real-world accuracy number** | ⬜ |
| 14 | Mon 28 Sep | **Buffer.** Full end-to-end test on phone using mobile data | ⬜ |

## Week 3 — Complete the app

| Day | Date | Task | Status |
|---|---|---|---|
| 15 | Tue 29 Sep | ⭐ Weather card on Home (OpenWeatherMap) — display & advice only, **never** a crop-model input | ⬜ |
| 16 | Wed 30 Sep | General farming tips screen (irrigation, fertilizer, pest control) in EN + UR | ⬜ |
| 17 | Thu 1 Oct | Polish screens to match the mockups (splash, "Analyzing..." screen) | ⬜ |
| 18 | Fri 2 Oct | Robustness: no Wi-Fi, laptop IP changed, backend not started, timeouts | ⬜ |
| 19 | Sat 3 Oct | ⭐ Model improvement only if ahead: more septoria images, or add maize/potato | ⬜ |
| 20–21 | Sun 4 – Mon 5 Oct | **Buffer** | ⬜ |

## Week 4 — Freeze, build, document, rehearse

| Day | Date | Task | Status |
|---|---|---|---|
| 22 | Tue 6 Oct | **Feature freeze.** Bug fixes only from here | ⬜ |
| 23 | Wed 7 Oct | Bug fixes | ⬜ |
| 24 | Thu 8 Oct | Build APK with EAS; install and test on phone using mobile data | ⬜ |
| 25 | Fri 9 Oct | Record demo video of every feature (backup if the live demo fails) | ⬜ |
| 26 | Sat 10 Oct | Report: results tables, experiments (v1 vs v2), datasets + licenses, limitations | ⬜ |
| 27 | Sun 11 Oct | Slides: 40% table, architecture, confusion matrix, roadmap | ⬜ |
| 28 | Mon 12 Oct | Rehearse demo 3× out loud; practise viva questions | ⬜ |
| — | 13–15 Oct | **Untouched buffer** before evaluation | ⬜ |

---

## Rules

1. **If a day slips, cut a feature — never the buffer.**
2. **One change per training run**, and keep the last working model.
3. **No new features after Day 22.**
3b. **Demo setup:** laptop and phone on the same network (bring a hotspot). Start the backend BEFORE the
   demo, then Profile → Test connection. Deploying online was dropped on 20 Sep.
4. **Live weather is never fed into the crop model** — it expects seasonal averages.
5. **Asiya commits and pushes to GitHub herself.**

## Decisions to explain in the report

- **Supabase (Postgres) replaces Firebase** for authentication and storage, although the proposal named
  Firebase Auth. Reason: relational tables for profiles, scan history and yield records, so the report can
  show an ER diagram and SQL schema, with Row Level Security per farmer. Tell the supervisor before the milestone.
- Free Supabase projects pause after 7 days without activity — open the dashboard weekly and on demo day.

## Findings to put in the report

- Two of three public crop-recommendation datasets were **random noise** (Random Forest at chance level) — rejected.
- **375 duplicate images** removed, incl. 83 that leaked between the rice dataset's own train/validation split.
- Wheat leaf-rust photos all had **black backgrounds**; the same source's healthy photos were included so the model couldn't use background as a shortcut.
- **v2 experiment:** raising the fine-tuning learning rate 1e-5 → 1e-4 dropped rice accuracy 90.5% → ~67%; v1 kept.
- Test accuracy (92.6%) is on images from the same datasets; the **field test set** gives the real-world number.
- **Open question (20 Sep):** served through the Flask API, rice leaf blast was correct on only 9/20 dataset
  images (confused with narrow brown spot, healthy, brown spot), below the 76% recall the Kaggle test reported.
  Cotton bacterial blight was 12/12 and rice brown spot 9/12. Check the TFLite model over the whole test split
  and compare its preprocessing with the training notebook's before Day 13.

## How to resume in a new chat

Say **"continue"**. Claude reads its notes and this file, checks the repo, and starts from the first ⬜ / 🔄 task.
Update the Status column as tasks finish.
