import { DEMO_PETS } from './samples.js';
import { encodeCardPayload, decodeCardPayload } from './codec.js';
import { preprocessBrowserImage, extractProfileFeatures } from './features.js';
import { InferenceEngine, COMPOSITION_FLAGS } from './onnx_loader.js';
import { SimulationLedger } from './ledger.js';

const root = document.getElementById('app-root');
const inferenceBadge = document.getElementById('inference-badge');

const engine = new InferenceEngine();
const ledger = new SimulationLedger();

let studioState = {
  selectedSampleId: DEMO_PETS[0].id,
  previewUrl: DEMO_PETS[0].avatarUrl,
  imageStats: DEMO_PETS[0].presetStats,
  imageTensor: null,
  profile: { ...DEMO_PETS[0] },
  insights: null,
  error: ''
};

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function updateModeBadge(mode) {
  if (!inferenceBadge) return;
  if (mode === 'ONNX') {
    inferenceBadge.textContent = 'Inference: ONNX WASM';
    inferenceBadge.className = 'badge badge-ok';
  } else {
    inferenceBadge.textContent = 'Inference: MOCK (ONNX pending)';
    inferenceBadge.className = 'badge badge-warn';
  }
}

async function runAnalysis() {
  const profileFeatures = extractProfileFeatures(studioState.profile);
  const insights = await engine.predict({
    imageStats: studioState.imageStats,
    imageTensor: studioState.imageTensor,
    profileFeatures
  });
  studioState.insights = insights;
  renderStudio();
}

function buildShareHash() {
  const p = studioState.profile;
  const ins = studioState.insights;
  const payload = {
    id: `${p.name.toLowerCase().replace(/[^a-z0-9]/g, '')}-${p.ageMonths}`,
    name: p.name,
    species: p.species,
    ageMonths: p.ageMonths,
    vaccinated: p.vaccinated,
    dewormed: p.dewormed,
    sterilized: p.sterilized,
    feeRM: p.feeRM,
    story: p.story,
    sampleId: studioState.selectedSampleId || 'koko-dog',
    pawpularity: ins.pawpularity,
    adoptionSpeed: ins.adoptionSpeed,
    adoptionSpeedLabel: ins.adoptionSpeedLabel,
    goalRM: ins.goalRM,
    expectedRangeRM: ins.expectedRangeRM
  };
  return `#/card/${encodeCardPayload(payload)}`;
}

