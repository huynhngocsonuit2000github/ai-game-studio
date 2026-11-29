import { cardIds, levels, originals, puzzles } from './content.js';
import type { CardId, LevelId, NurseryData, PuzzleId, Rank } from './content.js';

export type Settings = { master: number; music: number; sfx: number; mute: boolean; reduced: boolean };
type Win = { stars: number; fastest: number };
type Progress = Partial<Record<LevelId, Win>>;
type Ranks = Partial<Record<CardId, 2 | 3>>;
const prefix = 'midnight-greenhouse.';
const settingsKey = prefix + 'settings.v1';
const legacyKey = prefix + 'progress.v1';
const progressKey = prefix + 'retro.progress.v1';
const expansionKey = prefix + 'moonwater.progress.v1';
const puzzleKey = prefix + 'moonwater.puzzles.v1';
const isOriginal = (id: LevelId) => (originals as readonly string[]).includes(id);
const unlocks: Record<CardId, LevelId | null> = {
  pitcher: null, fern: null, bramble: null, orchid: 'raincourt', moss: 'raincourt', pod: 'pump-gallery',
  lamp: 'firefly-lane', anchor: 'moon-canal', conductor: 'tidal-crossing',
};

function read(key: string): unknown {
  const value = localStorage.getItem(key);
  try { return JSON.parse(value ?? 'null'); } catch { return undefined; }
}
const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);
const volume = (value: unknown, fallback: number) =>
  typeof value === 'number' && value >= 0 && value <= 1 ? value : fallback;
const valid = (stars: unknown, fastest: unknown) =>
  typeof stars === 'number' && Number.isInteger(stars) && stars >= 1 && stars <= 3
  && typeof fastest === 'number' && Number.isFinite(fastest) && fastest > 0;

function parseWin(source: unknown, id: LevelId): Win | undefined {
  if (!isObject(source) || source.version !== 1) return;
  const value = source[id];
  if (!isObject(value) || !valid(value.stars, value.fastest)) return;
  return { stars: value.stars as number, fastest: value.fastest as number };
}

function mergeWin(current: Win | undefined, incoming: Win): Win {
  return { stars: Math.max(incoming.stars, current?.stars ?? 0), fastest: Math.min(incoming.fastest, current?.fastest ?? Infinity) };
}

export class Save {
  readonly settings: Settings = { master: 0.7, music: 0.35, sfx: 0.65, mute: false,
    reduced: matchMedia('(prefers-reduced-motion: reduce)').matches };
  private wins: Progress = {};
  private oldWins: Progress = {};
  private sessionWins: Progress = {};
  private clears = new Set<PuzzleId>();
  private ranks: Ranks = {};
  private nursery?: NurseryData;
  private buying = false;
  unavailable = false;
  ledgerIssue = '';

  constructor() {
    try {
      const settings = read(settingsKey);
      if (isObject(settings) && settings.version === 1) {
        for (const id of ['master', 'music', 'sfx'] as const) this.settings[id] = volume(settings[id], this.settings[id]);
        if (typeof settings.mute === 'boolean') this.settings.mute = settings.mute;
        if (typeof settings.reduced === 'boolean') this.settings.reduced = settings.reduced;
      }
      this.loadProgress();
      const data = read(puzzleKey);
      if (isObject(data) && data.version === 1) for (const id of puzzles) if (data[id] === true) this.clears.add(id);
    } catch { this.unavailable = true; }
  }

  private loadProgress() {
    const legacy = read(legacyKey);
    const retro = read(progressKey);
    const expansion = read(expansionKey);
    const oldWins: Progress = {};
    const wins: Progress = {};
    for (const [i, id] of levels.entries()) {
      const previous = levels[i - 1];
      if (previous && !(oldWins[previous] || wins[previous])) break;
      const oldWin = isOriginal(id) && (!previous || oldWins[previous]) ? parseWin(legacy, id) : undefined;
      const saved = parseWin(isOriginal(id) ? retro : expansion, id);
      const session = this.sessionWins[id];
      if (oldWin) oldWins[id] = oldWin;
      if (session || saved) wins[id] = session ? mergeWin(saved, session) : saved;
    }
    this.wins = wins;
    this.oldWins = oldWins;
  }

  private write(key: string, data: object) {
    try {
      localStorage.setItem(key, JSON.stringify(data));
      return true;
    } catch {
      this.unavailable = true;
      return false;
    }
  }

  storeSettings() { this.write(settingsKey, { version: 1, ...this.settings }); }

  record(id: LevelId) { return this.wins[id]; }

  legacy(id: LevelId) { return this.oldWins[id]; }

  unlocked(id: LevelId) {
    const index = levels.indexOf(id);
    return index >= 0 && levels.slice(0, index).every((prior) => Boolean(this.wins[prior] || this.oldWins[prior]));
  }

