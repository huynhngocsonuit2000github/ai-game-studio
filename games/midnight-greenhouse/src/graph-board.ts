import { HZ } from './content.js';
import { drawPose, loadImage, loadMotion } from './motion.js';
import type { Motion } from './motion.js';
import { drawEffectStrip, loadEffects } from './renderer.js';
import { graphBounds, hitRadius, phaseSeconds } from './graph-puzzles.js';
import type { GraphRound, Point, ShotPlan } from './graph-puzzles.js';

const figures = ['fern', 'walker', 'glass-koi'] as const;
type Figure = typeof figures[number];
const actorAssets = {
  fern: 'retro/plants/fern.webp', walker: 'retro/enemies/walker.webp',
  'glass-koi': 'moonwater/portraits/glass-koi.webp',
};

export type GraphFrame = {
  round: GraphRound;
  preview?: ShotPlan;
  now: number;
  fired: number;
  resolved: number;
  hits: Map<number, number>;
  flashes: (Point & { at: number; kind: 'hit' | 'pot' | 'edge' })[];
  reduced: boolean;
};

const { left, right, top, bottom } = graphBounds;

export class GraphBoard {
  private ctx: CanvasRenderingContext2D;
  private field?: HTMLImageElement;
  private poses = new Map<Figure, Motion>();
  private portraits = new Map<Figure, HTMLImageElement>();
  private effects?: Awaited<ReturnType<typeof loadEffects>>;
  private width = 0;
  private height = 0;
  private scale = 1;
  private originX = 0;
  private originY = 0;
  private observer: ResizeObserver;
  private dpr?: MediaQueryList;
  private frame?: GraphFrame;

  constructor(private canvas: HTMLCanvasElement) {
    this.ctx = canvas.getContext('2d')!;
    this.observer = new ResizeObserver(this.resize);
    this.observer.observe(canvas);
    this.watchDpr();
    this.resize();
    void this.load();
  }

  private async load() {
    const ignoreMissing = () => undefined;
    const [field, effects] = await Promise.all([
      loadImage('./art/moonwater/boards/canal.webp').catch(ignoreMissing), loadEffects(),
      ...figures.map(async (figure) => {
        const pose = await loadMotion(figure);
        if (pose) this.poses.set(figure, pose);
        else {
          const portrait = await loadImage('./art/' + actorAssets[figure]).catch(ignoreMissing);
          if (portrait) this.portraits.set(figure, portrait);
        }
      }),
    ]);
    this.field = field;
    this.effects = effects;
    if (this.frame) this.draw(this.frame);
  }

  private watchDpr = () => {
    this.dpr?.removeEventListener('change', this.watchDpr);
    this.dpr = matchMedia(`(resolution: ${devicePixelRatio}dppx)`);
    this.dpr.addEventListener('change', this.watchDpr);
    this.resize();
  };

  private resize = () => {
    const { width, height } = this.canvas.getBoundingClientRect();
    if (!width || !height) return;
    this.width = width;
    this.height = height;
    this.canvas.width = Math.round(width * devicePixelRatio);
    this.canvas.height = Math.round(height * devicePixelRatio);
    this.ctx.setTransform(this.canvas.width / width, 0, 0, this.canvas.height / height, 0, 0);
    this.scale = Math.min((width - 58) / (right - left), (height - 64) / (top - bottom));
    this.originX = (width - this.scale * (right - left)) / 2 + 8;
    this.originY = height / 2 - 6;
    if (this.frame) this.draw(this.frame);
  };

  dispose() {
    this.observer.disconnect();
    this.dpr?.removeEventListener('change', this.watchDpr);
    this.frame = undefined;
  }

  private project({ x, y }: Point): [number, number] {
    return [this.originX + x * this.scale, this.originY - y * this.scale];
  }

