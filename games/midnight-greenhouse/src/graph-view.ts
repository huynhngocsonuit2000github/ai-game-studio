import type { Sound } from './audio.js';
import { GraphBoard } from './graph-board.js';
import type { GraphFrame } from './graph-board.js';
import { GraphRound, graphGroups, graphTrials, planShot } from './graph-puzzles.js';
import type { GraphEvent, GraphGroup, GraphId } from './graph-puzzles.js';
import type { GraphProgress } from './graph-progress.js';

export const graphHeading = 'Phòng Thí Nghiệm Quỹ Đạo';
const vi = new Intl.NumberFormat('vi', { maximumFractionDigits: 4 });
const number = (value: number) => vi.format(value).replace('-', '−');

const formulaSamples = {
  cubic: { label: 'Bậc ba', value: 'x^3/256-x/8' },
  sin: { label: 'Sin', value: 'sin(pi*x/4)' },
  cos: { label: 'Cos', value: 'cos(pi*x/4)-1' },
  tan: { label: 'Tan', value: 'tan(x/8)' },
  mixed: { label: 'Hàm kết hợp', value: 'sin(pi*x/4)+x/16' },
};

export function graphCards(unlocked: boolean, progress: GraphProgress, openGroup: GraphGroup) {
  return `<section class="graph-menu" aria-labelledby="graph-heading">
    <header><h2 id="graph-heading" class="chapter">${graphHeading}</h2>
      <p>Chọn thử thách và dẫn tia nước qua các tọa độ. Hàm lượng giác dùng radian.</p></header>
    <div class="graph-groups">${graphGroups.map(({ id, title }) => {
      const trials = graphTrials.filter((trial) => trial.group === id);
      const completed = trials.filter((trial) => progress.cleared(trial.id)).length;
      return `<details class="graph-level-group" data-graph-group="${id}" ${id === openGroup ? 'open' : ''}>
        <summary><strong>${title}</strong><span>${unlocked ? `${completed}/${trials.length} đã qua` : `${trials.length} bài`}</span></summary>
        <div class="graph-trials">${trials.map((trial) => {
          const cleared = progress.cleared(trial.id);
          const count = trial.phases.reduce((sum, phase) => sum + phase.length, 0);
          return `<article class="stage graph-card" data-trial="${trial.id}">
            <p class="kicker">${count} điểm · ${trial.ammo} lượt bắn${cleared ? ' · Đã qua' : ''}</p>
            <h3>${trial.title}</h3><p>${trial.description}</p>
            ${unlocked ? `<button class="primary" data-graph="${trial.id}">${cleared ? 'Chơi lại' : 'Chơi'}<span class="visually-hidden"> ${trial.title}</span></button>` : ''}
          </article>`;
        }).join('')}</div></details>`;
    }).join('')}</div><p class="graph-storage" role="status">${progress.message}</p></section>`;
}

type Options = {
  sound: Sound;
  reduced: () => boolean;
  exit: () => void;
  next: (id: GraphId) => void;
  progress: GraphProgress;
};

export class GraphView {
  readonly node = document.createElement('section');
  private board: GraphBoard;
  private frame: GraphFrame;
  private prompt: string;
  private animation = 0;
  private last = 0;
  private resultAt = Infinity;
  private manualPause = false;
  private suspended = false;
  private assist = false;
  private readonly trial;
  private readonly controls: HTMLFieldSetElement;
  private readonly formula: HTMLInputElement;
  private readonly shape: HTMLSelectElement;
  private readonly slope: HTMLInputElement;
  private readonly curve: HTMLInputElement;
  private readonly span: HTMLInputElement;
  private readonly fire: HTMLButtonElement;

