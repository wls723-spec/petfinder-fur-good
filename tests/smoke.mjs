import assert from 'node:assert/strict';
import { DEMO_PETS } from '../web/src/samples.js';
import { encodeCardPayload, decodeCardPayload } from '../web/src/codec.js';
import { IMAGE_SIZE, extractImageStatsAndTensor, extractProfileFeatures } from '../web/src/features.js';
import { InferenceEngine, COMPOSITION_FLAGS } from '../web/src/onnx_loader.js';
import { SimulationLedger } from '../web/src/ledger.js';

// 1. Demo presets check
assert.ok(DEMO_PETS.length >= 3, 'Expected at least 3 demo pets');

// 2. Codec roundtrip + error handling
const samplePayload = {
  id: 'koko-36',
  name: 'Koko',
  species: 'Dog',
  ageMonths: 36,
  pawpularity: 64,
  adoptionSpeed: 2,
  goalRM: 80
};
const encoded = encodeCardPayload(samplePayload);
const decoded = decodeCardPayload(encoded);
assert.equal(decoded.name, 'Koko');
assert.equal(decoded.goalRM, 80);
assert.throws(() => decodeCardPayload('not-valid-b64!'), /Invalid|Malformed|Unexpected|Empty/);

// 3. Image stats & tensor extraction (224x224 RGBA)
const rgba = new Uint8ClampedArray(IMAGE_SIZE * IMAGE_SIZE * 4);
for (let i = 0; i < rgba.length; i += 4) {
  rgba[i] = 140;
  rgba[i + 1] = 120;
  rgba[i + 2] = 100;
  rgba[i + 3] = 255;
}
const { stats, tensor } = extractImageStatsAndTensor(rgba, IMAGE_SIZE, IMAGE_SIZE);
assert.equal(tensor.length, 3 * IMAGE_SIZE * IMAGE_SIZE);
assert.ok(stats.brightness > 0.4 && stats.brightness < 0.6);

// 4. Profile features & Mock inference engine
const engine = new InferenceEngine();
const mode = await engine.init();
assert.equal(mode, 'MOCK');
const profileFeatures = extractProfileFeatures(DEMO_PETS[2]);
const insights = await engine.predict({ imageStats: DEMO_PETS[2].presetStats, imageTensor: null, profileFeatures });
assert.equal(insights.mode, 'MOCK');
assert.ok(insights.pawpularity >= 1 && insights.pawpularity <= 100);
assert.equal(Object.keys(insights.flags).length, COMPOSITION_FLAGS.length);
assert.ok(insights.adoptionSpeed >= 0 && insights.adoptionSpeed <= 4);
assert.ok(insights.tips.length >= 1);

// 5. Simulation ledger + anti-bot guard
const ledger = new SimulationLedger();
const t0 = ledger.openedAt;
const fastBot = ledger.addSimulatedDonation({ cardId: 'koko-36', amountRM: 5, donorName: 'Bot', note: 'hi', now: t0 + 100 });
assert.equal(fastBot.ok, false);

const valid1 = ledger.addSimulatedDonation({ cardId: 'koko-36', amountRM: 10, donorName: 'Ali', note: 'Good luck!', now: t0 + 2000 });
assert.equal(valid1.ok, true);
assert.equal(valid1.stats.totalRM, 10);

const rateLimited = ledger.addSimulatedDonation({ cardId: 'koko-36', amountRM: 5, donorName: 'Ali', note: 'Another', now: t0 + 3000 });
assert.equal(rateLimited.ok, false);

const valid2 = ledger.addSimulatedDonation({ cardId: 'koko-36', amountRM: 20, donorName: 'Mei', note: 'Stay healthy', now: t0 + 7000 });
assert.equal(valid2.ok, true);
assert.equal(valid2.stats.totalRM, 30);

console.log('ALL_SMOKE_TESTS_PASSED');
