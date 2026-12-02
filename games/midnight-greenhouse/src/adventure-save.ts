import { adventureIds } from './content.js';
import type { AdventureId, Content } from './content.js';

export type AdventureRoom = Content & {
  reward: { shards: number; xp: number; item: 'fern-recipe' | 'mirrorbud-recipe' };
};
export type AdventureRooms = Record<AdventureId, AdventureRoom>;
type Win = { ticks: number; core: number };
type State = {
  version: 1;
  wins: Partial<Record<AdventureId, Win>>;
  missions: 'burrow-perfect'[];
  purchases: [];
  keeper: 'sprout';
  branches: Record<string, never>;
};
export type Receipt = { first: boolean; mission: boolean; error?: string };
export const adventureKey = 'midnight-greenhouse.adventure.v1';
const blank = (): State => ({ version: 1, wins: {}, missions: [], purchases: [], keeper: 'sprout', branches: {} });
const object = (value: unknown): value is Record<string, unknown> => value !== null && typeof value === 'object' && !Array.isArray(value);
const validWin = (record: unknown): record is Win => object(record) && Object.keys(record).length === 2 &&
  typeof record.ticks === 'number' && Number.isSafeInteger(record.ticks) && record.ticks > 0 && record.ticks <= 24 * 60 * 60 * 30 &&
  typeof record.core === 'number' && Number.isInteger(record.core) && record.core >= 1 && record.core <= 3;

function parse(raw: string | null): State {
  if (raw === null) return blank();
  const value: unknown = JSON.parse(raw);
  if (!object(value) || Object.keys(value).length !== 6 || value.version !== 1 ||
    !object(value.wins) || !Array.isArray(value.missions) || !Array.isArray(value.purchases) ||
    value.purchases.length || value.keeper !== 'sprout' || !object(value.branches) || Object.keys(value.branches).length) {
    throw new Error('Adventure schema');
  }
  const state = blank();
  for (const [id, record] of Object.entries(value.wins)) {
    if (!adventureIds.some((key) => key === id) || !validWin(record)) throw new Error('Adventure record');
    state.wins[id as AdventureId] = { ticks: record.ticks, core: record.core };
  }
  if (state.wins['exp-burrow'] && !state.wins['exp-courtyard']) throw new Error('Adventure progression');
  if (state.wins['exp-burrow']?.core === 3) state.missions.push('burrow-perfect');
  const missions = value.missions;
  if (state.missions.length !== missions.length || state.missions.some((id, index) => id !== missions[index])) {
    throw new Error('Adventure mastery');
  }
  return state;
}

export class AdventureSave {
  private state = blank();
  issue = '';

  constructor(readonly rooms: AdventureRooms) { this.refresh(); }

  record(id: AdventureId) { return this.state.wins[id]; }
  unlocked(id: AdventureId) { return id === 'exp-courtyard' || Boolean(this.record('exp-courtyard')); }
  get shards() { return this.earned('shards') + this.state.missions.length * 4; }
  get xp() { return this.earned('xp'); }

  private earned(currency: 'shards' | 'xp') {
    return adventureIds.reduce((sum, id) => sum + (this.record(id) ? this.rooms[id].reward[currency] : 0), 0);
  }

  refresh() {
    try {
      this.state = parse(localStorage.getItem(adventureKey));
      this.issue = globalThis.navigator?.locks ? '' : 'Phiên này chỉ đọc vì trình duyệt không hỗ trợ khóa lưu giữa các thẻ.';
    } catch {
      this.issue = `Không đọc được tiến độ Phiêu lưu. Hãy sao lưu rồi khôi phục riêng khóa ${adventureKey}; các mục lưu khác không cần sửa.`;
    }
    return this.issue;
  }

  async win(id: AdventureId, record: Win): Promise<Receipt> {
    const fail = (error: string): Receipt => ({ first: false, mission: false, error });
    if (!globalThis.navigator?.locks) return fail(this.refresh());
    try {
      return await navigator.locks.request(adventureKey, () => {
        if (this.refresh()) return fail(this.issue);
        if (!adventureIds.includes(id) || !this.unlocked(id) || !validWin(record)) return fail('Kết quả Phiêu lưu không hợp lệ.');
        const previous = this.record(id);
        const first = !previous;
        const winner = { ticks: Math.min(previous?.ticks ?? Infinity, record.ticks), core: Math.max(previous?.core ?? 0, record.core) };
        const mission = id === 'exp-burrow' && winner.core === 3 && !this.state.missions.includes('burrow-perfect');
        if (first || mission || winner.ticks !== previous?.ticks || winner.core !== previous?.core) {
          const next: State = { ...this.state, wins: { ...this.state.wins, [id]: winner },
            missions: mission ? ['burrow-perfect'] : this.state.missions };
          localStorage.setItem(adventureKey, JSON.stringify(next));
          this.state = next;
        }
        return { first, mission };
      });
    } catch {
      return fail('Không lưu được kết quả Phiêu lưu. Hãy thử ghi biên nhận lại.');
    }
  }
}