  constructor(mount: HTMLElement, id: GraphId, private options: Options) {
    this.trial = graphTrials.find((trial) => trial.id === id)!;
    this.node.className = 'game graph-game';
    this.node.setAttribute('aria-labelledby', 'graph-title');
    this.node.innerHTML = `<header class="game-header graph-game-head">
      <div><p class="kicker">${graphHeading}</p><h1 id="graph-title" tabindex="-1">${this.trial.title}</h1></div>
      <div class="graph-nav">
        <button class="secondary" data-action="exit">Giải Đố</button>
        <button class="secondary" data-action="restart">Chơi lại</button>
        <button class="secondary" data-action="pause" aria-pressed="false">Tạm dừng</button>
        <button class="secondary" id="fullscreen" aria-pressed="false">Toàn màn hình</button>
      </div>
      <p id="fullscreen-status" role="status"></p>
    </header>
    <div class="playfield graph-layout">
      <div class="board-column graph-field">
        <div class="graph-hud">
          <span class="graph-launcher"><img src="./art/retro/plants/fern.webp" alt="" width="38" height="38">Mầm Quỹ Đạo</span>
          <div class="badges">
            <div class="badge"><img class="icon" src="./art/retro/icons/seed.webp" alt=""><strong id="graph-ammo"></strong></div>
            <div class="badge"><img class="icon" src="./art/retro/icons/flag.webp" alt=""><strong id="graph-remaining"></strong></div>
          </div>
        </div>
        <div class="board graph-plot">
          <canvas role="img" aria-label="Sân quỹ đạo. Trục x từ 0 đến 8, trục y từ −2 đến 2. Mầm ở gốc tọa độ."></canvas>
          <div class="graph-result" hidden>
            <h2 tabindex="-1"></h2><p></p><p class="graph-storage"></p>
            <div class="actions">
              <button class="primary" data-action="retry">Thử lại</button>
              <button class="primary" data-action="next">Màn tiếp</button>
              <button class="secondary" data-action="return">Giải Đố</button>
            </div>
          </div>
        </div>
        <p class="readout" id="graph-coordinates" tabindex="0" hidden></p>
      </div>
      <aside class="deck graph-console" aria-label="Điều khiển quỹ đạo">
        <fieldset id="graph-controls" aria-label="Ngắm quỹ đạo">
          <label class="graph-shape" for="graph-shape"><span>Dạng quỹ đạo</span>
            <select id="graph-shape">
              <option value="line">Đường thẳng</option><option value="curve">Đường cong bậc hai</option>
              <optgroup label="Hàm mẫu (radian)">
                ${Object.entries(formulaSamples).map(([key, { label }]) => `<option value="${key}">${label}</option>`).join('')}
              </optgroup>
              <option value="custom">Tự nhập</option>
            </select>
          </label>
          <label class="graph-slider" id="graph-slope-row" for="graph-slope"><span>Hệ số a</span>
            <output for="graph-slope"></output><input id="graph-slope" type="range" min="-1" max="1" step="0.05" value="0">
          </label>
          <div class="graph-curve-rows" hidden>
            <label class="graph-slider" for="graph-curve"><span>Hệ số a</span>
              <output for="graph-curve"></output><input id="graph-curve" type="range" min="-4" max="4" step="1" value="1">
            </label>
            <label class="graph-slider" for="graph-span"><span>Độ rộng b</span>
              <output for="graph-span"></output><input id="graph-span" type="range" min="4" max="14" step="1" value="10">
            </label>
            <div class="graph-chips" role="group" aria-label="Chọn nhanh hệ số a">
              <button class="secondary" data-fraction="1">1/16</button><button class="secondary" data-fraction="-1">−1/16</button>
            </div>
          </div>
          <label class="graph-formula" for="graph-formula"><span>Công thức</span><span class="graph-input"><b aria-hidden="true">y =</b>
            <input id="graph-formula" type="text" aria-describedby="graph-feedback" inputmode="text" autocomplete="off" autocapitalize="none" spellcheck="false">
          </span></label>
        </fieldset>
        <p class="graph-feedback" id="graph-feedback" role="status"></p>
        <div class="graph-tools">
          <button class="primary" id="graph-fire">Bắn</button>
          <button class="secondary" data-action="hint" aria-expanded="false" aria-controls="graph-hint">Gợi ý</button>
          <button class="secondary" data-action="assist" aria-pressed="false" aria-controls="graph-coordinates">Tọa độ</button>
        </div>
        <p class="graph-hint" id="graph-hint" hidden>${this.trial.hint}</p>
        <p class="graph-storage" id="graph-status" role="status">${options.progress.message}</p>
      </aside>
    </div>`;
    mount.replaceChildren(this.node);
    this.controls = this.get('#graph-controls');
    this.formula = this.get('#graph-formula');
    this.shape = this.get('#graph-shape');
    this.slope = this.get('#graph-slope');
    this.curve = this.get('#graph-curve');
    this.span = this.get('#graph-span');
    this.fire = this.get('#graph-fire');
    this.prompt = '';
    this.frame = this.freshFrame();
    this.board = new GraphBoard(this.get('canvas'));
    this.bind();
    this.reset();
    document.addEventListener('visibilitychange', this.visibility);
    this.animation = requestAnimationFrame(this.tick);
  }

