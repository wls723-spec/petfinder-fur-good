# Writeup Outline (≤ 1,500 Words, English Draft)

> Target: Concise, evidence-backed narrative aligned to the 100-point rubric.

1. **Title & Hook (~60 words)**
   - *PawBoost: Zero-Server Pet Photo Coach & Micro-Fundraising Studio*
   - Problem: Rescuers lack both photo-quality feedback and zero-overhead micro-fundraising tools for long-stay pets.

2. **Data Science & Modeling (~450 words)**
   - **Task A — Pawpularity & 12 Composition Flags** (9,912 images): Stratified 5-Fold CV. Baseline (mean / 12-flag Ridge) vs. MobileNetV3-Small embeddings + Ridge/MLP ONNX head. Counterfactual coaching logic.
   - **Task B — Adoption Speed** (14,993 profiles): 5-Fold CV. Baseline (majority / logistic) vs. LightGBM on tabular + description sentiment/length + photo metadata. Evaluation via QWK & Ordinal MAE.
   - **Task C — Fundraising & Bot-Guard Calibration**: Calibrated on documented synthetic transaction/interaction logs with honest uncertainty intervals.
   - **Honest Error Analysis**: Where models fail (dark fur, cage bars, extreme aspect ratios, missing descriptions) and how UI handles edge cases.

3. **Impact, Viability & Abuse Prevention (~350 words)**
   - Who pays & why: Friends, family, and local community sponsoring a single meal (`RM5 / RM10 / RM20`) via shareable `#/card/<payload>` links.
   - Long-stay pets (high predicted `AdoptionSpeed`) receive tailored care goals.
   - Anti-bot/abuse: Client dwell-time + rate-limit + heuristic bot score, paired with Cloudflare Turnstile & Stripe Payment Links in production.

4. **Functionality, UX & Edge Cases (~250 words)**
   - End-to-end flow: Upload → 224×224 Canvas → ONNX Runtime Web (WASM) → Photo Coach → Shareable Card → Simulated Sponsorship Wall.
   - Edge cases handled: Corrupt/non-image files, tiny/huge images, empty descriptions, offline/fallback behavior.

5. **Operating Cost & Margin (~220 words)**
   - Static hosting ($0) + Client WASM inference ($0) → **< $0.10 per 1,000 active users**.
   - Model footprint: `< 10 MB` total. Margin comparison vs. server-side GPU/LLM APIs.

6. **Acknowledgments & Compliance (~120 words)**
   - Open-source stack, MIT/CC-BY-4.0 licensing, simulation disclaimers, AI assistant usage disclosure.