  cardMilestone(id: CardId) { return unlocks[id]; }

  cardUnlocked(id: CardId) {
    const stage = this.cardMilestone(id);
    return !stage || Boolean(this.wins[stage] || this.oldWins[stage]);
  }

  get puzzlesUnlocked() { return Boolean(this.wins.raincourt || this.oldWins.raincourt); }

  puzzleCleared(id: PuzzleId) { return this.clears.has(id); }

  clearPuzzle(id: PuzzleId) {
    if (!this.puzzlesUnlocked || !puzzles.includes(id) || this.clears.has(id)) return;
    try {
      const saved = read(puzzleKey);
      if (isObject(saved) && saved.version === 1) for (const prior of puzzles) if (saved[prior] === true) this.clears.add(prior);
    } catch { this.unavailable = true; }
    this.clears.add(id);
    this.write(puzzleKey, { version: 1, ...Object.fromEntries([...this.clears].map((key) => [key, true])) });
  }

  win(id: LevelId, stars: number, time: number) {
    if (!valid(stars, time) || !this.unlocked(id)) return 0;
    try { this.loadProgress(); } catch { this.unavailable = true; }
    if (!this.unlocked(id)) return 0;
    const before = this.entitlement;
    const record = mergeWin(this.wins[id], { stars, fastest: time });
    if (record.stars !== this.wins[id]?.stars || record.fastest !== this.wins[id]?.fastest) {
      this.wins[id] = record;
      const original = isOriginal(id);
      const entries = Object.entries(this.wins).filter(([key]) => isOriginal(key as LevelId) === original);
      if (!this.write(original ? progressKey : expansionKey, { version: 1, ...Object.fromEntries(entries) })) {
        this.sessionWins[id] = record;
      }
    }
    return this.entitlement - before;
  }

  configureNursery(data: NurseryData) {
    this.nursery = data;
    this.refreshNursery();
  }

  get entitlement() {
    const economy = this.nursery?.economy;
    if (!economy) return 0;
    return levels.reduce((earned, id) => {
      const stars = Math.max(this.wins[id]?.stars ?? 0, this.oldWins[id]?.stars ?? 0);
      const clearReward = isOriginal(id) ? economy.stageClearRewardOriginal : economy.stageClearRewardExpansion;
      return earned + (stars ? clearReward + (stars - 1) * economy.additionalStarReward : 0);
    }, 0);
  }

  private spent(ranks: Ranks) {
    const price = this.nursery!.economy.rankPrice;
    return Object.values(ranks).reduce((total, rank) => total + price[2] + (rank === 3 ? price[3] : 0), 0);
  }

  get balance() { return this.nursery ? Math.max(0, this.entitlement - this.spent(this.ranks)) : 0; }

  rank(id: CardId): Rank { return this.ranks[id] ?? 1; }

  refreshNursery() {
    if (!this.nursery) return;
    this.ledgerIssue = '';
    try {
      this.loadProgress();
      const value = read(this.nursery.saveKey);
      if (value === null) { this.ranks = {}; return; }
      if (!isObject(value) || value.version !== 1 || !isObject(value.ranks)) throw new Error('ledger');
      const next: Ranks = {};
      for (const [key, rank] of Object.entries(value.ranks)) {
        const id = key as CardId;
        if (!cardIds.includes(id) || !this.cardUnlocked(id) || (rank !== 2 && rank !== 3)) throw new Error('rank');
        next[id] = rank;
      }
      if (this.spent(next) > this.entitlement) throw new Error('balance');
      this.ranks = next;
    } catch {
      this.ledgerIssue = 'Không đọc được dữ liệu Xưởng Ươm đã lưu.';
    }
  }

  async buy(id: CardId, expected: Rank) {
    if (this.buying || !this.nursery) return 'Giao dịch đang xử lý.';
    this.buying = true;
    const transact = () => {
      this.refreshNursery();
      if (this.ledgerIssue) return this.ledgerIssue;
      if (!cardIds.includes(id) || !this.cardUnlocked(id)) return 'Cây này chưa mở.';
      const current = this.rank(id);
      if (current === 3) return 'Đã tối đa.';
      if (current !== expected) return 'Bậc đã thay đổi. Hãy kiểm tra lại.';
      const rank = (current + 1) as 2 | 3;
      if (this.balance < this.nursery!.economy.rankPrice[rank]) return 'Chưa đủ Hạt Ươm.';
      const next = { ...this.ranks, [id]: rank };
      if (!this.write(this.nursery!.saveKey, { version: 1, ranks: next })) return 'Trình duyệt không lưu được nâng cấp.';
      this.ranks = next;
      return '';
    };
    try {
      return navigator.locks ? await navigator.locks.request(this.nursery.saveKey, transact) : transact();
    } catch {
      return 'Trình duyệt không lưu được nâng cấp.';
    } finally { this.buying = false; }
  }
}
