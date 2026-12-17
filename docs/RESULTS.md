# PawBoost v1 — Training & Inference Results (2026-12-17)

## Run
- Kaggle kernel: `leejinia/pawboost-training-v1` (version 5, GPU T4 x2, private script kernel)
  - URL: https://www.kaggle.com/code/leejinia/pawboost-training-v1
- Data (competition source `petfinder-ai-fur-good`, mounted under `/kaggle/input/competitions/petfinder-ai-fur-good/`):
  - `petfinder-pawpularity-score` — 9,912 photos + 12 composition flags + Pawpularity
  - `petfinder-adoption-prediction` — 14,993 profiles + AdoptionSpeed (0–4)
- Exported models (in `web/models/`):
  - `pawboost_vision.onnx` — 3,751,425 bytes (3.58 MB) — MobileNetV3-Small backbone (frozen, ImageNet) + Ridge/Logistic linear heads
  - `adoption_speed.onnx` — 917,238 bytes (0.87 MB) — LightGBM regressor → expected AdoptionSpeed
  - **Total: 4,668,663 bytes = 4.45 MB (< 10 MB browser budget)**
- Outputs: `metrics.json`, `pawboost_heads.json`, `paw_embeddings.npy` (kernel working dir)

## Task A — Pawpularity (5-fold stratified CV on 10 quantile bins, n = 9,912)

| Model | RMSE | MAE | R² |
|---|---:|---:|---:|
| Mean baseline | 20.591 | 15.426 | 0.000 |
| 12 flags only — Ridge | 20.593 | 15.423 | 0.000 |
| MobileNetV3-Small embeddings — Ridge (α=300) | 18.946 | 14.066 | 0.153 |
| Embeddings + 12 flags — Ridge | 18.940 | 14.062 | 0.154 |

Takeaways
- The 12 hand-labelled flags carry almost no linear signal for Pawpularity (same as mean baseline) → photo pixels matter.
- A frozen MobileNetV3-Small embedding already beats the mean baseline by ~1.65 RMSE (R² 0.153) with a 3.6 MB ONNX bundle and zero training cost.
- Honest limitation: R² 0.153 is modest; fine-tuning the backbone or a stronger teacher could improve it later.

## Task A — 12 composition flags (5-fold CV, per-flag LogisticRegression on embeddings, C=0.05)

| Flag | pos rate | majority F1 | model F1 |
|---|---:|---:|---:|
| Subject Focus | 0.028 | 0.000 | 0.093 |
| Eyes | 0.773 | 0.872 | 0.882 |
| Face | 0.904 | 0.950 | 0.952 |
| Near | 0.862 | 0.926 | 0.955 |
| Action | 0.010 | 0.000 | 0.000 |
| Accessory | 0.068 | 0.000 | 0.288 |
| Group | 0.129 | 0.000 | 0.556 |
| Collage | 0.050 | 0.000 | 0.799 |
| Human | 0.166 | 0.000 | 0.759 |
| Occlusion | 0.172 | 0.000 | 0.702 |
| Info | 0.061 | 0.000 | 0.673 |
| Blur | 0.070 | 0.000 | 0.173 |

- Macro F1 = 0.569.
- Frequent flags (Eyes/Face/Near) are strong (F1 0.88–0.96). Rare flags (Action 0.0%, Subject Focus 2.8%, Blur 7.0%) are weak — threshold/class-weight tuning is the next improvement. The app should treat low-confidence rare-flag tips as suggestions (it currently only gives tips on Eyes/Near/Blur/Occlusion).

## Task B — Adoption Speed (5-fold CV, n = 14,993; 8 single-profile features)

Features (single-profile only, no RescuerID group leakage, aligned with `web/src/features.js`):
`is_dog`, `age_months`, `vaccinated`, `dewormed`, `sterilized`, `fee_rm`, `desc_chars`, `desc_words`

| Model | QWK | macro-F1 | MAE | Acc |
|---|---:|---:|---:|---:|
| Majority class (4) | 0.000 | — | — | — |
| LightGBM regressor → rounded (exported) | 0.167 | — | 0.967 | — |
| LightGBM multiclass (reference) | 0.210 | 0.278 | — | 0.354 |

- Honest limitation: with only these 8 attributes QWK is low (0.17–0.21). Adding breed/state/maturity/health/photo-count and description/TF-IDF features is the obvious next step; the model is exported as an expected-speed regressor (ONNX output `variable` [N,1]).

## Browser integration (ONNX Runtime Web 1.31.1, WASM, CDN)

- `web/index.html` loads `onnxruntime-web@1.31.1/dist/ort.min.js`.
- `web/src/onnx_loader.js` v2:
  - `pawboost_vision.onnx` → outputs `pawpularity` [N,1] (0–100) and `flags` [N,12] probabilities (sigmoid included)
  - `adoption_speed.onnx` → input `input` [N,8] (order above) → expected speed (rounded & clipped 0–4 in JS)
  - If model files are missing or inference fails → explicit `MOCK` badge + deterministic heuristic fallback
- Playwright (Chromium headless) check on a local static server (Python http.server):
  - badge: `Inference: ONNX WASM`
  - uploaded one Pawpularity test photo (`0007de18844b0dbbb5e1f607da0606e0.jpg`, human label Pawpularity=63):
    - JS: Pawpularity 47 → Python onnxruntime with the same BILINEAR crop gives 47.33 ✔
    - flags: Eyes ✓ Face ✓ Near ✓ (human labels: Eyes/Face/Near=1, Group=1 — Group missed)
    - AdoptionSpeed predicted Tier 3 for the default profile (age 36 mo, vaccinated/sterilized/dewormed, fee 0)
- Tests: `node tests/smoke.mjs` → `ALL_SMOKE_TESTS_PASSED` after loader changes.

## Next steps
1. Improve AdoptionSpeed features + CV (breed, state, maturity, health, photo count, description text TF-IDF).
2. Improve rare-flag detection (class weights / threshold tuning) and add "photo coach" expected lift (counterfactual on flags).
3. Calibrate the fundraising range model (documented synthetic donation logs) and add bot/abuse classifier.
4. Convert the script kernel into the public Kaggle Notebook (writeup attachment) and run end-to-end there.
5. Deploy `web/` to Cloudflare Pages / GitHub Pages, record the ≤3-min demo video, write the ≤1,500-word Writeup.