  private get<T extends HTMLElement = HTMLElement>(selector: string) { return this.node.querySelector<T>(selector)!; }

  private freshFrame(): GraphFrame {
    return { round: new GraphRound(this.trial), now: 0, fired: -Infinity, resolved: Infinity, hits: new Map(), flashes: [],
      reduced: this.options.reduced() };
  }

  private reset = () => {
    this.options.sound.clearVoices();
    this.frame = this.freshFrame();
    this.manualPause = false;
    this.last = 0;
    this.resultAt = Infinity;
    this.get('.graph-result').hidden = true;
    this.get('#graph-hint').hidden = true;
    this.get('[data-action=hint]').setAttribute('aria-expanded', 'false');
    this.shape.value = 'line';
    this.slope.value = '0';
    this.curve.value = '1';
    this.span.value = '10';
    this.buildFormula();
    this.suspendAudio();
    this.get('h1').focus();
  };

  private bind() {
    for (const action of ['exit', 'return']) this.get<HTMLButtonElement>(`[data-action=${action}]`).onclick = this.options.exit;
    for (const action of ['restart', 'retry']) this.get<HTMLButtonElement>(`[data-action=${action}]`).onclick = this.reset;
    this.get<HTMLButtonElement>('[data-action=pause]').onclick = this.togglePause;
    this.get<HTMLButtonElement>('[data-action=next]').onclick = () => {
      const next = graphTrials[graphTrials.findIndex(({ id }) => id === this.trial.id) + 1];
      if (next) this.options.next(next.id);
    };
    this.get<HTMLButtonElement>('[data-action=hint]').onclick = () => {
      const hint = this.get('#graph-hint');
      hint.hidden = !hint.hidden;
      this.get('[data-action=hint]').setAttribute('aria-expanded', String(!hint.hidden));
    };
    this.get<HTMLButtonElement>('[data-action=assist]').onclick = () => {
      this.assist = !this.assist;
      this.update();
    };
    this.shape.onchange = this.buildFormula;
    for (const slider of [this.slope, this.curve, this.span]) slider.oninput = this.buildFormula;
    for (const chip of this.node.querySelectorAll<HTMLButtonElement>('[data-fraction]')) {
      chip.onclick = () => { this.curve.value = chip.dataset.fraction!; this.shape.value = 'curve'; this.buildFormula(); };
    }
    this.formula.oninput = () => {
      this.shape.value = 'custom';
      this.syncShape();
      this.preview();
    };
    this.formula.onkeydown = (event) => {
      if (event.key !== 'Enter' || event.isComposing || event.repeat) return;
      event.preventDefault();
      this.launch();
    };
    this.fire.onclick = this.launch;
  }

