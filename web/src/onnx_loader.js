/**
 * ONNX Runtime Web loader interface + explicit MOCK/STUB fallback.
 *
 * When real .onnx weights are placed in ./models/ and onnxruntime-web is loaded,
 * this module runs WASM inference. Until then, it runs deterministic heuristic
 * stubs and reports mode = 'MOCK' so the UI displays a clear warning badge.
 */

export const COMPOSITION_FLAGS = [
  'Subject Focus',
  'Eyes',
  'Face',
  'Near',
  'Action',
  'Accessory',
  'Group',
  'Collage',
  'Human',
  'Occlusion',
  'Info',
  'Blur'
];

export const ADOPTION_SPEED_LABELS = {
  0: 'Same Day (Very Fast)',
  1: '1–7 Days (Fast)',
  2: '8–30 Days (Moderate)',
  3: '31–90 Days (Slow)',
  4: '100+ Days (Long-Stay Priority)'
};

const MODEL_PATHS = {
  vision: './models/pawboost_vision.onnx',
  adoptionSpeed: './models/adoption_speed.onnx'
};

export class InferenceEngine {
  constructor() {
    this.mode = 'MOCK'; // 'ONNX' | 'MOCK'
    this.sessions = {};
  }

  async init() {
    const ort = typeof globalThis !== 'undefined' ? globalThis.ort : null;
    if (!ort || typeof fetch !== 'function') {
      this.mode = 'MOCK';
      return this.mode;
    }

    try {
      const headChecks = await Promise.all(
        Object.values(MODEL_PATHS).map((p) =>
          fetch(p, { method: 'HEAD' })
            .then((r) => r.ok)
            .catch(() => false)
        )
      );
      if (headChecks[0]) {
        this.sessions.vision = await ort.InferenceSession.create(MODEL_PATHS.vision, {
          executionProviders: ['wasm']
        });
        if (headChecks[1]) {
          this.sessions.adoptionSpeed = await ort.InferenceSession.create(MODEL_PATHS.adoptionSpeed, {
            executionProviders: ['wasm']
          });
        }
        this.mode = 'ONNX';
      } else {
        this.mode = 'MOCK';
      }
    } catch (err) {
      console.warn('ONNX init failed, using MOCK:', err);
      this.mode = 'MOCK';
    }
    return this.mode;
  }

  /**
   * Run Pawpularity, 12-flag, Adoption Speed, and Fundraising Calibration.
   */
  async predict({ imageStats, imageTensor, profileFeatures }) {
    if (this.mode === 'ONNX' && this.sessions.vision && imageTensor) {
      try {
        return await this._runOnnxInference({ imageStats, imageTensor, profileFeatures });
      } catch (err) {
        console.error('ONNX inference failed, falling back to MOCK:', err);
      }
    }
    return this._runMockInference({ imageStats, profileFeatures });
  }

  async _runOnnxInference({ imageStats, imageTensor, profileFeatures }) {
    const ort = globalThis.ort;
    const imgTensor = new ort.Tensor('float32', imageTensor, [1, 3, 224, 224]);
    const v = await this.sessions.vision.run({ input: imgTensor });

    const pawOut = v.pawpularity || Object.values(v)[0];
    const flagsOut = v.flags || Object.values(v)[1];
    const rawPaw = Number(pawOut.data[0]);
    const pawpularity = Math.round(Math.max(1, Math.min(100, rawPaw)));

    const flagData = flagsOut.data;
    const flags = {};
    COMPOSITION_FLAGS.forEach((name, idx) => {
      flags[name] = Number(flagData[idx]) > 0.5;
    });

    // AdoptionSpeed model input (8 single-profile features; must match notebook order)
    const tabArray = Float32Array.from([
      profileFeatures.isDog,
      profileFeatures.ageMonths,
      profileFeatures.vaccinated,
      profileFeatures.dewormed,
      profileFeatures.sterilized,
      profileFeatures.feeRM,
      profileFeatures.descChars,
      profileFeatures.descWords
    ]);

    let adoptionSpeed = null;
    if (this.sessions.adoptionSpeed) {
      try {
        const tabTensor = new ort.Tensor('float32', tabArray, [1, tabArray.length]);
        const adoptOut = await this.sessions.adoptionSpeed.run({ input: tabTensor });
        const speedRaw = Number(Object.values(adoptOut)[0].data[0]);
        adoptionSpeed = Math.max(0, Math.min(4, Math.round(speedRaw)));
      } catch (err) {
        console.warn('adoption_speed ONNX failed:', err);
      }
    }
    if (adoptionSpeed === null) {
      // heuristic fallback if the adoption model is missing
      let s = 1.8;
      if (profileFeatures.ageMonths <= 6) s -= 0.7;
      if (profileFeatures.ageMonths >= 60) s += 1.2;
      if (profileFeatures.vaccinated) s -= 0.3;
      if (profileFeatures.sterilized) s -= 0.3;
      if (profileFeatures.feeRM > 100) s += 0.4;
      if (profileFeatures.descWords >= 15) s -= 0.3;
      if (pawpularity >= 60) s -= 0.4;
      adoptionSpeed = Math.max(0, Math.min(4, Math.round(s)));
    }

    return this._buildInsights({ pawpularity, flags, adoptionSpeed, profileFeatures, imageStats });
  }

