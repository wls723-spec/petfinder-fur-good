# Project Status — PawBoost (PetFinder.my AI Fur Good)

Last Updated: 2026-12-17

## Completed
- [x] Workspace initialized (`/home/jini/workspace/petfinder-fur-good`)
- [x] Competition research & prior Kaggle winning solution analysis (`docs/RESEARCH.md`)
- [x] Architecture, cost model, submission checklist, and writeup outline (`docs/*.md`)
- [x] Static web app 1st prototype (`web/`) with Studio → Photo Coach → Shareable Card → Simulated Sponsorship Wall
- [x] ONNX loader interface (`web/src/onnx_loader.js`) with explicit MOCK/STUB fallback
- [x] Kaggle Notebook pipeline skeleton (`notebook/pawboost_kaggle_pipeline.ipynb` + `ml/*.py`)
- [x] Smoke tests (`tests/smoke.mjs`)
- [x] Public GitHub repo `wls723-spec/petfinder-fur-good` (MIT code + CC BY 4.0 docs)
- [x] Kaggle login (wls723@gmail.com → Dumbduck / `leejinia`) and joined the competition (team #34)
- [x] **v1 training run** (`leejinia/pawboost-training-v1`, GPU T4, script kernel v5):
  - Pawpularity: MobileNetV3-Small embeddings + Ridge → RMSE 18.946 (mean 20.591), R² 0.153
  - 12 flags: per-flag LogisticRegression → macro F1 0.569
  - AdoptionSpeed: LightGBM regressor (8 features) → QWK 0.167; multiclass reference QWK 0.210
  - ONNX export: `pawboost_vision.onnx` 3.58 MB + `adoption_speed.onnx` 0.87 MB = **4.45 MB**
- [x] Real ONNX/WASM inference wired into `web/` (onnxruntime-web 1.31.1) and verified with Playwright
      (badge `ONNX WASM`; uploaded photo → Pawpularity 47 vs Python parity 47.33; flags Eyes/Face/Near ✓)

## Next Steps
1. Improve AdoptionSpeed features + CV (breed, state, maturity, health, photo count, description text).
2. Tune rare composition flags (class weights / thresholds) and add counterfactual "photo coach" lift.
3. Calibrate fundraising-range model from documented synthetic donation logs; add bot/abuse classifier.
4. Turn `leejinia/pawboost-training-v1` into the public Kaggle Notebook attached to the Writeup.
5. Deploy `web/` (Cloudflare Pages or GitHub Pages), record ≤3-min demo video, write ≤1,500-word Writeup.