function renderStudio() {
  const p = studioState.profile;
  const ins = studioState.insights;

  root.innerHTML = `
    <div class="grid-2">
      <section class="card">
        <h2>1. Pet Photo &amp; Profile</h2>
        <p class="muted">Pick a safe demo preset or upload a pet photo (processed 100% locally at 224×224).</p>

        <div class="preset-row">
          ${DEMO_PETS.map(
            (pet) => `<button type="button" class="btn preset-btn" data-sample="${pet.id}">${escapeHtml(pet.name)} (${pet.species})</button>`
          ).join('')}
        </div>

        <div class="preview-box">
          <img id="pet-preview-img" src="${escapeHtml(studioState.previewUrl)}" alt="Pet preview" />
          <div>
            <label class="form-field">
              <span>Upload Photo (JPG/PNG/WebP)</span>
              <input id="photo-upload" type="file" accept="image/*" />
            </label>
            <small class="muted">
              Brightness: ${studioState.imageStats.brightness} · Sharpness: ${studioState.imageStats.sharpness}
            </small>
          </div>
        </div>

        ${studioState.error ? `<div class="notice notice-err">${escapeHtml(studioState.error)}</div>` : ''}

        <form id="profile-form" class="form-grid">
          <label class="form-field">
            <span>Name</span>
            <input name="name" value="${escapeHtml(p.name)}" maxlength="40" required />
          </label>
          <label class="form-field">
            <span>Species</span>
            <select name="species">
              <option value="Dog" ${p.species === 'Dog' ? 'selected' : ''}>Dog</option>
              <option value="Cat" ${p.species === 'Cat' ? 'selected' : ''}>Cat</option>
            </select>
          </label>
          <label class="form-field">
            <span>Age (months)</span>
            <input name="ageMonths" type="number" min="0" max="240" value="${Number(p.ageMonths)}" />
          </label>
          <label class="form-field">
            <span>Adoption Fee (RM)</span>
            <input name="feeRM" type="number" min="0" max="2000" value="${Number(p.feeRM)}" />
          </label>
          <div class="checkbox-row">
            <label><input type="checkbox" name="vaccinated" ${p.vaccinated ? 'checked' : ''} /> Vaccinated</label>
            <label><input type="checkbox" name="dewormed" ${p.dewormed ? 'checked' : ''} /> Dewormed</label>
            <label><input type="checkbox" name="sterilized" ${p.sterilized ? 'checked' : ''} /> Sterilized</label>
          </div>
          <label class="form-field full">
            <span>Rescue Story</span>
            <textarea name="story" rows="3" maxlength="280">${escapeHtml(p.story)}</textarea>
          </label>
          <div class="form-field full">
            <button type="submit" class="btn btn-primary">Analyze Photo &amp; Update Card</button>
          </div>
        </form>
      </section>

      <section class="card">
        <h2>2. AI Photo Coach &amp; Card</h2>
        ${
          ins
            ? `
          <div class="metric-row">
            <div class="metric">
              <span class="metric-label">Pawpularity</span>
              <span class="metric-value">${ins.pawpularity}/100</span>
            </div>
            <div class="metric">
              <span class="metric-label">Adoption Speed</span>
              <span class="metric-value">Tier ${ins.adoptionSpeed}</span>
            </div>
            <div class="metric">
              <span class="metric-label">Care Goal</span>
              <span class="metric-value">RM ${ins.goalRM}</span>
            </div>
          </div>

          <p class="muted">
            <strong>Forecast:</strong> ${escapeHtml(ins.adoptionSpeedLabel)} ·
            Calibrated 14-day fundraising range: <strong>RM ${ins.expectedRangeRM[0]} – RM ${ins.expectedRangeRM[1]}</strong>
          </p>

          <h3>12 Composition Flags</h3>
          <div class="flags-grid">
            ${COMPOSITION_FLAGS.map((flag) => {
              const active = Boolean(ins.flags[flag]);
              return `<div class="flag-chip ${active ? 'active' : ''}"><span>${escapeHtml(flag)}</span><span>${active ? '✓' : '—'}</span></div>`;
            }).join('')}
          </div>

          <h3>Photo Coach Recommendations</h3>
          <ul class="tips-list">
            ${ins.tips.map((t) => `<li>${escapeHtml(t)}</li>`).join('')}
          </ul>

          <div class="preset-row">
            <a id="open-card-btn" class="btn btn-accent" href="${buildShareHash()}">Open Shareable Card →</a>
            <button id="copy-link-btn" type="button" class="btn">Copy Share URL</button>
          </div>
          <p id="copy-status" class="muted"></p>
        `
            : `<p class="muted">Click "Analyze Photo &amp; Update Card" to run browser inference.</p>`
        }
      </section>
    </div>
  `;

  // Bind preset buttons
  root.querySelectorAll('.preset-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const found = DEMO_PETS.find((x) => x.id === btn.dataset.sample);
      if (!found) return;
      studioState.selectedSampleId = found.id;
      studioState.previewUrl = found.avatarUrl;
      studioState.imageStats = found.presetStats;
      studioState.imageTensor = null;
      studioState.profile = { ...found };
      studioState.error = '';
      runAnalysis();
    });
  });

  // Bind file upload
  const uploadInput = document.getElementById('photo-upload');
  uploadInput?.addEventListener('change', (ev) => {
    const file = ev.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      studioState.error = 'Please upload a valid image file (JPG, PNG, WebP).';
      renderStudio();
      return;
    }
    const objUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      try {
        const { stats, tensor } = preprocessBrowserImage(img);
        studioState.selectedSampleId = '';
        studioState.previewUrl = objUrl;
        studioState.imageStats = stats;
        studioState.imageTensor = tensor;
        studioState.error = '';
        runAnalysis();
      } catch {
        studioState.error = 'Could not decode this image in canvas.';
        renderStudio();
      }
    };
    img.onerror = () => {
      studioState.error = 'Corrupt or unsupported image file.';
      renderStudio();
    };
    img.src = objUrl;
  });

  // Bind profile form
  const form = document.getElementById('profile-form');
  form?.addEventListener('submit', (ev) => {
    ev.preventDefault();
    const fd = new FormData(form);
    studioState.profile = {
      ...studioState.profile,
      name: String(fd.get('name') || 'Buddy').trim(),
      species: String(fd.get('species') || 'Dog'),
      ageMonths: Number(fd.get('ageMonths') || 0),
      feeRM: Number(fd.get('feeRM') || 0),
      vaccinated: fd.get('vaccinated') === 'on',
      dewormed: fd.get('dewormed') === 'on',
      sterilized: fd.get('sterilized') === 'on',
      story: String(fd.get('story') || '').trim()
    };
    runAnalysis();
  });

  // Copy share link
  const copyBtn = document.getElementById('copy-link-btn');
  copyBtn?.addEventListener('click', async () => {
    const fullUrl = `${window.location.origin}${window.location.pathname}${buildShareHash()}`;
    const statusEl = document.getElementById('copy-status');
    try {
      await navigator.clipboard.writeText(fullUrl);
      if (statusEl) statusEl.textContent = 'Shareable card link copied to clipboard!';
    } catch {
      if (statusEl) statusEl.textContent = `Share URL: ${fullUrl}`;
    }
  });
}

