/**
 * Client-side simulated donation ledger + anti-bot/rate-limit guard.
 * Uses localStorage in the browser and accepts an in-memory store for Node tests.
 */

const STORAGE_KEY = 'pawboost_sim_ledger_v1';
const COOLDOWN_MS = 4000;

function getDefaultStorage() {
  if (typeof globalThis !== 'undefined' && globalThis.localStorage) {
    return globalThis.localStorage;
  }
  const mem = new Map();
  return {
    getItem: (k) => (mem.has(k) ? mem.get(k) : null),
    setItem: (k, v) => mem.set(k, String(v))
  };
}

export class SimulationLedger {
  constructor(storage = getDefaultStorage()) {
    this.storage = storage;
    this.openedAt = Date.now();
  }

  _readAll() {
    try {
      const raw = this.storage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  }

  _writeAll(data) {
    this.storage.setItem(STORAGE_KEY, JSON.stringify(data));
  }

  getCardStats(cardId) {
    const all = this._readAll();
    const entries = Array.isArray(all[cardId]) ? all[cardId] : [];
    const totalRM = entries.reduce((sum, item) => sum + Number(item.amountRM || 0), 0);
    return { totalRM, count: entries.length, entries };
  }

  /**
   * Evaluate lightweight anti-bot / abuse heuristics before accepting a simulated pledge.
   */
  checkAbuseGuard({ cardId, amountRM, donorName, note, now = Date.now() }) {
    if (![5, 10, 20].includes(Number(amountRM))) {
      return { ok: false, reason: 'Invalid meal tier (must be RM 5, 10, or 20).' };
    }
    if (now - this.openedAt < 800) {
      return { ok: false, reason: 'Bot guard: interaction occurred too fast after page load.' };
    }

    const { entries } = this.getCardStats(cardId);
    if (entries.length > 0) {
      const last = entries[entries.length - 1];
      if (now - last.ts < COOLDOWN_MS) {
        const waitSec = Math.ceil((COOLDOWN_MS - (now - last.ts)) / 1000);
        return { ok: false, reason: `Rate limit: please wait ${waitSec}s before another simulated pledge.` };
      }
      if (note && last.note && note.trim() === last.note.trim() && (donorName || 'Friend') === last.donorName) {
        return { ok: false, reason: 'Duplicate message detected.' };
      }
    }
    return { ok: true };
  }

  addSimulatedDonation({ cardId, amountRM, donorName, note, now = Date.now() }) {
    const guard = this.checkAbuseGuard({ cardId, amountRM, donorName, note, now });
    if (!guard.ok) return guard;

    const all = this._readAll();
    const entries = Array.isArray(all[cardId]) ? all[cardId] : [];
    const entry = {
      amountRM: Number(amountRM),
      donorName: String(donorName || 'Kind Friend').slice(0, 40),
      note: String(note || 'Rooting for a loving home!').slice(0, 120),
      ts: now
    };
    entries.push(entry);
    all[cardId] = entries;
    this._writeAll(all);
    return { ok: true, entry, stats: this.getCardStats(cardId) };
  }
}
