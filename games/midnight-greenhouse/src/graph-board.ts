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
const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
const canalFloor = .929;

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
    const leftMargin = clamp(width * .042, 32, 76), rightMargin = clamp(width * .025, 21, 50);
    const canopy = clamp(height * .16, 32, 158), foot = clamp(height * .08, 27, 60);
    const usableWidth = width - leftMargin - rightMargin, usableHeight = height - canopy - foot;
    this.scale = Math.min(usableWidth / (right - left), usableHeight / (top - bottom));
    this.originX = leftMargin + (usableWidth - this.scale * (right - left)) / 2;
    this.originY = (height + canopy - foot) / 2;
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
    ctx.fillStyle = '#527264';
    ctx.fillRect(0, 0, width, height);
    const field = this.field;
    if (field) {
      const scale = Math.max(width / field.width, height / field.height);
      const w = field.width * scale, h = field.height * scale;
      const floor = this.project({ x: left, y: bottom })[1];
      const offset = floor - h * canalFloor + height * .055;
      ctx.drawImage(field, (width - w) / 2, clamp(offset, height - h, 0), w, h);
    }
    const [x, y] = this.project({ x: left, y: top });
    const w = (right - left) * this.scale, h = (top - bottom) * this.scale;
    const wash = ctx.createLinearGradient(0, y, 0, y + h);
    wash.addColorStop(0, '#132d3263');
    wash.addColorStop(.45, '#182c3529');
    wash.addColorStop(1, '#193a3760');
    ctx.fillStyle = wash;
    ctx.fillRect(x, y, w, h);

    const drift = reduced ? 0 : now * 31;
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();
    ctx.lineWidth = 1.15;
    ctx.strokeStyle = '#d4f6cf50';
    for (let row = 0; row < 3; row++) {
      const level = y + h * (.71 + .095 * row);
      for (let start = x - 117; start < x + w; start += 117) {
        const wave = start + (drift + row * 43) % 117;
        ctx.beginPath();
        ctx.moveTo(wave, level);
        ctx.quadraticCurveTo(wave + 19, level - 3, wave + 45, level);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  private label(text: string, x: number, y: number) {
    const ctx = this.ctx;
    ctx.save();
    ctx.lineWidth = 3.5;
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#283a32';
    ctx.fillStyle = '#fff2c9';
    ctx.strokeText(text, x, y);
    ctx.fillText(text, x, y);
    ctx.restore();
  }

  private grid() {
    const ctx = this.ctx;
    const [x, y] = this.project({ x: left, y: top });
    const w = (right - left) * this.scale, h = (top - bottom) * this.scale;
    const size = Math.round(clamp(this.scale * .22, 11, 17));
    ctx.font = `750 ${size}px system-ui, sans-serif`;
    ctx.lineWidth = 1;
    for (let col = left; col <= right; col++) {
      ctx.strokeStyle = '#fff2c957';
      this.line([{ x: col, y: bottom }, { x: col, y: top }]);
      ctx.textAlign = 'center';
      this.label(String(col), this.project({ x: col, y: bottom })[0], y + h + size + 4);
    }
    for (let row = bottom; row <= top; row++) {
      const axis = [{ x: left, y: row }, { x: right, y: row }];
      if (row === 0) {
        ctx.strokeStyle = '#344c448c';
        ctx.lineWidth = 3;
        this.line(axis);
      }
      ctx.lineWidth = 1;
      ctx.strokeStyle = row === 0 ? '#fff1ca' : '#fff2c957';
      this.line(axis);
      ctx.textAlign = 'right';
      if (row) this.label(String(row).replace('-', '−'), x - 7, this.project({ x: left, y: row })[1] + size * .35);
    }
    ctx.strokeStyle = '#fff1cad9';
    ctx.lineWidth = 1.4;
    ctx.strokeRect(x, y, w, h);
    ctx.textAlign = 'center';
    this.label('x', x + w + 13, y + h + size + 4);
    this.label('y', x - 11, y - 9);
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
    const glaze = ctx.createLinearGradient(x, y, x + w, base);
    glaze.addColorStop(0, '#dc9562');
    glaze.addColorStop(.45, '#ab5239');
    glaze.addColorStop(1, '#713727');
    const lip = clamp(h * .16, 3, 13);
    ctx.fillStyle = glaze;
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = '#6f362b';
    ctx.fillRect(x, base - lip * .55, w, lip * .55);
    ctx.strokeStyle = '#773f2c';
    ctx.lineWidth = 1.4;
    ctx.strokeRect(x, y, w, h);
    ctx.fillStyle = '#e8ae77';
    ctx.fillRect(x, y, w, lip);
    ctx.fillStyle = '#f3ca92';
    ctx.fillRect(x + 2, y + 1, w - 4, Math.max(1, lip / 4));
    ctx.strokeStyle = '#ebad799c';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x + w * .12, y + h * .69);
    ctx.lineTo(x + w * .88, y + h * .69);
    ctx.stroke();
    for (const center of [.36, .50, .64]) {
      const detail = h * .10;
      const cx = x + w * center, cy = y + h * .46;
      ctx.beginPath();
      ctx.moveTo(cx - detail, cy);
      ctx.quadraticCurveTo(cx, cy - detail * 1.5, cx + detail, cy);
      ctx.quadraticCurveTo(cx, cy + detail * 1.5, cx - detail, cy);
      ctx.stroke();
    }
  }

  private marker(point: Point, id: number, hitAge: number, reduced: boolean, next = false) {
    const radius = this.scale * hitRadius;
    const active = !Number.isFinite(hitAge);
    const ctx = this.ctx;
    if (!active && hitAge > .7) {
      ctx.lineWidth = 1;
      this.dot(point, radius, '#3154454a', '#fff2c965');
      return;
    }
    if (!next) this.actor('walker', { x: point.x, y: point.y - .28 }, active ? 'blocked' : hitAge < .16 ? 'hurt' : 'fall',
      active ? (this.frame?.now ?? 0) + id * .21 : Math.max(0, hitAge - .16), this.scale * .82, reduced);
    if (next) ctx.setLineDash([3, 3]);
    ctx.lineWidth = 3;
    this.dot(point, radius + 1, '', '#263a3593');
    ctx.lineWidth = 1.5;
    this.dot(point, radius + 1, '', next ? '#dfd9f4' : active ? '#ffe8a1' : '#c5fff3');
    ctx.setLineDash([]);
    if (active) {
      const [x, y] = this.project(point);
      const size = clamp(radius * .48 + 3.5, 7, 13);
      const cx = x + radius + size * .9, cy = y - radius - size * .54;
      ctx.beginPath();
      ctx.arc(cx, cy, size, 0, Math.PI * 2);
      ctx.fillStyle = next ? '#eee4f5' : '#fff1c9';
      ctx.fill();
      ctx.strokeStyle = next ? '#65447c' : '#844526';
      ctx.stroke();
      ctx.textAlign = 'center';
      ctx.font = `800 ${Math.round(size * 1.2)}px system-ui, sans-serif`;
      ctx.fillStyle = '#3f2920';
      ctx.fillText(String(id), cx, cy + size * .41);
    }
  }

  private guide() {
    const ctx = this.ctx;
    ctx.setLineDash([3, 4]);
    ctx.strokeStyle = '#fff2c9b5';
    ctx.lineWidth = 1.5;
    this.line([{ x: .07, y: -.15 }, { x: 2, y: -.15 }, { x: 2, y: .5 }]);
    ctx.setLineDash([]);
    ctx.font = `750 ${Math.round(clamp(this.scale * .19, 10, 15))}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    this.label('+2', ...this.project({ x: 1, y: -.41 }));
    const [x, y] = this.project({ x: 2.12, y: .12 });
    ctx.textAlign = 'left';
    this.label('+0,5', x, y);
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
      sinceFire < .45 ? sinceFire : now, this.scale * .92, reduced);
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
    const previousPhase = round.trial.phases[round.phase - 1];
    for (const [index, target] of round.targets.entries()) {
      const old = round.transition ? previousPhase[index % previousPhase.length] : undefined;
      const t = reduced ? 1 : 1 - (round.transition / phaseSeconds) ** 2;
      const point = old ? { x: old.x + (target.x - old.x) * t, y: old.y + (target.y - old.y) * t } : target;
      if (old && !reduced) this.marker(target, target.id, Infinity, reduced, true);
      this.marker(point, target.id, now - (hits.get(target.id) ?? -Infinity), reduced, Boolean(old && !reduced));
    }

    if (!round.shot && preview && !round.result && !round.transition) {
      ctx.save();
      ctx.setLineDash([1, clamp(this.scale * .09, 5, 14)]);
      ctx.lineCap = 'round';
      ctx.strokeStyle = '#243a38';
      ctx.lineWidth = 5.3;
      this.line(preview.samples);
      ctx.strokeStyle = '#fff3a5';
      ctx.lineWidth = 2.7;
      this.line(preview.samples);
      ctx.restore();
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
