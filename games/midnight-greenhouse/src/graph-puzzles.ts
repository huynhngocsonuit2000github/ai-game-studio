import { HZ } from './content.js';
import { parseTrajectory, validateDomain } from './graph-expression.js';

export type Point = { x: number; y: number };
type Pot = { left: number; right: number; bottom: number; top: number };
export type GraphTarget = Point & { id: number };

export const graphGroups = [
  { id: 'basics', title: 'Nhập môn' },
  { id: 'polynomial', title: 'Hàm bậc hai và bậc ba' },
  { id: 'trigonometry', title: 'Lượng giác' },
  { id: 'expert', title: 'Thử thách tổng hợp' },
] as const;
export type GraphGroup = typeof graphGroups[number]['id'];
export type GraphTrial = {
  id: string; group: GraphGroup; title: string; description: string; ammo: number;
  phases: readonly GraphTarget[][]; pot?: Pot; hint: string; example: string;
};

const targets = (points: [number, number][], offset = 0): GraphTarget[] =>
  points.map(([x, y], index) => ({ id: offset + index + 1, x, y }));

export const graphTrials = [
  {
    id: 'graph-straight', group: 'basics', title: 'Một Tia, Ba Mục Tiêu', ammo: 1,
    description: 'Xuyên qua ba mục tiêu trên một đường thẳng.',
    phases: [targets([[2, .5], [4, 1], [6, 1.5]])],
    hint: 'Đi sang phải 2 ô thì lên 0,5 ô. Hãy thử một hệ số dốc dương.',
    example: '0,25*x',
  },
  {
    id: 'graph-arch', group: 'basics', title: 'Vòng Qua Chậu Gốm', ammo: 1,
    description: 'Uốn quỹ đạo qua ba mục tiêu và bay qua miệng chậu.',
    phases: [targets([[2, 1], [4, 1.5], [6, 1.5]])],
    pot: { left: 2.65, right: 4.35, bottom: -.15, top: .78 },
    hint: 'Chọn Đường cong. Với b = 10, hệ số a nhỏ có thể đưa tia qua miệng chậu.',
    example: 'x*(10-x)/16',
  },
  {
    id: 'graph-split', group: 'basics', title: 'Hai Tia Trái Ngược', ammo: 2,
    description: 'Dùng hai tia có độ dốc trái dấu.',
    phases: [targets([[2, -1], [5, 1.25], [7, 1.75]])],
    hint: 'Một tia đi xuống. Hai mục tiêu phía trên cùng nằm trên một tia đi lên.',
    example: '−0,5*x và 0,25*x',
  },
  {
    id: 'graph-mirror', group: 'basics', title: 'Cá Kính Đổi Pha', ammo: 2,
    description: 'Phá hai điểm yếu rồi đón ba điểm yếu mới ở pha sau.',
    phases: [targets([[2, .5], [6, 1.5]]), targets([[2, -1], [4, -1.5], [6, -1.5]], 2)],
    hint: 'Phá hai điểm trên cùng một đường thẳng. Pha 2 cần quỹ đạo cong hướng xuống.',
    example: '0,25*x, sau đó −x*(10-x)/16',
  },
  {
    id: 'graph-parabola-eaves', group: 'polynomial', title: 'Mái Vòm Bảy Điểm', ammo: 1,
    description: 'Vượt chậu rộng và đi qua bảy điểm của một parabol cân.',
    phases: [targets([[.85, .61], [1.7, 1.07], [2.65, 1.42], [4, 1.6], [5.35, 1.42], [6.25, 1.09], [7.3, .51]])],
    pot: { left: 2.35, right: 5.65, bottom: -.15, top: .95 },
    hint: 'Đỉnh ở x = 4. Đường cong đi qua gốc tọa độ sẽ gặp lại trục x ở x = 8.',
    example: 'x*(8-x)/10',
  },
  {
    id: 'graph-parabola-canal', group: 'polynomial', title: 'Đáy Mương Uốn Lượn', ammo: 1,
    description: 'Đi dưới chậu rồi vươn lên đón hai điểm ở bờ xa.',
    phases: [targets([[1, -.71], [2, -1.14], [3, -1.29], [4, -1.14], [5, -.71], [6.25, .22], [7.2, 1.23]])],
    pot: { left: 2.45, right: 4.3, bottom: -.8, top: .15 },
    hint: 'Đáy ở x = 3. Hãy thử tích của x và một nhân tử đổi dấu ở x = 6.',
    example: 'x*(x-6)/7',
  },
  {
    id: 'graph-cubic-gate', group: 'polynomial', title: 'Cổng Ba Nghiệm', ammo: 1,
    description: 'Đổi phía trục x hai lần và lách qua chậu để chạm tám điểm.',
    phases: [targets([[.75, .44], [1.75, .48], [2.75, .12], [3.8, -.41], [4.75, -.78], [5.65, -.84], [6.65, -.35], [7.65, .96]])],
    pot: { left: 4.65, right: 6.15, bottom: -.45, top: .32 },
    hint: 'Các giao điểm với trục x nằm ở 0, 3 và 7. Mỗi giao điểm cho một nhân tử.',
    example: 'x*(x-3)*(x-7)/24',
  },
  {
    id: 'graph-cubic-return', group: 'polynomial', title: 'Nhánh Cong Trở Lại', ammo: 1,
    description: 'Lướt xuống dưới trục, đổi dấu giữa sân rồi quay về phía trục ở mép phải.',
    phases: [targets([[.65, -.59], [1.45, -.85], [2.35, -.66], [3.35, -.1], [4.25, .52], [5.25, 1.1], [6.4, 1.29], [7.5, .65]])],
    hint: 'Dùng ba nghiệm 0, 3,5 và 8. Chọn dấu âm để tia bắt đầu hướng xuống.',
    example: '−x*(x-3,5)*(x-8)/23',
  },
  {
    id: 'graph-sine-wave', group: 'trigonometry', title: 'Sóng Sin Dưới Cầu', ammo: 1,
    description: 'Đi qua đỉnh, luồn dưới chậu rồi lên đỉnh sóng tiếp theo.',
    phases: [targets([[.65, .88], [1.5, 1.4], [2.3, .94], [3.25, -.36], [4.5, -1.4], [5.3, -.94], [6.25, .36], [7.5, 1.4]])],
    pot: { left: 3.65, right: 5.25, bottom: -.7, top: .22 },
    hint: 'Hai đỉnh cách nhau 6 đơn vị. Dùng sin với biên độ 1,4 và chu kỳ 6.',
    example: '1,4*sin(pi*x/3)',
  },
  {
    id: 'graph-cosine-basin', group: 'trigonometry', title: 'Lòng Chảo Cos', ammo: 1,
    description: 'Dịch cos xuống để tia chạm gốc rồi lướt sát đáy mương.',
    phases: [targets([[1, -.25], [2, -.85], [2.7, -1.29], [3.45, -1.62], [4.55, -1.62], [5.3, -1.29], [6.3, -.65], [7.35, -.11]])],
    pot: { left: 2.8, right: 5.2, bottom: -.85, top: .18 },
    hint: 'Trừ 1 khỏi cos để đi qua gốc. Điểm thấp nhất ở x = 4.',
    example: '1,7*(cos(pi*x/4)-1)/2',
  },
  {
    id: 'graph-tangent-rise', group: 'trigonometry', title: 'Dốc Tan Cuối Mương', ammo: 1,
    description: 'Tia lên chậm ở đầu mương và vút cao ở ba điểm cuối.',
    phases: [targets([[.9, .14], [2, .31], [3.05, .48], [4.1, .68], [5.15, .9], [6.15, 1.16], [7.15, 1.49], [7.75, 1.75]])],
    hint: 'Dùng tan(x/8) để góc chỉ chạy từ 0 đến 1 radian trên sân, rồi tăng biên độ.',
    example: '1,2*tan(x/8)',
  },
  {
    id: 'graph-crossed-waves', group: 'trigonometry', title: 'Hai Nhịp Giao Sóng', ammo: 1,
    description: 'Nhân hai dao động để đổi biên độ và hướng sóng giữa sân.',
    phases: [targets([[.7, .86], [1.5, .59], [2.6, -.42], [3.35, -.22], [4.6, -.19], [5.35, -.43], [6.6, .69], [7.35, .83]])],
    hint: 'Sin có chu kỳ 4. Nhân với cos chậm hơn, chạm 0 ở x = 4.',
    example: 'sin(pi*x/2)*cos(pi*x/8)',
  },
  {
    id: 'graph-climbing-wave', group: 'expert', title: 'Sóng Leo Bậc Mương', ammo: 1,
    description: 'Nâng dần đường sóng qua tám điểm, tránh chậu ở đáy nhịp đầu.',
    phases: [targets([[.7, 1.04], [1.45, .96], [2.3, -.31], [3.2, -.78], [4.2, .69], [5.2, 1.48], [6.3, .03], [7.45, -.22]])],
    pot: { left: 2.7, right: 3.5, bottom: -.35, top: .45 },
    hint: 'Cộng một đường thẳng dốc nhẹ vào sóng sin có chu kỳ 4.',
    example: '1,1*sin(pi*x/2)+x/12',
  },
  {
    id: 'graph-moon-shadow', group: 'expert', title: 'Bóng Trăng Qua Chậu', ammo: 1,
    description: 'Ghép parabol và cos, cúi dưới chậu rồi ngẩng lên ở bờ xa.',
    phases: [targets([[.75, .28], [1.65, .18], [2.45, -.29], [3.3, -.83], [4.25, -.98], [5.15, -.57], [6.2, .11], [7.35, .26]])],
    pot: { left: 3, right: 4.8, bottom: -.55, top: .4 },
    hint: 'Dùng một vòm parabol chạm 0 ở hai mép. Cos sẽ đổi dấu của vòm tại x = 2 và x = 6.',
    example: 'x*(8-x)/16*cos(pi*x/4)',
  },
  {
    id: 'graph-tangent-twins', group: 'expert', title: 'Hai Bờ Tan Đối Xứng', ammo: 2,
    description: 'Dùng hai tia tan đối xứng để dọn 12 điểm hai bên chậu.',
    phases: [targets([
      [1.2, .41], [2.3, .64], [3.45, .82], [4.6, .99], [5.95, 1.21], [7.25, 1.52],
      [1.45, -.47], [2.5, -.67], [3.55, -.84], [4.75, -1.01], [6.15, -1.25], [7.55, -1.62],
    ])],
    pot: { left: 2.8, right: 5, bottom: -.4, top: .4 },
    hint: 'Dịch đối số để tan chạy từ −1 tới 1. Cộng tan(1) để tia đi qua gốc, rồi đổi dấu cho bờ kia.',
    example: '0,58*(tan((x-4)/4)+tan(1)), sau đó −0,58*(tan((x-4)/4)+tan(1))',
  },
  {
    id: 'graph-koi-moon', group: 'expert', title: 'Cá Kính Ba Pha Trăng', ammo: 3,
    description: 'Cá Kính có 19 điểm yếu qua ba pha. Mỗi pha cần một dạng hàm khác nhau.',
    phases: [
      targets([[.8, .84], [1.75, 1.12], [2.8, .79], [4.25, -.18], [5.5, -.94], [7.35, -.73]]),
      targets([[.9, .3], [2.1, 1.15], [3.3, 1.41], [4.6, .65], [5.7, .04], [7.8, .95]], 6),
      targets([[.8, 1.15], [1.85, .19], [2.85, -1.37], [4.3, .34], [5.25, .88], [6.55, -1.3], [7.55, -1.21]], 12),
    ],
    hint: 'Pha 1 dùng bậc ba với ba nghiệm 0, 4, 8. Pha 2 dùng cos dịch lên. Pha cuối dùng sin cộng một đường dốc xuống.',
    example: 'x*(x-4)*(x-8)/22, rồi 1,45*(1-cos(pi*x/3))/2, cuối cùng 1,25*sin(pi*x/2)-x/19',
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
  // Keep the chord short when a trigonometric argument changes rapidly.
  const steps = Math.ceil(right * Math.max(subdivisions, expression.angularRate(right) / .18));
  if (!(steps <= 4096)) throw new Error('Quỹ đạo dao động quá nhanh. Hãy giảm hệ số bên trong sin, cos hoặc tan.');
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
    const x = i * right / steps;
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
