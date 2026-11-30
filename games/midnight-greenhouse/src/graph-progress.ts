import { graphTrials } from './graph-puzzles.js';
import type { GraphId } from './graph-puzzles.js';

const key = 'midnight-greenhouse.graph-puzzles.v1';

export class GraphProgress {
  private completed = new Set<GraphId>();
  message = '';

  constructor(private storage: () => Pick<Storage, 'getItem' | 'setItem'> = () => localStorage) {}

  cleared(id: GraphId) { return this.completed.has(id); }

  refresh() {
    try {
      const data = this.storage().getItem(key);
      if (data === null) return true;
      const saved: unknown = JSON.parse(data);
      if (!saved || typeof saved !== 'object' || !('version' in saved) || saved.version !== 1
        || !('completed' in saved) || !Array.isArray(saved.completed)
        || saved.completed.some((id: unknown) => !graphTrials.some((trial) => trial.id === id))) {
        throw new Error('Invalid trajectory progress');
      }
      for (const id of saved.completed as GraphId[]) this.completed.add(id);
      return true;
    } catch {
      this.message = 'Không đọc được lượt lưu quỹ đạo. Tiến độ mới vẫn giữ trong phiên này.';
      return false;
    }
  }

  clear(id: GraphId) {
    this.completed.add(id);
    if (!this.refresh()) return;
    try {
      this.storage().setItem(key, JSON.stringify({ version: 1, completed: [...this.completed] }));
      this.message = '';
    } catch {
      this.message = 'Không lưu được thử thách. Tiến độ chỉ giữ trong phiên này.';
    }
  }
}