  private line(points: Point[]) {
    const ctx = this.ctx;
    ctx.beginPath();
    points.forEach((point, i) => {
      const [x, y] = this.project(point);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();
  }

  private dot(point: Point, radius: number, fill: string, outline?: string) {
    const ctx = this.ctx;
    ctx.beginPath();
    ctx.arc(...this.project(point), radius, 0, Math.PI * 2);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (outline) { ctx.strokeStyle = outline; ctx.stroke(); }
  }

  private background(now: number, reduced: boolean) {
    const ctx = this.ctx, { width, height } = this;
    ctx.fillStyle = '#112b32';
    ctx.fillRect(0, 0, width, height);
    const field = this.field;
    if (field) {
      const scale = Math.max(width / field.width, height / field.height);
      const w = field.width * scale, h = field.height * scale;
      ctx.drawImage(field, (width - w) / 2, (height - h) / 2, w, h);
    }
    const gradient = ctx.createLinearGradient(0, 0, 0, height);
    gradient.addColorStop(0, '#142632ee');
    gradient.addColorStop(.48, '#0c2b36d9');
    gradient.addColorStop(1, '#10343fe6');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);

    const y = height * .74;
    const drift = reduced ? 0 : now * 34;
    ctx.save();
    ctx.lineWidth = 1.25;
    for (let row = 0; row < 4; row++) {
      ctx.strokeStyle = row % 2 ? '#a1eaeb4a' : '#5cc3c841';
      for (let start = -140; start < width; start += 117) {
        const x = start + (drift + row * 43) % 117;
        ctx.beginPath();
        ctx.moveTo(x, y + row * (height * .05));
        ctx.quadraticCurveTo(x + 19, y + row * (height * .05) - 4, x + 45, y + row * (height * .05));
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  private grid() {
    const ctx = this.ctx;
    const [x, y] = this.project({ x: left, y: top });
    const w = (right - left) * this.scale, h = (top - bottom) * this.scale;
    ctx.fillStyle = '#0c233275';
    ctx.fillRect(x, y, w, h);
    ctx.font = `600 ${this.width < 430 ? 11 : 13}px system-ui, sans-serif`;
    ctx.lineWidth = 1;
    for (let col = left; col <= right; col++) {
      ctx.strokeStyle = '#85c7c449';
      this.line([{ x: col, y: bottom }, { x: col, y: top }]);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#d8ede6';
      ctx.fillText(String(col), this.project({ x: col, y: bottom })[0], y + h + 18);
    }
    for (let row = bottom; row <= top; row++) {
      ctx.strokeStyle = row === 0 ? '#d5f0dbba' : '#85c7c449';
      this.line([{ x: left, y: row }, { x: right, y: row }]);
      ctx.textAlign = 'right';
      ctx.fillStyle = '#d8ede6';
      if (row) ctx.fillText(String(row).replace('-', '−'), x - 8, this.project({ x: left, y: row })[1] + 4);
    }
    ctx.strokeStyle = '#abdfcfac';
    ctx.strokeRect(x, y, w, h);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#e3f5eb';
    ctx.fillText('x', x + w + 12, y + h + 18);
    ctx.fillText('y', x - 11, y - 10);
  }

  private actor(figure: Figure, point: Point, clip: string, age: number, height: number, reduced: boolean) {
    const ctx = this.ctx;
    ctx.save();
    ctx.translate(...this.project(point));
    const motion = this.poses.get(figure);
    const image = this.portraits.get(figure);
    if (motion) {
      drawPose(ctx, motion, { clip, age: age * HZ }, height, reduced ? 'essential' : 'full');
    } else if (image) {
      const width = image.width * height / image.height;
      ctx.drawImage(image, -width / 2, -height, width, height);
    }
    ctx.restore();
  }

  private pot(round: GraphRound) {
    const pot = round.trial.pot;
    if (!pot) return;
    const ctx = this.ctx;
    const [x, y] = this.project({ x: pot.left, y: pot.top });
    const [end, base] = this.project({ x: pot.right, y: pot.bottom });
    const w = end - x, h = base - y;
    const glaze = ctx.createLinearGradient(0, y, 0, base);
    glaze.addColorStop(0, '#ca8057');
    glaze.addColorStop(.57, '#9a4a36');
    glaze.addColorStop(1, '#743a31');
    ctx.fillStyle = glaze;
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = '#ebad7d';
    ctx.fillRect(x, y, w, Math.min(5, h * .19));
    ctx.fillStyle = '#e6a37784';
    ctx.fillRect(x + 2, y + h * .72, w - 4, 1);
    ctx.strokeStyle = '#e3ae7faf';
    ctx.strokeRect(x, y, w, h);
  }

  private marker(point: Point, id: number, hitAge: number, reduced: boolean, next = false) {
    const radius = this.scale * hitRadius;
    const active = !Number.isFinite(hitAge);
    const ctx = this.ctx;
    if (!active && hitAge > .7) {
      this.dot(point, radius, '#25464c92', '#b7d7cb6e');
      return;
    }
    if (!next) this.actor('walker', { x: point.x, y: point.y - .23 }, active ? 'blocked' : hitAge < .16 ? 'hurt' : 'fall',
      active ? (this.frame?.now ?? 0) + id * .21 : Math.max(0, hitAge - .16), this.scale * .65, reduced);
    ctx.lineWidth = 1.4;
    if (next) ctx.setLineDash([3, 3]);
    this.dot(point, radius + 2, '', next ? '#b9cbfbd9' : active ? '#ffe894' : '#c5fff3');
    ctx.setLineDash([]);
    if (active) {
      const [x, y] = this.project(point);
      ctx.font = `700 ${Math.max(10, Math.min(13, radius + 3))}px system-ui`;
      ctx.textAlign = 'center';
      ctx.strokeStyle = '#172c35';
      ctx.lineWidth = 3;
      ctx.strokeText(String(id), x, y + 4);
      ctx.fillStyle = '#fff7d7';
      ctx.fillText(String(id), x, y + 4);
    }
  }

  private guide() {
    const ctx = this.ctx;
    ctx.setLineDash([3, 4]);
    ctx.strokeStyle = '#c9e1b2bd';
    ctx.lineWidth = 1.35;
    this.line([{ x: .07, y: -.12 }, { x: 2, y: -.12 }, { x: 2, y: .5 }]);
    ctx.setLineDash([]);
    ctx.fillStyle = '#e6efbe';
    ctx.font = '600 11px system-ui';
    ctx.textAlign = 'center';
    ctx.fillText('+2', ...this.project({ x: 1, y: -.39 }));
    const [x, y] = this.project({ x: 2.12, y: .08 });
    ctx.textAlign = 'left';
    ctx.fillText('+0,5', x, y);
  }

  draw(frame: GraphFrame) {
    this.frame = frame;
    if (!this.width) return;
    const { round, now, preview, fired, hits, flashes, reduced } = frame;
    const ctx = this.ctx;
    this.background(now, reduced);
    this.grid();
    if (round.trial.id === 'graph-straight') this.guide();
    this.pot(round);
    const sinceFire = now - fired;
    this.actor('fern', { x: -.12, y: -.24 }, sinceFire < .45 ? 'fire' : 'idle',
      sinceFire < .45 ? sinceFire : now, this.scale * .75, reduced);
    this.dot({ x: 0, y: 0 }, 3, '#f4f9c5', '#131f24');

    if (round.trial.phases.length > 1) {
      const age = phaseSeconds - round.transition;
      this.actor('glass-koi', { x: 6.9, y: -.38 }, round.transition ? 'phase' : round.result === 'win' ? 'fall' : 'restrained',
        round.transition ? age : round.result === 'win' ? now - frame.resolved : now, this.scale * 1.24, reduced);
      if (round.transition) {
        const [x, y] = this.project({ x: 6.9, y: -.19 });
        drawEffectStrip(ctx, this.effects, 'tide-splash', x, y, age * HZ, !reduced, this.scale / 64);
      }
    }
    const firstPhase = round.trial.phases[0];
    for (const [index, target] of round.targets.entries()) {
      const old = round.transition ? firstPhase[index % firstPhase.length] : undefined;
      const t = reduced ? 1 : 1 - (round.transition / phaseSeconds) ** 2;
      const point = old ? { x: old.x + (target.x - old.x) * t, y: old.y + (target.y - old.y) * t } : target;
      if (old && !reduced) this.marker(target, target.id, Infinity, reduced, true);
      this.marker(point, target.id, now - (hits.get(target.id) ?? -Infinity), reduced, Boolean(old && !reduced));
    }

    if (!round.shot && preview && !round.result && !round.transition) {
      ctx.setLineDash([1, Math.max(4, this.scale * .079)]);
      ctx.lineCap = 'round';
      ctx.strokeStyle = '#142b32';
      ctx.lineWidth = 4.5;
      this.line(preview.samples);
      ctx.strokeStyle = '#e9f7c3';
      ctx.lineWidth = 2.4;
      this.line(preview.samples);
      ctx.setLineDash([]);
      for (const hit of preview.hits) this.dot(hit, 3.6, '#f5e59b', '#233a3b');
      if (preview.stop.kind === 'pot') this.dot(preview.stop, 4.5, '#f3936f', '#472826');
    }
    if (round.shot) {
      const { plan, x } = round.shot;
      const path = Array.from({ length: 17 }, (_, i) => {
        const t = Math.max(0, x - (16 - i) * .05);
        return { x: t, y: plan.at(t) };
      });
      ctx.lineCap = 'round';
      ctx.strokeStyle = '#35bbce68';
      ctx.lineWidth = 8;
      this.line(path);
      ctx.strokeStyle = '#aff5e4';
      ctx.lineWidth = 2.6;
      this.line(path);
      this.dot(path[16], 4.8, '#f4ffe1', '#90f3ec');
    }
    for (const flash of flashes) {
      const age = now - flash.at;
      const [x, y] = this.project(flash);
      ctx.lineWidth = 1.5;
      ctx.globalAlpha = 1 - Math.min(1, age / .48);
      this.dot(flash, reduced ? 8 : 5 + age * 21, '', flash.kind === 'pot' ? '#ffba8c' : '#c7ffef');
      drawEffectStrip(ctx, this.effects, flash.kind === 'hit' ? 'arc-spark' : 'tide-splash',
        x, y, age * HZ, !reduced, this.scale / 100);
      ctx.globalAlpha = 1;
    }
  }
}