  private syncShape() {
    this.controls.dataset.shape = this.shape.value;
    // Keep the preset controls in place while typing without displaying their old readouts.
    if (this.shape.value === 'custom') return;
    this.get('#graph-slope-row').hidden = this.shape.value !== 'line';
    this.get('.graph-curve-rows').hidden = this.shape.value !== 'curve';
  }

  private buildFormula = (event?: Event) => {
    if (event?.currentTarget === this.slope) this.shape.value = 'line';
    if (event?.currentTarget === this.curve || event?.currentTarget === this.span) this.shape.value = 'curve';
    this.syncShape();
    const a = this.curve.valueAsNumber;
    const coefficient = a === 0 ? '0' : `${a < 0 ? '−' : ''}${Math.abs(a)}/16`;
    this.get('output[for=graph-slope]').textContent = number(this.slope.valueAsNumber);
    this.get('output[for=graph-curve]').textContent = coefficient;
    this.get('output[for=graph-span]').textContent = this.span.value;
    if (this.shape.value === 'line') this.formula.value = `${number(this.slope.valueAsNumber)}*x`;
    if (this.shape.value === 'curve') this.formula.value = a === 0 ? '0*x'
      : `${a < 0 ? '−' : ''}${Math.abs(a) === 1 ? '' : Math.abs(a) + '*'}x*(${this.span.value}-x)/16`;
    const sample = formulaSamples[this.shape.value as keyof typeof formulaSamples];
    if (sample) this.formula.value = sample.value;
    this.preview();
  };

  private preview() {
    const { round } = this.frame;
    try {
      this.frame.preview = planShot(this.formula.value, round.live, round.trial.pot);
      const { stop, hits } = this.frame.preview;
      this.prompt = `Dự kiến trúng ${hits.length}/${round.live.length} mục tiêu.${stop.kind === 'pot' ? ' Tia chạm chậu.' : ''}`;
      this.formula.removeAttribute('aria-invalid');
    } catch (error) {
      this.frame.preview = undefined;
      this.prompt = error instanceof Error ? error.message : 'Kiểm tra công thức.';
      this.formula.setAttribute('aria-invalid', 'true');
    }
    this.update();
    this.board.draw(this.frame);
  }

  private get paused() { return this.manualPause || this.suspended || document.hidden; }

  private suspendAudio() { this.options.sound.setPaused(this.paused); }

  suspend(suspended: boolean) {
    this.suspended = suspended;
    this.last = 0;
    this.suspendAudio();
    this.update();
  }

  togglePause = () => {
    if (this.frame.round.result) return;
    this.manualPause = !this.manualPause;
    this.last = 0;
    this.suspendAudio();
    this.update();
  };

  private visibility = () => {
    this.last = 0;
    this.suspendAudio();
    this.update();
  };

  private launch = () => {
    const frame = this.frame;
    if (this.paused || !frame.preview || !frame.round.fire(frame.preview)) return;
    frame.fired = frame.now;
    void this.options.sound.cue('fern');
    this.update();
  };

  private update() {
    const { round } = this.frame;
    const text = (selector: string, value: string) => {
      const node = this.get(selector);
      if (node.textContent !== value) node.textContent = value;
    };
    text('#graph-ammo', `${round.ammo}/${this.trial.ammo} lượt bắn`);
    text('#graph-remaining', `${this.trial.phases.length > 1 ? `Pha ${round.phase + 1} · ` : ''}${round.live.length} mục tiêu`);
    text('#graph-feedback', this.manualPause ? 'Đã tạm dừng.' : round.shot ? 'Tia nước đang bay…'
      : round.transition ? 'Cá Kính đổi pha…' : round.result ? (round.result === 'win' ? 'Đã trúng mọi mục tiêu.' : 'Đã hết lượt bắn.') : this.prompt);
    this.get('#graph-feedback').dataset.invalid = String(!this.frame.preview && round.canFire && !this.manualPause);
    const pause = this.get<HTMLButtonElement>('[data-action=pause]');
    pause.textContent = this.manualPause ? 'Tiếp tục' : 'Tạm dừng';
    pause.setAttribute('aria-pressed', String(this.manualPause));
    pause.disabled = Boolean(round.result);
    // Read-only preserves input focus when Enter launches a shot.
    this.formula.readOnly = !round.canFire || this.paused;
    for (const node of this.controls.querySelectorAll<HTMLButtonElement | HTMLInputElement | HTMLSelectElement>(
      'select, input[type=range], button')) node.disabled = this.formula.readOnly;
    this.fire.disabled = this.formula.readOnly || !this.frame.preview;
    const coordinates = this.get('#graph-coordinates');
    coordinates.hidden = !this.assist;
    this.get('[data-action=assist]').setAttribute('aria-pressed', String(this.assist));
    const points = round.live.map(({ id, x, y }) => `${id} (${number(x)}; ${number(y)})`).join(' · ');
    text('#graph-coordinates', points ? `Mục tiêu · ${points}` : 'Không còn mục tiêu trong pha này.');
  }

