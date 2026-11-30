import { HZ } from './content.js';
import { parseTrajectory, validateDomain } from './graph-expression.js';

export type Point = { x: number; y: number };
type Pot = { left: number; right: number; bottom: number; top: number };
export type GraphTarget = Point & { id: number };
export type GraphTrial = {
  id: string; title: string; description: string; ammo: number;
  phases: readonly GraphTarget[][]; pot?: Pot; hint: string; example: string;
};

const targets = (points: [number, number][], offset = 0): GraphTarget[] =>
  points.map(([x, y], index) => ({ id: offset + index + 1, x, y }));

export const graphTrials = [
  {
    id: 'graph-straight', title: 'Một Tia, Ba Mục Tiêu', ammo: 1,
    description: 'Xuyên qua ba mục tiêu trên một đường thẳng.',
    phases: [targets([[2, .5], [4, 1], [6, 1.5]])],
    hint: 'Đi sang phải 2 ô thì lên 0,5 ô. Hãy thử một hệ số dốc dương.',
    example: '0,25*x',
  },
  {
    id: 'graph-arch', title: 'Vòng Qua Chậu Gốm', ammo: 1,
    description: 'Uốn quỹ đạo qua ba mục tiêu và bay qua miệng chậu.',
    phases: [targets([[2, 1], [4, 1.5], [6, 1.5]])],
    pot: { left: 2.65, right: 4.35, bottom: -.15, top: .78 },
    hint: 'Chọn Đường cong. Với b = 10, hệ số a nhỏ có thể đưa tia qua miệng chậu.',
    example: 'x*(10-x)/16',
  },
  {
    id: 'graph-split', title: 'Hai Tia Trái Ngược', ammo: 2,
    description: 'Dùng hai tia có độ dốc trái dấu.',
    phases: [targets([[2, -1], [5, 1.25], [7, 1.75]])],
    hint: 'Một tia đi xuống. Hai mục tiêu phía trên cùng nằm trên một tia đi lên.',
    example: '−0,5*x và 0,25*x',
  },
  {
    id: 'graph-mirror', title: 'Cá Kính Đổi Pha', ammo: 2,
    description: 'Phá hai điểm yếu rồi đón ba điểm yếu mới ở pha sau.',
    phases: [targets([[2, .5], [6, 1.5]]), targets([[2, -1], [4, -1.5], [6, -1.5]], 2)],
    hint: 'Phá hai điểm trên cùng một đường thẳng. Pha 2 cần quỹ đạo cong hướng xuống.',
    example: '0,25*x, sau đó −x*(10-x)/16',
  },
] as const satisfies readonly GraphTrial[];

export type GraphId = typeof graphTrials[number]['id'];
export const graphBounds = { left: 0, right: 8, bottom: -2, top: 2 };
export const hitRadius = .18;
export const shotSpeed = 5;
export const phaseSeconds = 38 / HZ;
type Stop = Point & { kind: 'pot' | 'edge' };
export type Hit = Point & { id: number };
export type ShotPlan = {
  samples: Point[]; at: (x: number) => number; hits: Hit[]; stop: Stop;
};
const subdivisions = 40;
const tieTolerance = 1e-10;
const interpolate = (from: Point, to: Point, t: number): Point =>
  ({ x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t });

function circleEntry(from: Point, to: Point, center: Point) {
  const dx = to.x - from.x, dy = to.y - from.y;
  const x = from.x - center.x, y = from.y - center.y;
  const offset = x * x + y * y - hitRadius ** 2;
  if (offset <= 0) return 0;
  const length = dx * dx + dy * dy;
  const dot = x * dx + y * dy;
  const discriminant = dot * dot - length * offset;
  if (discriminant < 0) return Infinity;
  const t = (-dot - Math.sqrt(discriminant)) / length;
  return t >= 0 && t <= 1 ? t : Infinity;
}

function rectangleEntry(from: Point, to: Point, pot: Pot) {
  let enter = 0, leave = 1;
  for (const [start, delta, minimum, maximum] of [
    [from.x, to.x - from.x, pot.left, pot.right], [from.y, to.y - from.y, pot.bottom, pot.top],
  ]) {
    if (delta === 0) {
      if (start < minimum || start > maximum) return Infinity;
      continue;
    }
    const a = (minimum - start) / delta, b = (maximum - start) / delta;
    enter = Math.max(enter, Math.min(a, b));
    leave = Math.min(leave, Math.max(a, b));
    if (enter > leave) return Infinity;
  }
  return enter;
}

