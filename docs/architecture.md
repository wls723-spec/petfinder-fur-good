# PawBoost System Architecture

## 1. High-Level Overview

PawBoost is a **100% static, client-side web application** backed by **offline-trained ONNX models** produced in a reproducible Kaggle Notebook. There is **no backend application server, no GPU inference API, and no database**.

```text
[Kaggle Notebook (Offline Training)]
  ├── Pawpularity (9,912 photos) ──▶ MobileNetV3-Small (ONNX, ~2.5MB) + Ridge/MLP Head
  ├── 12 Composition Flags       ──▶ Multi-label Head (ONNX, <0.5MB)
  ├── Adoption Speed (14,993)    ──▶ LightGBM Tabular+Text (ONNX, <0.5MB)
  └── Fundraising Calibrator     ──▶ Synthetic Log Ridge/Calibrator (JSON/ONNX)
            │
            ▼  (Exported weights < 10 MB total)
[Static Hosting: Cloudflare Pages / GitHub Pages ($0)]
            │
            ▼
[User Browser (Zero-Server Runtime)]
  ├── 1. Image Preprocessing: Canvas resize to 224×224 + RGB normalization + pixel stats
  ├── 2. ONNX Runtime Web (WASM): Runs local inference (falls back to explicit MOCK mode if absent)
  ├── 3. Photo Coach Engine: Computes counterfactual score gains for missing composition flags
  ├── 4. Hash Router (#/studio, #/card/<payload>): URL-safe base64 state encoding
  └── 5. Simulation Ledger + Bot Guard: localStorage donation wall + rate-limit/bot heuristics
```

## 2. Browser ML Inference Pipeline (`web/src/onnx_loader.js`)

1. **Image Normalization (`features.js`)**:
   - Decodes user-uploaded image (`<img>` / `createImageBitmap`), resizes to `224×224` using offscreen `<canvas>`.
   - Computes lightweight pixel heuristics (brightness, contrast, edge sharpness/Laplacian variance proxy, center-crop brightness ratio) that both feed the fallback heuristic and serve as sanity checks for corrupt/blank images.
   - Extracts `[1, 3, 224, 224]` ImageNet-normalized `Float32Array` tensor for ONNX Runtime Web.
2. **Model Loading & Graceful Fallback**:
   - Checks for `./models/pawpularity.onnx`, `./models/flags12.onnx`, and `./models/adoption_speed.onnx`.
   - If `onnxruntime-web` (`window.ort`) and `.onnx` files are available, executes real WASM inference.
   - If `.onnx` files are not yet deployed, switches to **explicit `MOCK / STUB` mode** with a visible UI badge (`Inference Mode: MOCK (ONNX weights pending)`) so the full product UX can be tested and demonstrated end-to-end without silent deception.

## 3. Serverless Card Sharing (`web/src/codec.js`)

- Route `#/studio`: Pet upload, profile form, live ML analysis, photo coach tips, and card generator.
- Route `#/card/<payload>`: Decodes a URL-safe base64 JSON payload containing:
  - Pet metadata (`name`, `species`, `ageMonths`, `vaccinated`, `sterilized`, `feeRM`, `story`)
  - ML outputs (`pawpularity`, `adoptionSpeed`, `flags`, `goalRM`)
  - Optional preset sample ID (`sampleId`) or compact client-side thumbnail key.
- Because no database exists, anyone opening the shared URL sees the exact same card and can interact with the **simulated** meal-sponsorship tiers (`RM5 / RM10 / RM20`).

## 4. Anti-Bot & Abuse Prevention Design

- **Client-side Guardrails (`ledger.js`)**:
  - Minimum interaction dwell time check, per-session cooldown (rate-limit), duplicate message detection, and abnormal burst detection.
  - Lightweight bot-risk scoring (trained/calibrated in Kaggle Notebook on synthetic human vs. bot interaction logs).
- **Production Deployment Recommendation**:
  - Cloudflare Turnstile (free tier) + Stripe Payment Links / PetFinder.my native donation checkout for real-world deployment.