  _runMockInference({ imageStats, profileFeatures }) {
    const s = imageStats || { brightness: 0.55, contrast: 0.2, sharpness: 0.5, centerRatio: 1.05 };

    // Deterministic heuristic stub calibrated to PetFinder ranges
    const rawScore =
      26 +
      s.sharpness * 26 +
      s.contrast * 42 +
      (1 - Math.abs(s.brightness - 0.58)) * 18 +
      (s.centerRatio > 1.05 ? 7 : 0);
    const pawpularity = Math.round(Math.max(12, Math.min(92, rawScore)));

    const flags = {
      'Subject Focus': s.centerRatio >= 1.0 && s.sharpness >= 0.4,
      Eyes: s.brightness >= 0.45 && s.sharpness >= 0.42,
      Face: s.centerRatio >= 0.98,
      Near: s.contrast >= 0.18 && s.centerRatio >= 1.05,
      Action: s.sharpness >= 0.62,
      Accessory: false,
      Group: false,
      Collage: false,
      Human: false,
      Occlusion: s.brightness < 0.35 || s.centerRatio < 0.9,
      Info: false,
      Blur: s.sharpness < 0.38
    };

    // Adoption speed heuristic (0=fast, 4=slow/long-stay)
    let speedScore = 1.8;
    if (profileFeatures.ageMonths <= 6) speedScore -= 0.7;
    if (profileFeatures.ageMonths >= 60) speedScore += 1.2;
    if (profileFeatures.vaccinated) speedScore -= 0.3;
    if (profileFeatures.sterilized) speedScore -= 0.3;
    if (profileFeatures.feeRM > 100) speedScore += 0.4;
    if (profileFeatures.descWords >= 15) speedScore -= 0.3;
    if (pawpularity >= 60) speedScore -= 0.4;
    const adoptionSpeed = Math.max(0, Math.min(4, Math.round(speedScore)));

    return this._buildInsights({ pawpularity, flags, adoptionSpeed, profileFeatures, imageStats: s });
  }

  _buildInsights({ pawpularity, flags, adoptionSpeed, profileFeatures }) {
    const tips = [];
    if (!flags.Eyes) {
      tips.push('Retake at pet eye-level in soft daylight so both eyes are clearly visible (+6–10 est. Pawpularity).');
    }
    if (!flags.Near) {
      tips.push('Move closer or crop tighter around the face and upper body (+4–7 est. Pawpularity).');
    }
    if (flags.Blur) {
      tips.push('Reduce motion blur: steady the phone or shoot outdoors with faster shutter (+5–8 est. Pawpularity).');
    }
    if (flags.Occlusion) {
      tips.push('Remove cage bars or foreground clutter blocking the pet (+5–9 est. Pawpularity).');
    }
    if (profileFeatures.descWords < 12) {
      tips.push('Add 1–2 sentences about temperament or favorite habit to improve adoption clarity.');
    }
    if (tips.length === 0) {
      tips.push('Strong composition! Clear subject focus and natural framing support high donor engagement.');
    }

    // Long-stay pets need higher care funding goals
    const baseGoal = adoptionSpeed >= 3 ? 120 : adoptionSpeed === 2 ? 80 : 50;
    const goalRM = baseGoal + (profileFeatures.sterilized ? 0 : 40);
    const estLowRM = Math.round(goalRM * (0.45 + pawpularity / 250));
    const estHighRM = Math.round(goalRM * (0.85 + pawpularity / 180));

    return {
      mode: this.mode,
      pawpularity,
      flags,
      adoptionSpeed,
      adoptionSpeedLabel: ADOPTION_SPEED_LABELS[adoptionSpeed],
      tips,
      goalRM,
      expectedRangeRM: [estLowRM, estHighRM]
    };
  }
}
