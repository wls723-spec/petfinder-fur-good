# PawBoost — PetFinder.my AI Fur Good

> **Zero-server, browser-native pet fundraising & photo-coaching studio** built for the [PetFinder.my – AI Fur Good](https://www.kaggle.com) Kaggle Hackathon (2026-12-15 ~ 2027-02-28 UTC).

- **Live demo (GitHub Pages):** https://wls723-spec.github.io/petfinder-fur-good/
- **v1 training results & validation metrics:** [`docs/RESULTS.md`](docs/RESULTS.md)
- **ONNX bundle (in `web/models/`, 4.45 MB total):** `pawboost_vision.onnx` (3.58 MB), `adoption_speed.onnx` (0.87 MB)

## Core Idea
Rescuers and shelters upload a pet photo and short story. Everything runs **100% client-side in the browser** (zero inference server cost, static hosting only):

1. **Photo Coach (Pawpularity + 12 Composition Flags)**: Predicts photo appeal (0–100) and 12 composition flags (`Subject Focus`, `Eyes`, `Face`, `Near`, `Action`, `Accessory`, `Group`, `Collage`, `Human`, `Occlusion`, `Info`, `Blur`), then generates actionable counterfactual tips (e.g. *"Clearer eye contact & closer framing could add ~+8–12 Pawpularity"*).
2. **Adoption Speed Estimator**: Predicts expected adoption speed tier (`0: Same day` ~ `4: >100 days`) from profile attributes, description sentiment/length, and photo quality.
3. **Shareable Fundraising Card**: Encodes pet profile + story + ML insights into a compact URL hash (`#/card/<payload>`) with zero backend DB.
4. **Simulated Meal-Sponsorship Flow**: Demonstrates micro-donations (`RM5 / RM10 / RM20` tiers) with a `localStorage` demo ledger, sponsor wall, thank-you card, and client-side anti-bot/rate-limit guardrails (explicitly labeled **SIMULATION**).

## Repository Structure

```text
petfinder-fur-good/
├── README.md
├── STATUS.md                   # Current progress & next steps
├── docs/
│   ├── RESEARCH.md             # Competition rules, rubric, prior Kaggle solutions, strategy
│   ├── architecture.md         # Browser-ONNX + static URL-hash architecture
│   ├── cost_model.md           # Cost & margin model per 1,000 active users
│   ├── submission_checklist.md # Deliverables & compliance checklist
│   └── writeup_outline.md      # ≤1,500-word Kaggle Writeup outline (EN)
├── ml/                         # Feature extraction & ONNX export helpers (run on Kaggle)
│   ├── config.py
│   ├── features.py
│   └── export_onnx.py
├── notebook/                   # Kaggle Notebook generator & .ipynb
│   ├── generate_notebook.py
│   └── pawboost_kaggle_pipeline.ipynb
├── web/                        # Static web app (Cloudflare Pages / GitHub Pages ready)
│   ├── index.html
│   ├── styles.css
│   ├── package.json
│   └── src/
│       ├── app.js              # Hash router & UI controller
│       ├── codec.js            # URL-safe base64 payload encoder/decoder
│       ├── features.js         # 224x224 canvas resize & lightweight image/text features
│       ├── onnx_loader.js      # ONNX Runtime Web interface + explicit MOCK fallback
│       ├── ledger.js           # localStorage simulation ledger & bot-guard
│       └── samples.js          # CC/synthetic demo pet presets
└── tests/
    └── smoke.mjs               # Node smoke tests for web modules & validation
```

## Quick Start (Local)

> **Note:** Local environment is kept lightweight (no PyTorch/TensorFlow locally; all model training runs on Kaggle Notebooks).

```bash
# Run smoke tests
node tests/smoke.mjs

# Serve static web app locally (any static server works)
python3 -m http.server 4173 --directory web
# Open http://localhost:4173/#/studio
```

## License
- Code: MIT License (upon submission)
- Documentation: CC BY 4.0
- Note: Original Kaggle competition datasets are **not** redistributed in this repository.