function renderCardView(token) {
  let card;
  try {
    card = decodeCardPayload(token);
  } catch {
    root.innerHTML = `
      <div class="card">
        <h2>Invalid Card Link</h2>
        <p class="muted">This shareable payload could not be decoded.</p>
        <a class="btn btn-primary" href="#/studio">Back to Studio</a>
      </div>
    `;
    return;
  }

  const preset = DEMO_PETS.find((x) => x.id === card.sampleId) || DEMO_PETS[0];
  const stats = ledger.getCardStats(card.id);
  const pct = Math.min(100, Math.round((stats.totalRM / Math.max(1, card.goalRM)) * 100));

  root.innerHTML = `
    <div class="grid-2">
      <section class="card">
        <div class="preview-box">
          <img src="${escapeHtml(preset.avatarUrl)}" alt="${escapeHtml(card.name)}" />
          <div>
            <h1 style="margin-bottom:4px;">${escapeHtml(card.name)}</h1>
            <p class="muted" style="margin:0;">
              ${escapeHtml(card.species)} · ${Number(card.ageMonths)} months ·
              ${card.vaccinated ? 'Vaccinated' : 'Needs vaccine'} ·
              ${card.sterilized ? 'Sterilized' : 'Unsterilized'}
            </p>
          </div>
        </div>
        <p>${escapeHtml(card.story || 'Waiting for a loving forever home.')}</p>

        <div class="metric-row">
          <div class="metric">
            <span class="metric-label">Pawpularity</span>
            <span class="metric-value">${Number(card.pawpularity)}/100</span>
          </div>
          <div class="metric">
            <span class="metric-label">Adoption Tier</span>
            <span class="metric-value">${Number(card.adoptionSpeed)}</span>
          </div>
          <div class="metric">
            <span class="metric-label">Raised (Sim)</span>
            <span class="metric-value">RM ${stats.totalRM}</span>
          </div>
        </div>

        <div class="progress-track">
          <div class="progress-fill" style="width:${pct}%"></div>
        </div>
        <p class="muted">RM ${stats.totalRM} raised of RM ${Number(card.goalRM)} care goal (${pct}%)</p>

        <a class="btn" href="#/studio">← Create Another Card</a>
      </section>

      <section class="card">
        <h2>Sponsor a Meal (Simulation)</h2>
        <div class="notice notice-sim">
          <strong>SIMULATION MODE:</strong> No real payment is processed. In production, buttons link to PetFinder.my / Stripe Payment Links protected by Cloudflare Turnstile.
        </div>

        <div class="form-grid" style="margin-bottom:12px;">
          <label class="form-field">
            <span>Your Name</span>
            <input id="donor-name" placeholder="Kind Friend" maxlength="40" />
          </label>
          <label class="form-field">
            <span>Encouragement Note</span>
            <input id="donor-note" placeholder="Stay strong!" maxlength="120" />
          </label>
        </div>

        <div class="preset-row">
          <button type="button" class="btn btn-primary donate-btn" data-amt="5">🍲 RM 5 (1 Meal)</button>
          <button type="button" class="btn btn-primary donate-btn" data-amt="10">🥣 RM 10 (2 Meals)</button>
          <button type="button" class="btn btn-accent donate-btn" data-amt="20">❤️ RM 20 (Care Pack)</button>
        </div>
        <div id="donate-feedback"></div>

        <h3 style="margin-top:16px;">Sponsor Wall (${stats.count})</h3>
        <div>
          ${
            stats.entries.length === 0
              ? '<p class="muted">Be the first simulated sponsor on this card!</p>'
              : stats.entries
                  .slice()
                  .reverse()
                  .map(
                    (e) => `
                  <div class="wall-item">
                    <div>
                      <strong>${escapeHtml(e.donorName)}</strong>
                      <div class="muted">${escapeHtml(e.note)}</div>
                    </div>
                    <strong>RM ${e.amountRM}</strong>
                  </div>`
                  )
                  .join('')
          }
        </div>
      </section>
    </div>
  `;

  root.querySelectorAll('.donate-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const amountRM = Number(btn.dataset.amt);
      const donorName = document.getElementById('donor-name')?.value || '';
      const note = document.getElementById('donor-note')?.value || '';
      const res = ledger.addSimulatedDonation({ cardId: card.id, amountRM, donorName, note });
      if (!res.ok) {
        const fb = document.getElementById('donate-feedback');
        if (fb) fb.innerHTML = `<div class="notice notice-err">${escapeHtml(res.reason)}</div>`;
        return;
      }
      renderCardView(token);
    });
  });
}

function handleRoute() {
  const hash = window.location.hash || '#/studio';
  if (hash.startsWith('#/card/')) {
    renderCardView(hash.slice('#/card/'.length));
  } else {
    renderStudio();
  }
}

async function bootstrap() {
  const mode = await engine.init();
  updateModeBadge(mode);
  await runAnalysis();
  window.addEventListener('hashchange', handleRoute);
  handleRoute();
}

bootstrap();
