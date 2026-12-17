# Kaggle Submission & Compliance Checklist

**Deadline**: 2027-02-28 23:59 UTC (2027-03-01 08:59 KST)  
**Live Maintenance Window**: Keep live URL online through **2027-04-30** (award announcement).

## A. Required Deliverables
- [ ] **Kaggle Writeup** (`≤ 1,500 words`, English): Problem, ML modeling, Impact/Viability, Cost/Margin, Error Analysis, AI-tool disclosure.
- [ ] **Media Gallery**: Cover image, clean UI screenshots, **≤ 3-minute YouTube Demo Video** (unlisted or public).
- [ ] **Public Kaggle Notebook**: Reproducible end-to-end training + CV + baseline comparison + error analysis + ONNX export (`/kaggle/input/...`).
- [ ] **Public Live Web App URL**: Hosted on Cloudflare Pages / GitHub Pages, connected to real exported ONNX models (no broken links, no localhost).
- [ ] **Public GitHub Repository**: MIT License (code), CC BY 4.0 (docs).
- [ ] **Cost & Fundraising Estimate**: Documented per 1,000 active users.

## B. Hard Compliance Rules
- [ ] **No raw competition datasets** committed to GitHub (`data/raw` in `.gitignore`).
- [ ] **No scraping/copying** `petfinder.my` live site or app.
- [ ] **No API keys, tokens, or passwords** in code, notebooks, or writeup.
- [ ] **Clear SIMULATION labels** on all mock payment / sponsor dashboard / synthetic log features.
- [ ] **Demo images**: Only starter dataset photos or CC-licensed images (e.g., Oxford-IIIT Pets) — no unverified copyrighted images or real sponsor logos.
- [ ] **AI Agent Assistance Disclosure**: Document AI coding assistant usage in the final Writeup/README as required for winners.