  private events(events: GraphEvent[]) {
    for (const event of events) {
      if (event.type === 'hit' || event.type === 'stop') {
        this.frame.flashes.push({ x: event.x, y: event.y, at: this.frame.now,
          kind: event.type === 'hit' ? 'hit' : event.kind });
        if (event.type === 'hit') {
          this.frame.hits.set(event.id, this.frame.now);
          void this.options.sound.cue('arc-transfer');
        } else if (event.kind === 'pot') void this.options.sound.cue('shield-chip');
        if (event.type === 'stop') this.frame.resolved = this.frame.now;
      } else if (event.type === 'phase') void this.options.sound.cue('koi-surge');
      else if (event.type === 'ready') this.preview();
      else if (event.type === 'win' || event.type === 'lose') {
        if (event.type === 'win') this.options.progress.clear(this.trial.id);
        this.resultAt = this.frame.now + .55;
      }
    }
    this.update();
  }

  private showResult() {
    const win = this.frame.round.result === 'win';
    const result = this.get('.graph-result');
    const heading = result.querySelector('h2')!;
    heading.textContent = win ? 'Đã qua thử thách' : 'Chưa hoàn thành';
    result.querySelector('p')!.textContent = win ? 'Đã trúng mọi mục tiêu.' : `Đã hết lượt bắn. Thử y = ${this.trial.example}.`;
    result.querySelector('.graph-storage')!.textContent = this.options.progress.message;
    this.get('[data-action=retry]').className = win ? 'secondary' : 'primary';
    this.get('[data-action=next]').hidden = !win || this.trial.id === graphTrials[graphTrials.length - 1].id;
    this.get('[data-action=return]').className = win && this.get('[data-action=next]').hidden ? 'primary' : 'secondary';
    result.hidden = false;
    heading.focus();
    void this.options.sound.cue(win ? 'victory' : 'defeat');
  }

  private tick = (timestamp: number) => {
    const { round } = this.frame;
    const previousReduced = this.frame.reduced;
    this.frame.reduced = this.options.reduced();
    let redraw = previousReduced !== this.frame.reduced;
    if (!this.paused) {
      redraw ||= !this.frame.reduced || Boolean(round.shot || round.transition) || this.frame.flashes.length > 0;
      const delta = this.last ? (timestamp - this.last) / 1000 : 0;
      this.frame.now += delta;
      const events = this.frame.round.step(delta);
      if (events.length) this.events(events);
      this.frame.flashes = this.frame.flashes.filter(({ at }) => this.frame.now - at < .48);
      if (this.frame.now >= this.resultAt) {
        this.resultAt = Infinity;
        this.showResult();
      }
    }
    this.last = timestamp;
    if (redraw) this.board.draw(this.frame);
    this.animation = requestAnimationFrame(this.tick);
  };

  dispose() {
    cancelAnimationFrame(this.animation);
    document.removeEventListener('visibilitychange', this.visibility);
    this.board.dispose();
  }
}