export function planShot(input: string, targets: readonly GraphTarget[], pot?: Pot): ShotPlan {
  const expression = parseTrajectory(input);
  const { value } = expression;
  const { right, bottom, top } = graphBounds;
  validateDomain(expression, right);
  const samples: Point[] = [{ x: 0, y: value(0) }];
  const hits: Hit[] = [];
  const seen = new Set<number>();
  const steps = right * subdivisions;
  let refinements = 2048;
  // Refine a span if its endpoints might hide a departure and re-entry.
  function* spans(from: Point, to: Point, depth: number): Generator<Point> {
    if (depth > 0 && refinements > 0) {
      const [low, high] = expression.range(from.x, to.x);
      if (low < bottom || high > top) {
        const [slow, fast] = expression.slope(from.x, to.x);
        if (slow < 0 && fast > 0) {
          refinements--;
          const x = (from.x + to.x) / 2;
          const middle = { x, y: value(x) };
          yield* spans(from, middle, depth - 1);
          yield* spans(middle, to, depth - 1);
          return;
        }
      }
    }
    yield to;
  }

  for (let i = 1; i <= steps; i++) {
    const x = i / subdivisions;
    for (const to of spans(samples[samples.length - 1], { x, y: value(x) }, 10)) {
      const from = samples[samples.length - 1];
      const edge = to.y < bottom ? bottom : to.y > top ? top : undefined;
      const exit = edge !== undefined ? (edge - from.y) / (to.y - from.y) : to.x === right ? 1 : Infinity;
      const block = pot ? rectangleEntry(from, to, pot) : Infinity;
      const cutoff = Math.min(exit, block);
      const crossings = targets.filter(({ id }) => !seen.has(id)).map((target) =>
        ({ id: target.id, t: circleEntry(from, to, target) })).filter(({ t }) => t < cutoff - tieTolerance)
        .sort((a, b) => a.t - b.t || a.id - b.id);
      for (const { id, t } of crossings) {
        hits.push({ id, ...interpolate(from, to, t) });
        seen.add(id);
      }
      if (Number.isFinite(cutoff)) {
        const stop: Stop = { ...interpolate(from, to, cutoff), kind: block <= exit ? 'pot' : 'edge' };
        samples.push(stop);
        return { samples, at: value, hits, stop };
      }
      samples.push(to);
    }
  }
  throw new Error('Không tìm được điểm dừng của quỹ đạo.');
}

export type GraphEvent = ({ type: 'hit' } & Hit) | ({ type: 'stop' } & Stop)
  | { type: 'phase' | 'ready' | 'win' | 'lose' };

export class GraphRound {
  ammo: number;
  phase = 0;
  transition = 0;
  result?: 'win' | 'lose';
  shot?: { plan: ShotPlan; x: number; nextHit: number };
  down = new Set<number>();

  constructor(readonly trial: GraphTrial) { this.ammo = trial.ammo; }

  get targets() { return this.trial.phases[this.phase]; }
  get live() { return this.targets.filter(({ id }) => !this.down.has(id)); }
  get canFire() { return this.ammo > 0 && !this.shot && !this.transition && !this.result; }

  fire(plan: ShotPlan) {
    if (!this.canFire) return false;
    this.shot = { plan, x: 0, nextHit: 0 };
    this.ammo--;
    return true;
  }

  step(seconds: number): GraphEvent[] {
    if (this.transition) {
      this.transition = Math.max(0, this.transition - seconds);
      return this.transition ? [] : [{ type: 'ready' }];
    }
    const shot = this.shot;
    if (!shot) return [];
    const { plan } = shot;
    shot.x = Math.min(plan.stop.x, shot.x + seconds * shotSpeed);
    const events: GraphEvent[] = [];
    while (shot.nextHit < plan.hits.length && plan.hits[shot.nextHit].x <= shot.x) {
      const hit = plan.hits[shot.nextHit++];
      this.down.add(hit.id);
      events.push({ type: 'hit', ...hit });
    }
    if (shot.x < plan.stop.x) return events;
    this.shot = undefined;
    events.push({ type: 'stop', ...plan.stop });
    if (!this.live.length && this.phase + 1 === this.trial.phases.length) {
      this.result = 'win';
      events.push({ type: 'win' });
    } else if (!this.ammo) {
      this.result = 'lose';
      events.push({ type: 'lose' });
    } else if (!this.live.length) {
      this.phase++;
      this.transition = phaseSeconds;
      events.push({ type: 'phase' });
    } else events.push({ type: 'ready' });
    return events;
  }
}
