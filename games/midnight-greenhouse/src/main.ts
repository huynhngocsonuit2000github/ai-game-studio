import { adventureIds, cardDescription, cardStats, COLUMNS, HZ, LANES, levels, originalCards, originals, puzzles, rankedCard, roles } from './content.js';
import type { AdventureId, Campaign, CardId, Content, GameData, LevelId, PuzzleId, Rank, ScenarioId } from './content.js';
import { Garden } from './simulation.js';
import type { Command, Cue } from './simulation.js';
import { loadArena, Painter } from './renderer.js';
import { Save } from './save.js';
import { moonCues, Sound } from './audio.js';
import { FieldGuide } from './guide.js';
import { drawPose, loadMotion } from './motion.js';
import { GraphView, graphCards } from './graph-view.js';
import { GraphProgress } from './graph-progress.js';
import { graphTrials } from './graph-puzzles.js';
import type { GraphGroup, GraphId } from './graph-puzzles.js';
import { AdventureSave } from './adventure-save.js';
import type { AdventureRooms, Receipt } from './adventure-save.js';

const app = document.querySelector<HTMLElement>('#app')!;
const dialog = document.querySelector<HTMLDialogElement>('#dialog')!;
const announce = document.querySelector<HTMLParagraphElement>('#announce')!;
const byId = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const seconds = (ticks: number) => Math.max(0, Math.ceil(ticks / HZ));
const clock = (s: number) => Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
const renderText = (node: HTMLElement, value: string) => { if (node.textContent !== value) node.textContent = value; };

const save = new Save();
const sound = new Sound(save.settings);
const graphProgress = new GraphProgress();
const adventurePreview = Boolean(document.querySelector('meta[name="greenhouse-adventure-preview"]'));
let adventure: AdventureSave | undefined;
const adventureTips: Record<AdventureId, string> = {
  'exp-courtyard': 'Cột Gốm chặn đạn Dương Xỉ. Đặt cây ở phía ngoài cột hoặc dùng Lan Sét vì tia điện không bị cột chặn.',
  'exp-burrow': 'Bọ đánh dấu ô trồi sau hàng cây đầu tiên. Gai Cuộn hoặc Đèn Đom Đóm có thể buộc nó trồi tại chỗ.',
};
const recipeNames = { 'fern-recipe': 'Công thức Dương Xỉ Nảy', 'mirrorbud-recipe': 'Công thức Nụ Gương' };
let graphView: GraphView | undefined;
let graphGroup: GraphGroup = 'basics';
const stages = {
  raincourt: {
    beat: 'Giữ đèn lên', description: 'Trồng Dương Xỉ, nhặt Ánh Hạt rồi mở Lan Sét ở đợt 3.',
    tip: 'Đặt Dương Xỉ ở luống có cờ để đón nhóm đầu.',
  },
  'pump-gallery': {
    beat: 'Bơm chạy lại', description: 'Giữ thế trận khi van bơm gặp sự cố.',
    tip: 'Khi van báo đóng, chuyển nước sang luống khác. Dùng Rêu Thành giữ chân địch để Dương Xỉ bắn qua giáp.',
  },
  'lightning-dome': {
    beat: 'Hạt Tim nảy mầm', description: 'Đón Thợ Vườn Gốm trên mái nhà kính.',
    tip: 'Đợi Thợ Vườn Gốm đánh dấu luống rồi đổi hướng nước. Dùng Lựu Cầu Chì khi địch đi sát nhau.',
  },
  'firefly-lane': { beat: 'Đèn đã lên', description: 'Rọi luống sương và đón Nấm Đào ở dấu trồi.', tip: 'Đặt Đèn gần giữa luống 2. Giữ thêm một hàng chắn phía sau dấu đất.' },
  'veil-garden': { beat: 'Sương đã tan', description: 'Đón Nấm Dù và cắt nhịp Nấm Trống.', tip: 'Gai và sét đánh xuyên tán dù. Đặt Đèn ở luống cần giữ tầm nhìn.' },
  'lantern-festival': { beat: 'Hội đèn bừng sáng', description: 'Giữ hai luống sương và dọn giỏ trước khi nở.', tip: 'Tưới luống đang dồn địch để Lan Sét nối tia.' },
  'moon-canal': { beat: 'Bờ trăng vững vàng', description: 'Giữ nhịp tấn công khi nước tràn các ô giữa.', tip: 'Bèo Neo bảo vệ hai ô mỗi bên. Canh dải nước trước khi Rêu Lướt tăng tốc.' },
  'tidal-crossing': { beat: 'Hai dòng đã yên', description: 'Tưới cho Lan Sét và dẫn tia sang luống bên.', tip: 'Đặt Cỏ trong hai ô quanh Lan Sét, ngang tầm địch ở luống bên.' },
  'glass-koi': { beat: 'Cá Kính lặng xuống', description: 'Đón Cá Kính ở luống 3 và giữ các điểm nó có thể trồi lên.', tip: 'Trải cây chắn ở các luống kế bên. Cá Kính đổi luống theo dấu mặt nước.' },
} satisfies Record<LevelId, { beat: string; description: string; tip: string }>;

let view: 'title' | 'map' | 'adventure' | 'prep' | 'puzzles' | 'graph' | 'play' | 'ending' = 'title';
let nurseryData: Omit<GameData, 'campaign'>;
let nurseryCard: CardId = 'fern';
let nurseryBack: (() => void) | undefined;
let nurseryPending = false;
let nurseryTab: 'ranks' | 'seals' = 'ranks';
let lastNurseryPointer = -Infinity;
let chosenDeck: CardId[] = [];
const savedDecks = new Map<LevelId | AdventureId, CardId[]>();
let prepId: LevelId | AdventureId;
const deckOrder = () => content.level.zone || content.adventure ? content.cards.map(({ id }) => id) : originalCards;
const format = new Intl.NumberFormat('vi', { maximumFractionDigits: 2 });
const isAdventure = (id: ScenarioId): id is AdventureId => (adventureIds as readonly string[]).includes(id);
const isCampaign = (id: ScenarioId): id is LevelId => (levels as readonly string[]).includes(id);
let campaign: Campaign;
let content: Content;
const arenaPromises = new Map<string, ReturnType<typeof loadArena>>();
let activeTip = '';
let guide: FieldGuide | undefined;
let guideOrigin: HTMLElement | null = null;
let guideFocus: HTMLElement | null = null;
let guideFromPause = false;
let endingFrame = 0;
const introduced = new Set<ScenarioId>();
let garden: Garden | undefined;
let painter: Painter | undefined;
let selection: CardId | 'remove' | null = null;
let focusTile = 0;
let selectedTile: number | null = null;
let previous: HTMLElement | null = null;
let paused = false;
let busy = false;
let animation = 0;
let lastFrame = 0;
let accumulated = 0;
let lastFeedback = '';
let cardNodes: HTMLButtonElement[] = [];
let valveNodes: HTMLButtonElement[] = [];
let tileNodes: HTMLButtonElement[] = [];
const tokenNodes = new Map<number, HTMLButtonElement>();
let tutorialStep: 'plant' | 'drop' | 'done' = 'done';
let lastResultFrame = 0;
let resultMotion = 0;
let collectedAt = -Infinity;
let collectedAmount = 0;
let lastCreditAnnouncement = -Infinity;

const icon = (name: string) => `<img class="icon" src="./art/retro/icons/${name}.webp" alt="">`;
const guidePath = '#so-tay';
const inGuide = () => location.hash === guidePath || location.hash.startsWith(guidePath + '/');

function showGuide(id?: CardId) {
  if (guide) return;
  guideFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  guideFromPause = dialog.open && guideFocus?.id === 'pause-guide';
  history.pushState({}, '', guidePath + '/plants' + (id ? '/' + id : ''));
  mountGuide();
}

function mountGuide() {
  if (guide) { guide.route(); return; }
  guideOrigin = app.firstElementChild as HTMLElement | null;
  if (garden && !garden.result) {
    closeDialog();
    pause();
  }
  graphView?.suspend(true);
  if (guideOrigin) guideOrigin.hidden = true;
  guide = new FieldGuide(() => {
    history.pushState({}, '', location.pathname + location.search);
    dismissGuide();
  }, () => save.settings.reduced, (id) => garden ? garden.cards.get(id) : effectiveCard(id));
  app.append(guide.node);
  document.title = 'Sổ tay Nhà Kính';
  void guide.open();
}

function dismissGuide() {
  if (!guide) return;
  guide.close();
  guide = undefined;
  if (guideOrigin) guideOrigin.hidden = false;
  graphView?.suspend(false);
  document.title = 'Nhà Kính Sau Nửa Đêm';
  if (garden && !garden.result) {
    pauseMenu();
    if (guideFromPause) byId('pause-guide').focus();
  } else if (guideFocus?.isConnected) guideFocus.focus();
  else head();
  guideOrigin = null;
  guideFocus = null;
  guideFromPause = false;
}

window.addEventListener('hashchange', () => {
  if (!campaign) return;
  if (inGuide()) mountGuide();
  else dismissGuide();
});

function head() { app.querySelector<HTMLElement>('h1')?.focus(); }
function storageMessage() { return save.unavailable ? 'Trình duyệt đang chặn lưu. Tiến độ chỉ giữ trong phiên này.' : ''; }

function syncFullscreen() {
  const button = document.querySelector<HTMLButtonElement>('#fullscreen');
  if (!button) return;
  const isFullscreen = document.fullscreenElement === document.documentElement;
  renderText(button, isFullscreen ? 'Thoát toàn màn hình' : 'Toàn màn hình');
  button.setAttribute('aria-pressed', String(isFullscreen));
  if (isFullscreen) renderText(byId('fullscreen-status'), '');
}

async function toggleFullscreen() {
  const status = byId('fullscreen-status');
  renderText(status, '');
  try {
    if (document.fullscreenElement === document.documentElement) await document.exitFullscreen();
    else if (!document.fullscreenEnabled || !document.documentElement.requestFullscreen) {
      renderText(status, 'Trình duyệt đang dùng chế độ vừa cửa sổ.');
    } else await document.documentElement.requestFullscreen();
  } catch {
    renderText(status, 'Không bật được toàn màn hình. Sân vẫn vừa cửa sổ.');
  }
}

document.addEventListener('fullscreenchange', syncFullscreen);

function leaveBoard() {
  graphView?.dispose();
  graphView = undefined;
  cancelAnimationFrame(animation);
  cancelAnimationFrame(endingFrame);
  garden = undefined;
  painter?.dispose();
  painter = undefined;
  paused = false;
  tokenNodes.clear();
  sound.clearVoices();
  sound.setScene('off');
  sound.setPaused(false);
}

function adventureLink(id: string) {
  return adventure ? `<button id="${id}" class="secondary" ${save.puzzlesUnlocked ? '' : 'aria-disabled="true" aria-describedby="' + id + '-lock"'}>Phiêu lưu</button>
    ${save.puzzlesUnlocked ? '' : `<small id="${id}-lock" class="adventure-lock">Hoàn thành Sân Mưa để mở.</small>`}` : '';
}

function bindAdventureLink(id: string) {
  const button = byId(id);
  if (button) button.onclick = adventureMap;
}

function adventureMap() {
  if (!adventure || !save.puzzlesUnlocked) return;
  closeDialog();
  leaveBoard();
  view = 'adventure';
  adventure.refresh();
  const store = adventure;
  app.innerHTML = `<section class="map adventure-map">
    <header class="map-header"><div><h1 tabindex="-1">Biên Niên Nhà Kính</h1>
      <div class="actions"><button id="exp-back" class="secondary">Bản đồ</button>
        <button id="exp-nursery" class="secondary">Xưởng Ươm</button></div></div></header>
    <div class="adventure-ledger"><strong>${store.shards} Mảnh Mầm</strong>
      <span>Gác Mầm · Bậc ${store.xp >= 25 ? 2 : 1} · ${store.xp} XP</span></div>
    <p role="status">${store.issue}</p>
    <div class="stage-list">${adventureIds.map((id, index) => {
      const { level, arena, reward } = store.rooms[id];
      const unlocked = store.unlocked(id);
      const record = store.record(id);
      return `<article class="stage ${unlocked ? 'playable' : 'locked'}">
        <img src="./art/${arena.cardAsset ?? arena.boardAsset}" alt="">
        <h2>${level.title}</h2><p>${adventureTips[id]}</p>
        <p>${record ? `Kỷ lục ${clock(Math.round(record.ticks / HZ))} · ${record.core}/3 Hạt Tim`
          : `Thưởng lần đầu · ${reward.shards} Mảnh Mầm · ${reward.xp} XP`}</p>
        ${unlocked ? `<button data-exp-room="${id}" class="primary">${record ? 'Chơi lại' : 'Chọn bộ thẻ'}<span class="visually-hidden"> ${level.title}</span></button>`
          : `<p>Hoàn thành ${store.rooms[adventureIds[index - 1]].level.title} để mở.</p>`}
      </article>`;
    }).join('')}</div>
  </section>`;
  byId('exp-back').onclick = map;
  byId('exp-nursery').onclick = () => openNursery(() => { closeDialog(); adventureMap(); byId('exp-nursery').focus(); }, 'seals');
  for (const button of app.querySelectorAll<HTMLButtonElement>('[data-exp-room]')) {
    button.onclick = () => enterAdventure(button.dataset.expRoom as AdventureId);
  }
  head();
}

function enterAdventure(id: AdventureId) {
  if (busy || !adventure || !save.puzzlesUnlocked) return;
  adventure.refresh();
  if (!adventure.unlocked(id)) return;
  closeDialog();
  prepId = id;
  chosenDeck = savedDecks.get(id) ?? [...adventure.rooms[id].level.suggestedDeck!];
  prep();
}

function battleMap() {
  if (content.adventure) adventureMap();
  else map();
}

function title() {
  leaveBoard();
  view = 'title';
  app.innerHTML = `<section class="hero">
    <img class="hero-art" src="./cover.webp" alt="">
    <div class="hero-page">
      <h1 tabindex="-1">Nhà Kính<br>Sau Nửa Đêm</h1>
      <p>Chăm cây và giữ Hạt Tim qua chín ca trực.</p>
      <button id="enter" class="primary">Chơi</button>
      <div class="actions"><button id="choose-stage" class="secondary">Chọn màn</button>
        <button id="title-puzzles" class="secondary">Giải Đố</button>
        <button id="title-nursery" class="secondary">Xưởng Ươm</button>
        <button id="title-guide" class="secondary">Sổ tay</button>${adventureLink('title-exp')}</div>
    </div></section>`;
  byId('enter').onclick = () => {
    const next = levels.find((id) => save.unlocked(id) && !save.record(id) && !save.legacy(id));
    if (next) enterStage(next);
    else map();
  };
  byId('choose-stage').onclick = map;
  byId('title-puzzles').onclick = puzzleMap;
  byId('title-nursery').onclick = () => openNursery(() => closeDialog());
  byId('title-guide').onclick = () => showGuide();
  bindAdventureLink('title-exp');
  head();
}

function map() {
  leaveBoard();
  view = 'map';
  app.innerHTML = `<section class="map"><header class="map-header">
    <div><h1 tabindex="-1">Bản đồ nhà kính</h1><div class="actions"><button id="map-guide" class="secondary">Sổ tay</button>
    <button id="map-puzzles" class="secondary">Giải Đố</button><button id="map-nursery" class="secondary">Xưởng Ươm</button>${adventureLink('map-exp')}</div></div>
  </header>${['Nhà Kính', 'Vườn Đom Đóm', 'Mương Trăng'].map((zone, chapter) => `<h2 class="chapter">${zone}</h2>
    <div class="stage-list">${levels.slice(chapter * 3, chapter * 3 + 3).map((id, offset) => {
      const index = chapter * 3 + offset;
      const { level, arena } = campaign[id];
      const record = save.record(id);
      const old = save.legacy(id);
      const available = save.unlocked(id);
      return `<article class="stage ${available ? 'playable' : 'locked'}">
        <img src="./art/${arena.cardAsset ?? arena.boardAsset}" alt="" loading="lazy">
        <p class="kicker">Màn ${index + 1} · ${record || old ? 'Đã qua' : available ? 'Có thể chơi' : 'Chưa mở'}</p>
        <h2>${level.title}</h2><p>${stages[id].description}</p>
        ${record ? `<p aria-label="${record.stars} sao"> ${'★'.repeat(record.stars)} · Nhanh nhất ${clock(Math.round(record.fastest))}</p>` : ''}
        ${old ? `<details><summary>Kỷ lục cũ</summary><p>${old.stars} sao · ${clock(Math.round(old.fastest))}</p></details>` : ''}
        ${available ? `<button data-stage="${id}" class="primary">${record || old ? 'Chơi lại' : 'Chơi'} ${level.title}</button>`
          : `<p>Hoàn thành ${campaign[levels[index - 1]].level.title} để mở.</p>`}
        ${(record || old) && (id === 'lightning-dome' || id === 'glass-koi') ? `<button class="secondary" data-ending="${id}">Xem kết thúc</button>` : ''}
      </article>`;
    }).join('')}</div>`).join('')}
    <p class="map-note">${storageMessage()}</p></section>`;
  for (const button of app.querySelectorAll<HTMLButtonElement>('[data-stage]')) {
    button.onclick = () => enterStage(button.dataset.stage as LevelId);
  }
  for (const button of app.querySelectorAll<HTMLButtonElement>('[data-ending]')) {
    button.onclick = () => ending(button.dataset.ending === 'glass-koi');
  }
  byId('map-nursery').onclick = () => openNursery(() => closeDialog());
  byId('map-puzzles').onclick = puzzleMap;
  byId('map-guide').onclick = () => showGuide();
  bindAdventureLink('map-exp');
  head();
}

function effectiveCard(id: CardId, rank: Rank = save.rank(id)) {
  const base = nurseryData.plants.find((card) => card.id === id)!;
  return rankedCard(base, rank, nurseryData.nursery);
}

function openNursery(back: () => void, tab: typeof nurseryTab = 'ranks') {
  if (nurseryPending || (garden && !garden.result)) return;
  save.refreshNursery();
  nurseryBack = back;
  nurseryTab = tab;
  renderNursery();
}

function closeNursery() {
  if (nurseryPending || !nurseryBack) return;
  const back = nurseryBack;
  nurseryBack = undefined;
  back();
}

function nurseryTabs() {
  return adventure ? `<nav class="actions nursery-tabs" aria-label="Mục Xưởng Ươm">
    <button id="nursery-ranks" class="secondary" aria-pressed="${nurseryTab === 'ranks'}">Bậc 1–3</button>
    <button id="nursery-seals" class="secondary" aria-pressed="${nurseryTab === 'seals'}">Ấn Tiến Hóa</button></nav>` : '';
}

function bindNurseryTabs() {
  if (!adventure) return;
  for (const tab of ['ranks', 'seals'] as const) byId('nursery-' + tab).onclick = () => {
    if (nurseryPending || tab === nurseryTab) return;
    nurseryTab = tab;
    renderNursery('', '#nursery-' + tab);
  };
}

function renderSeals(focus?: string) {
  if (!adventure) return;
  adventure.refresh();
  const first = adventure.record('exp-courtyard'), second = adventure.record('exp-burrow');
  const before = effectiveCard('fern');
  const loan = effectiveCard('fern', 3);
  openDialog('Xưởng Ươm', `<div class="nursery">${nurseryTabs()}<strong class="balance">${adventure.shards} Mảnh Mầm</strong>
    <div class="adventure-recipes">
      <section class="nursery-detail"><h3>Dương Xỉ Nảy</h3>
        <p>${first ? 'Đã nhận công thức · Mượn Bậc 3 trong Phiêu lưu.' : 'Nhận công thức khi thắng Sân Gạch Nứt.'}</p>
        <p>${cardStats(before)['Sát thương']} → ${cardStats(loan)['Sát thương']} sát thương ở Bậc 3. Khoản mượn chỉ áp dụng trong Phiêu lưu.</p>
        <p>Hai nhánh tiến hóa · 20 Mảnh Mầm · Mở trong chương tiếp theo.</p></section>
      <section class="nursery-detail"><h3>Nụ Gương</h3>
        <p>${second ? 'Đã nhận công thức.' : 'Nhận công thức khi thắng Luống Bị Khoan.'}</p>
        <p>18 Mảnh Mầm · Chế tạo trong chương tiếp theo.</p></section>
    </div>
    <p id="nursery-seals-status" role="status">${adventure.issue}</p>
    <button id="nursery-back" class="secondary">Quay lại</button></div>`, () => {
    bindNurseryTabs();
    byId('nursery-back').onclick = closeNursery;
    if (focus) dialog.querySelector<HTMLElement>(focus)?.focus();
  }, true);
}

function renderNursery(message = '', focus?: string) {
  if (nurseryTab === 'seals' && adventure) { renderSeals(focus); return; }
  const card = effectiveCard(nurseryCard);
  const rank = card.rank ?? 1;
  const next = rank < 3 ? (rank + 1) as 2 | 3 : undefined;
  const unlocked = save.cardUnlocked(card.id);
  const milestone = save.cardMilestone(card.id);
  const cost = next ? nurseryData.nursery.economy.rankPrice[next] : 0;
  const current = cardStats(card);
  const after = next ? cardStats(effectiveCard(card.id, next)) : current;
  const reason = save.ledgerIssue || (!unlocked ? 'Chưa mở cây.' : !next ? 'Đã tối đa.'
    : save.balance < cost ? 'Chưa đủ Hạt Ươm.' : '');
  openDialog('Xưởng Ươm', `<div class="nursery">${nurseryTabs()}<strong class="balance">${save.balance} Hạt Ươm</strong>
    <div class="nursery-layout"><div class="nursery-grid" aria-label="Cây trong xưởng">${nurseryData.plants.map(({ id, label }) =>
      `<button class="seed-option" data-nursery-card="${id}" aria-pressed="${id === card.id}">
        <img src="./art/${nurseryData.portraits[id].asset}" alt="" loading="lazy">
        <strong>${label}</strong><small>${save.cardUnlocked(id) ? 'Bậc ' + save.rank(id) : 'Chưa mở · Bậc 1'}</small></button>`).join('')}</div>
    <section class="nursery-detail"><h3>${card.label} · Bậc ${rank}</h3>
      <p>${milestone ? 'Mở khi qua ' + campaign[milestone].level.title : 'Có từ đầu chiến dịch'}</p>
      <dl class="plant-stats">${Object.entries(current).map(([label, value]) => `<dt>${label}</dt>
        <dd>${format.format(value)}${after[label] !== value ? ' → ' + format.format(after[label]) : ''}</dd>`).join('')}</dl>
      ${next ? `<button id="buy-rank" class="primary" aria-disabled="${Boolean(reason || nurseryPending)}" aria-describedby="nursery-status">Nâng lên Bậc ${next} · ${cost} Hạt Ươm</button>` : '<strong>Đã tối đa</strong>'}
      <p id="nursery-status" role="status" class="${message.startsWith('Đã nâng') ? 'rank-success' : ''}">${message || reason || storageMessage()}</p>
    </section></div><button id="nursery-back" class="secondary">Quay lại</button></div>`, () => {
    byId('nursery-back').onclick = closeNursery;
    bindNurseryTabs();
    for (const button of dialog.querySelectorAll<HTMLButtonElement>('[data-nursery-card]')) {
      button.onclick = () => {
        nurseryCard = button.dataset.nurseryCard as CardId;
        renderNursery('', `[data-nursery-card="${nurseryCard}"]`);
      };
    }
    if (next) byId<HTMLButtonElement>('buy-rank').onclick = async (event) => {
      if (nurseryPending || event.detail > 1 || (event.detail && event.timeStamp - lastNurseryPointer < 400)) return;
      if (event.detail) lastNurseryPointer = event.timeStamp;
      if (reason) { renderText(byId('nursery-status'), reason); return; }
      nurseryPending = true;
      const button = byId<HTMLButtonElement>('buy-rank');
      button.setAttribute('aria-disabled', 'true');
      const error = await save.buy(card.id, rank);
      nurseryPending = false;
      if (!nurseryBack) return;
      if (!error) void sound.cue('unlock');
      renderNursery(error || `Đã nâng ${card.label} lên Bậc ${next}.`, save.rank(card.id) === 3 ? `[data-nursery-card="${card.id}"]` : '#buy-rank');
    };
    if (next) byId('buy-rank').onkeydown = (event) => {
      if (event.repeat && (event.key === 'Enter' || event.key === ' ')) event.preventDefault();
    };
    if (focus) dialog.querySelector<HTMLElement>(focus)?.focus();
  }, true);
}

function puzzleMap() {
  leaveBoard();
  view = 'puzzles';
  if (save.puzzlesUnlocked) graphProgress.refresh();
  app.innerHTML = `<section class="map"><header class="map-header"><div><h1 tabindex="-1">Giải Đố</h1>
    <button id="puzzle-back" class="secondary">Bản đồ</button></div></header>
    ${save.puzzlesUnlocked ? '' : '<p>Hoàn thành Sân Mưa để mở Giải Đố.</p>'}
    ${graphCards(save.puzzlesUnlocked, graphProgress, graphGroup)}
    <h2 class="chapter">Thử thách trồng cây</h2>
    <p class="puzzle-intro">Bộ thẻ cố định ở Bậc 1. Hoàn thành mục tiêu trong số lượt trồng cho phép.</p>
    <div class="stage-list">${puzzles.map((id) => {
      const { level, arena } = campaign[id];
      return `<article class="stage"><img src="./art/${arena.cardAsset}" alt="" loading="lazy">
        <h2>${level.title}</h2><p>${level.puzzle!.objective}</p><p>Tối đa ${level.puzzle!.maxPlacements} lượt trồng.</p>
        ${save.puzzlesUnlocked ? `<button data-puzzle="${id}" class="primary">${save.puzzleCleared(id) ? 'Chơi lại' : 'Chơi'}</button>` : ''}
      </article>`;
    }).join('')}</div></section>`;
  byId('puzzle-back').onclick = map;
  for (const button of app.querySelectorAll<HTMLButtonElement>('[data-graph]')) {
    button.onclick = () => startGraph(button.dataset.graph as GraphId);
  }
  for (const button of app.querySelectorAll<HTMLButtonElement>('[data-puzzle]')) {
    button.onclick = () => {
      if (!save.puzzlesUnlocked || busy) return;
      content = campaign[button.dataset.puzzle as PuzzleId];
      void start();
    };
  }
  head();
}

function startGraph(id: GraphId) {
  if (!save.puzzlesUnlocked || busy) return;
  leaveBoard();
  view = 'graph';
  graphGroup = graphTrials.find((trial) => trial.id === id)!.group;
  window.scrollTo(0, 0);
  graphView = new GraphView(app, id, {
    sound, reduced: () => save.settings.reduced, exit: puzzleMap, next: startGraph, progress: graphProgress,
  });
  sound.setZone('canal');
  sound.setScene('watch');
  byId('fullscreen').onclick = () => { void toggleFullscreen(); };
  syncFullscreen();
}

function enterStage(id: LevelId) {
  if (busy || !save.unlocked(id)) return;
  closeDialog();
  if (campaign[id].level.zone) {
    prepId = id;
    chosenDeck = savedDecks.get(id) ?? [...campaign[id].level.suggestedDeck!];
    prep();
  } else {
    content = campaign[id];
    void start();
  }
}

function prep() {
  leaveBoard();
  view = 'prep';
  const expedition = isAdventure(prepId) ? adventure!.rooms[prepId] : undefined;
  const stage = expedition ?? campaign[prepId as LevelId];
  const { level, arena, cards, hostiles } = stage;
  const available = cards.filter(({ id }) => save.cardUnlocked(id) || id === level.loanCardId
    || (expedition && originalCards.some((card) => card === id)));
  const tip = expedition ? adventureTips[prepId as AdventureId] : stages[prepId as LevelId].tip;
  const threats = hostiles.filter(({ id }) => level.waves.some(({ groups }) => groups.some((group) => group.enemy === id)));
  app.innerHTML = `<section class="map prep"><header class="map-header"><div><h1 tabindex="-1">${level.title}</h1>
    <div class="actions"><button id="prep-back" class="secondary">${expedition ? 'Phiêu lưu' : 'Bản đồ'}</button><button id="prep-nursery" class="secondary">Xưởng Ươm</button></div></div></header>
    <img class="prep-board" src="./art/${arena.cardAsset ?? arena.boardAsset}" alt="">
    <p>${tip}</p>
    ${expedition ? `<p>Giữ ít nhất một Hạt Tim và dọn hết quân địch qua ${level.waves.length} đợt.</p>
      <label class="keeper-select">Người Gác <select id="exp-keeper"><option value="sprout">Gác Mầm</option></select></label>
      <p>Nhịp Ươm giảm 3 giây cho các thẻ đang hồi. Hồi kỹ năng 42 giây.</p>
      ${level.id === 'exp-burrow' ? '<p>Thử thách · Thắng với 3 Hạt Tim để nhận thêm 4 Mảnh Mầm.</p>' : ''}` : `<p>★ Thắng · ★ Còn hai Hạt Tim · ★ ${level.zone === 'grove' ? 'Dùng Đèn để hỗ trợ hạ địch trong sương' : 'Bảo vệ một cây khi ngập 6 giây hoặc nối sét qua luống'}</p>`}
    <details><summary>Địch sắp gặp</summary><ul>${threats.map((enemy) => `<li>${enemy.label} · ${enemy.hp} HP${enemy.armor ? ' + ' + enemy.armor + ' giáp' : ''}${expedition ? ' · ' + level.waves.flatMap((wave) => wave.groups).filter((group) => group.enemy === enemy.id).reduce((count, group) => count + group.count, 0) + ' con' : ''} · ${enemy.biteDamage} sát thương</li>`).join('')}</ul></details>
    <h2>Bộ thẻ <span id="deck-count"></span></h2>
    <div class="nursery-grid">${available.map(({ id }) => {
      const loan = !save.cardUnlocked(id);
      const recipeLoan = Boolean(expedition && id === 'fern' && adventure?.record('exp-courtyard') && save.rank(id) < 3);
      const card = effectiveCard(id, recipeLoan ? 3 : loan ? 1 : save.rank(id));
      return `<button class="seed-option" data-prep-card="${id}" aria-pressed="false" title="${cardDescription(card, stage)}">
        <img src="./art/${nurseryData.portraits[id].asset}" alt="" loading="lazy">
        <strong>${card.label}</strong><small>${loan || recipeLoan ? 'Mượn · ' : ''}Bậc ${card.rank} · ${card.cost} Ánh Hạt</small>
        <small>${Object.entries(cardStats(card)).map(([label, n]) => label + ' ' + format.format(n)).join(' · ')}</small></button>`;
    }).join('')}</div>
    <p id="deck-status" role="status"></p>
    <div class="actions"><button id="start-deck" class="primary">Bắt đầu ca trực</button>
      <button id="suggested-deck" class="secondary">Dùng bộ thẻ gợi ý</button></div></section>`;
  const buttons = [...app.querySelectorAll<HTMLButtonElement>('[data-prep-card]')];
  const sync = () => {
    savedDecks.set(prepId, chosenDeck);
    byId('deck-count').textContent = `${chosenDeck.length}/6`;
    byId<HTMLButtonElement>('start-deck').disabled = chosenDeck.length !== 6;
    for (const button of buttons) button.setAttribute('aria-pressed', String(chosenDeck.includes(button.dataset.prepCard as CardId)));
  };
  byId('prep-back').onclick = expedition ? adventureMap : map;
  byId('prep-nursery').onclick = () => openNursery(() => { closeDialog(); prep(); byId('prep-nursery').focus(); }, expedition ? 'seals' : 'ranks');
  byId('suggested-deck').onclick = () => { chosenDeck = [...level.suggestedDeck!]; sync(); };
  byId('start-deck').onclick = () => {
    if (chosenDeck.length !== 6) return;
    content = { ...stage, cards: chosenDeck.map((id) => cards.find((card) => card.id === id)!) };
    if (expedition) {
      const keeper = byId<HTMLSelectElement>('exp-keeper').value;
      if (keeper !== 'sprout') return;
      content = { ...content, adventure: { ...expedition.adventure!, keeper } };
    }
    void start();
  };
  for (const button of buttons) button.onclick = () => {
    const id = button.dataset.prepCard as CardId;
    if (chosenDeck.includes(id)) chosenDeck = chosenDeck.filter((key) => key !== id);
    else if (chosenDeck.length < 6) chosenDeck = [...chosenDeck, id];
    else { byId('deck-status').textContent = 'Bỏ một cây trước khi thêm cây khác.'; return; }
    byId('deck-status').textContent = '';
    sync();
  };
  sync();
  head();
}

function getArena(stage: Content): ReturnType<typeof loadArena> {
  const id = stage.level.id + stage.cards.map((card) => card.id).sort().join();
  const cached = arenaPromises.get(id);
  if (cached) return cached.then((media) => {
    if (!media.hasMissingMotion()) return media;
    arenaPromises.delete(id);
    return getArena(stage);
  });
  const promise = loadArena(stage).catch((error: unknown) => {
    arenaPromises.delete(id);
    throw error;
  });
  arenaPromises.set(id, promise);
  return promise;
}

function openDialog(title: string, body: string, bind: () => void, lock = false) {
  if (!dialog.open) previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  if (garden && !garden.result) pause();
  graphView?.suspend(true);
  dialog.innerHTML = `<h2 id="dialog-title" tabindex="-1">${title}</h2>${body}`;
  if (!dialog.open) dialog.showModal();
  dialog.dataset.lock = String(lock);
  byId('dialog-title').focus();
  bind();
}

function closeDialog() {
  if (!dialog.open) return;
  dialog.close();
  graphView?.suspend(false);
  previous?.focus();
  previous = null;
}

function pause() {
  paused = true;
  sound.setPaused(true);
  if (view === 'play') byId('pause').textContent = 'Tiếp tục';
}

function resume() {
  closeDialog();
  paused = false;
  lastFrame = 0;
  accumulated = 0;
  if (view === 'play') byId('pause').textContent = 'Tạm dừng';
  if (!graphView) sound.setPaused(false);
}

function pauseMenu() {
  if (!garden || garden.result || dialog.open) return;
  openDialog('Ca trực tạm dừng', `<div class="actions">
    <button id="resume" class="primary">Tiếp tục</button><button id="pause-guide" class="secondary">Sổ tay</button><button id="return-map" class="secondary">Về bản đồ</button>
  </div>`, () => {
    byId('resume').onclick = resume;
    byId('pause-guide').onclick = () => showGuide();
    byId('return-map').onclick = confirmExit;
  });
}

function confirmExit() {
  if (!garden || garden.result) { closeDialog(); battleMap(); return; }
  openDialog('Rời ca trực?', '<p>Lần chơi hiện tại sẽ kết thúc.</p><div class="actions"><button id="stay" class="primary">Tiếp tục ca trực</button><button id="leave" class="secondary">Về bản đồ</button></div>', () => {
    byId('stay').onclick = resume;
    byId('leave').onclick = () => { closeDialog(); battleMap(); };
  });
}

function settings() {
  if (dialog.open) return;
  openDialog('Cài đặt', `<div class="mixer">
    ${([['master', 'Âm lượng'], ['music', 'Nhạc và mưa'], ['sfx', 'Hiệu ứng']] as const).map(([key, label]) =>
      `<label class="slider">${label}<input id="mix-${key}" type="range" min="0" max="100" value="${Math.round(save.settings[key] * 100)}"></label>`).join('')}
    <label class="toggle"><input id="mix-mute" type="checkbox" ${save.settings.mute ? 'checked' : ''}>Tắt tiếng</label>
    <label class="toggle"><input id="mix-reduced" type="checkbox" ${save.settings.reduced ? 'checked' : ''}>Giảm chuyển động</label>
    <p>Giảm chuyển động trang trí, vẫn giữ bước chân và các nhịp ra đòn.</p>
    <p id="save-status">${storageMessage()}</p>
    <div class="actions"><button id="settings-done" class="primary">Xong</button></div></div>`, () => {
    const changed = () => {
      save.storeSettings();
      renderText(byId('save-status'), storageMessage());
      sound.sync();
    };
    for (const key of ['master', 'music', 'sfx'] as const) {
      const input = byId<HTMLInputElement>('mix-' + key);
      input.oninput = () => { save.settings[key] = input.valueAsNumber / 100; changed(); };
    }
    for (const key of ['mute', 'reduced'] as const) {
      const input = byId<HTMLInputElement>('mix-' + key);
      input.onchange = () => { save.settings[key] = input.checked; changed(); };
    }
    byId('settings-done').onclick = () => { if (guide) closeDialog(); else resume(); };
  });
}

function boardMarkup() {
  const arena = content.arena;
  const percent = (value: number) => (value * 100).toFixed(5) + '%';
  return `<div class="board-layer"><canvas aria-hidden="true"></canvas>
    ${Array.from({ length: LANES }, (_, lane) => {
      const top = arena.visualRowEdges[lane];
      const bottom = arena.visualRowEdges[lane + 1];
      return `${content.level.waterEnabled ? `<button class="valve" aria-pressed="false" style="top:${percent((top + bottom) / 2)};left:${percent(arena.valveX)}">${icon('valve')}${lane + 1}<span>◇</span></button>` : ''}
        <div class="tiles" role="group" aria-label="Luống ${lane + 1}"
          style="top:${percent(top)};height:${percent(bottom - top)};left:${percent(arena.xPlantSpan[0])};width:${percent(arena.xPlantSpan[1] - arena.xPlantSpan[0])}">
          ${Array.from({ length: COLUMNS }, (_, col) => `<button class="tile" tabindex="${lane === 0 && col === 0 ? 0 : -1}" aria-label="Luống ${lane + 1}, ô ${col + 1}"></button>`).join('')}
        </div>`;
    }).join('')}<div id="tokens" class="tokens"></div></div>`;
}

function select(value: typeof selection) {
  if (paused || !garden || garden.result) return;
  if (value && value !== 'remove' && garden.cardStatus(value)) {
    renderText(byId('readout'), garden.cardStatus(value));
  }
  selection = selection === value ? null : value;
  lastFeedback = '';
  updateSelection();
}

function updateSelection() {
  for (const button of cardNodes) button.setAttribute('aria-pressed', String(button.dataset.card === selection));
  byId('remove').setAttribute('aria-pressed', String(selection === 'remove'));
  const message = selection === 'remove' ? 'Chọn cây để tháo và lấy lại 25% giá.'
    : selection ? cardDescription(garden!.cards.get(selection)!, content) : 'Chọn cây rồi chọn một ô trống.';
  renderText(byId('card-help'), message);
  paintPreview();
}

function tileCommand(index: number): Command | undefined {
  if (!selection) return;
  const lane = Math.floor(index / COLUMNS), col = index % COLUMNS;
  if (selection === 'remove') return { kind: 'remove', lane, col };
  return { kind: 'plant', card: selection, lane, col };
}

function paintPreview() {
  for (const node of tileNodes) delete node.dataset.preview;
  if (selectedTile === null || !garden) return;
  const node = tileNodes[selectedTile];
  const command = tileCommand(selectedTile);
  node.dataset.invalid = String(command ? Boolean(garden.check(command)) : false);
  if (command?.kind !== 'plant' || node.dataset.invalid === 'true') return;
  const card = garden.cards.get(command.card);
  if (!card) return;
  if (card.id === 'pod') {
    for (const offset of [-1, 1]) {
      if (command.col + offset >= 0 && command.col + offset < COLUMNS) tileNodes[selectedTile + offset].dataset.preview = 'true';
    }
    return;
  }
  if (card.id === 'lamp' || card.id === 'anchor') {
    const radius = card.id === 'lamp' ? card.revealTiles : card.protectTiles;
    for (let col = 0; col < COLUMNS; col++) {
      if (Math.abs(col - command.col) <= radius) tileNodes[command.lane * COLUMNS + col].dataset.preview = 'true';
    }
    return;
  }
  if (!('rangeTiles' in card)) return;
  for (let i = 1; i <= Math.min(Math.floor(card.rangeTiles), COLUMNS - 1 - command.col); i++) {
    tileNodes[selectedTile + i].dataset.preview = 'true';
  }
}

async function start() {
  if (busy) return;
  busy = true;
  const source = view;
  const chosen = content;
  try {
    const media = await getArena(chosen);
    if (view !== source || content !== chosen || guide) return;
    closeDialog();
    leaveBoard();
    view = 'play';
    window.scrollTo(0, 0);
    selection = null;
    focusTile = 0;
    selectedTile = null;
    lastFeedback = '';
    save.refreshNursery();
    adventure?.refresh();
    garden = new Garden({ ...content, cards: content.cards.map((card) => rankedCard(card,
      content.adventure && card.id === 'fern' && adventure?.record('exp-courtyard') ? 3
        : content.level.puzzle || !save.cardUnlocked(card.id) ? 1 : save.rank(card.id), nurseryData.nursery)) });
    const { id, title, puzzle } = content.level;
    activeTip = isAdventure(id) && !introduced.has(id) ? adventureTips[id] : isCampaign(id) && !save.record(id) && !introduced.has(id) ? stages[id].tip : '';
    tutorialStep = id === 'raincourt' && activeTip ? 'plant' : 'done';
    introduced.add(id);
    collectedAt = -Infinity;
    lastCreditAnnouncement = -Infinity;
    resultMotion = 0;
    lastResultFrame = 0;
    app.innerHTML = `<section class="game" data-arena="${id}" aria-label="${title}">
      <header class="game-header"><h1 tabindex="-1">${title}</h1>
      <div class="badges">${content.adventure ? '<button id="keeper-skill" class="secondary" aria-keyshortcuts="K" aria-describedby="keeper-skill-state">Nhịp Ươm <small id="keeper-skill-state"></small></button>' : ''}<button id="compact-help" class="plain">Sổ tay</button><div id="core" class="badge">${icon('heart')} Hạt Tim <strong></strong></div>
      <div id="time" class="badge"></div>
      <button id="fullscreen" class="secondary" type="button" aria-pressed="false">Toàn màn hình</button></div>
      <p id="fullscreen-status" role="status"></p></header>
      <p class="rotate">Xoay ngang màn hình để dễ chạm các ô trồng.</p>
      <div class="playfield"><aside class="deck" aria-label="Hạt giống và công cụ">
        <div class="notebook-head"><div id="stock" class="badge">${icon('seed')} <span>Ánh Hạt</span> <strong></strong><small id="stock-credit"></small></div>
        <div id="bell-state" class="badge">${icon('bell')} <span>Chuông</span> <strong></strong></div></div>
        <button id="collect" class="secondary" aria-keyshortcuts="S">Thu Ánh Hạt <kbd>S</kbd></button>
        <div class="seed-grid">${deckOrder().map((id, index) => {
          const card = garden!.cards.get(id);
          return card ? `<button class="seed-card" data-card="${id}" aria-pressed="false" aria-describedby="card-help" aria-keyshortcuts="${index + 1}">
            <img src="./art/${content.sprites[id].asset}" alt=""><strong>${card.label}</strong>
            <span class="cost">${card.cost}</span><small class="card-role">${roles[id]}${card.rank && card.rank > 1 ? ` · Bậc ${card.rank}` : ''}</small>
            <small class="card-state"></small><span class="cooldown" aria-hidden="true"></span></button>`
            : `<div class="seed-empty" aria-hidden="true">${icon('seed')}</div>`;
        }).join('')}</div>
        <div class="toolbelt"><button id="remove" class="secondary" aria-pressed="false">${icon('hoe')} Tháo cây</button>
          <button id="pause" class="secondary">Tạm dừng</button></div>
        <p id="card-help" class="help"></p>
        <button id="help" class="plain">Xem trong Sổ tay</button>
      </aside><div class="board-column">
        <div id="board" class="board">${boardMarkup()}</div>
        <div id="threat" class="threat">${icon('flag')}
          <div><strong id="wave"></strong><span id="next-threat"></span>${content.adventure ? '<span id="exp-remaining"></span>' : ''}</div><progress id="wave-progress" aria-label="Tiến độ đợt"></progress>
        </div>
        ${puzzle ? '<p id="puzzle-rule" class="terrain-status"></p>' : ''}
        ${content.level.zone ? '<p id="terrain-status" class="terrain-status"></p>' : ''}
        <div id="keeper-hud" class="keeper-hud" hidden>
          <span id="keeper-status"></span><span class="boss-health-track"><meter id="keeper-health" min="0" aria-label="Sức bền boss"></meter></span>
        </div>
        <p id="readout" class="readout" role="status"></p>
      </div></div>
    </section>`;
    painter = new Painter(app.querySelector('canvas')!, content, media);
    byId('fullscreen').onclick = () => { void toggleFullscreen(); };
    syncFullscreen();
    cardNodes = [...app.querySelectorAll<HTMLButtonElement>('.seed-card')];
    valveNodes = [...app.querySelectorAll<HTMLButtonElement>('.valve')];
    tileNodes = [...app.querySelectorAll<HTMLButtonElement>('.tile')];
    for (const button of cardNodes) {
      button.onclick = () => select(button.dataset.card as CardId);
      button.title = cardDescription(garden.cards.get(button.dataset.card as CardId)!, content);
    }
    valveNodes.forEach((button, lane) => { button.onclick = () => garden?.queue({ kind: 'water', lane }); });
    tileNodes.forEach((button, index) => {
      button.onclick = () => {
        const command = tileCommand(index);
        if (command) garden?.queue(command);
        else renderText(byId('readout'), 'Chọn hạt giống trước khi trồng.');
      };
      button.onpointerenter = () => { selectedTile = index; paintPreview(); };
      button.onpointerleave = () => { if (document.activeElement !== button) { selectedTile = null; paintPreview(); } };
      button.onfocus = () => {
        tileNodes[focusTile].tabIndex = -1;
        focusTile = index;
        button.tabIndex = 0;
        selectedTile = index;
        paintPreview();
      };
      button.onblur = () => { selectedTile = null; paintPreview(); };
      button.onkeydown = (event) => {
        const move = ({ ArrowLeft: -1, ArrowRight: 1, ArrowUp: -COLUMNS, ArrowDown: COLUMNS })[event.key];
        if (move === undefined) return;
        event.preventDefault();
        const next = focusTile + move;
        if (next < 0 || next >= tileNodes.length || (Math.abs(move) === 1 && Math.floor(next / COLUMNS) !== Math.floor(focusTile / COLUMNS))) return;
        tileNodes[next].focus();
      };
    });
    byId('board').oncontextmenu = (event) => { event.preventDefault(); selection = null; updateSelection(); };
    byId('remove').onclick = () => select('remove');
    byId('pause').onclick = pauseMenu;
    byId('collect').onclick = () => garden?.queue({ kind: 'collect' });
    if (content.adventure) byId('keeper-skill').onclick = () => garden?.queue({ kind: 'keeper-skill' });
    const cardGuide = () => showGuide(selection && selection !== 'remove' ? selection : undefined);
    byId('help').onclick = cardGuide;
    byId('compact-help').onclick = cardGuide;
    updateSelection();
    updateHud(garden);
    painter.draw(garden, save.settings.reduced);
    head();
    lastHudTick = -1;
    lastFrame = 0;
    accumulated = 0;
    sound.setZone(content.level.zone);
    sound.setScene('watch');
    animation = requestAnimationFrame(frame);
  } catch (error) {
    if (content !== chosen || (view !== source && view !== 'play')) return;
    console.error('Greenhouse arena failed to load', error);
    openDialog('Không tải được nhà kính', '<p>Hãy thử tải lại hình ảnh và vào ca trực.</p><button id="retry-assets" class="primary">Thử lại</button>', () => {
      byId('retry-assets').onclick = () => { void start(); };
    });
  } finally { busy = false; }
}

function updateTokens(game: Garden) {
  for (const [id, node] of tokenNodes) if (!game.drops.some((drop) => drop.id === id)) {
    node.remove();
    tokenNodes.delete(id);
  }
  const layer = byId('tokens');
  const { xPlantSpan, feetY, visualRowEdges } = content.arena;
  for (const drop of game.drops) {
    let node = tokenNodes.get(drop.id);
    if (!node) {
      node = document.createElement('button');
      node.className = 'token';
      node.tabIndex = -1; // The persistent S button collects the same drops from the keyboard.
      node.setAttribute('aria-label', `Thu ${drop.value} Ánh Hạt`);
      node.innerHTML = `${icon('seed')}<b>${drop.value}</b>`;
      node.style.left = (xPlantSpan[0] + drop.x / COLUMNS * (xPlantSpan[1] - xPlantSpan[0])) * 100 + '%';
      node.style.top = (feetY[drop.lane] * 0.55 + visualRowEdges[drop.lane] * 0.45) * 100 + '%';
      node.onclick = () => game.queue({ kind: 'collect', id: drop.id });
      tokenNodes.set(drop.id, node);
      layer.append(node);
    }
    node.style.setProperty('--life', String((drop.expires - game.now) / (drop.expires - drop.created)));
  }
}

function ghost(game: Garden) {
  if (selectedTile !== null) {
    const command = tileCommand(selectedTile);
    if (command?.kind === 'plant' && !game.check(command)) return { id: command.card, lane: command.lane, col: command.col };
  }
  if (tutorialStep === 'plant' && !selection && !save.settings.reduced) return { id: 'fern' as const, lane: game.threats[0].lane, col: 3 };
}

let lastHudTick = -1;
function updateHud(game: Garden) {
  const preparing = game.now < game.prep;
  renderText(byId('stock').querySelector('strong')!, String(game.stock));
  renderText(byId('bell-state').querySelector('strong')!, game.bell ? 'Sẵn' : 'Đã dùng');
  renderText(byId('stock-credit'), game.now - collectedAt <= HZ ? '+' + collectedAmount : '');
  byId('bell-state').dataset.spent = String(!game.bell);
  updateTokens(game);
  renderText(byId('core').querySelector('strong')!, game.core + '/' + content.level.coreHealth);
  renderText(byId('time'), preparing ? 'Chuẩn bị · ' + seconds(game.prep - game.now) + ' giây'
    : 'Ca trực · ' + clock(Math.floor((game.now - game.prep) / HZ)));
  renderText(byId('wave'), game.wave === 0 ? 'Đợt đầu' : 'Đợt ' + game.wave + '/' + content.level.waves.length);
  const next = game.nextThreat;
  const valves = valveNodes.map((_, lane) => game.valveState(lane));
  const hazardLane = valves.findIndex((valve) => Number.isFinite(valve.closesAt));
  const hazard = valves[hazardLane];
  const warning = Boolean(hazard || (next && next.at - game.now <= 6 * HZ));
  byId('threat').dataset.warning = String(warning);
  const forecast = hazard ? `Luống ${hazardLane + 1} sắp đóng · ${seconds(hazard.closesAt - game.now)} giây`
    : next ? `Luống ${next.lane + 1} · ${next.count} ${next.spec.label} sau ${seconds(next.at - game.now)} giây` : 'Dọn địch còn lại';
  renderText(byId('next-threat'), ' · ' + forecast);
  const puzzle = content.level.puzzle;
  if (game.content.adventure) {
    const skill = byId('keeper-skill');
    const status = game.skillStatus();
    const ready = seconds(game.skillReady - game.now);
    skill.setAttribute('aria-disabled', String(Boolean(status)));
    skill.title = status || 'Giảm 3 giây hồi thẻ';
    renderText(byId('keeper-skill-state'), preparing ? '· Chờ' : ready ? `· ${ready}s` : status ? '· Chờ thẻ' : '· Sẵn');
    renderText(byId('exp-remaining'), ` · Còn ${game.remainingEnemies}`);
  }
  if (puzzle) renderText(byId('puzzle-rule'), `${game.placements}/${puzzle.maxPlacements} lượt trồng · ${puzzle.objective}`);
  if (content.level.zone) renderText(byId('terrain-status'), Array.from({ length: LANES }, (_, lane) => {
    const { fog, tide, warning } = game.terrain(lane);
    return fog ? `◌ Sương · luống ${lane + 1}` : tide ? `≈ Ngập · luống ${lane + 1}`
      : warning ? `Luống ${lane + 1} ngập sau ${seconds(warning - game.now)} giây` : '';
  }).filter(Boolean).join(' · '));
  const keeper = game.keeper ?? game.koi;
  byId('keeper-hud').hidden = !keeper;
  if (keeper) {
    const phase = keeper.spec.id === 'keeper' ? game.keeperPhase : keeper.phaseAt === undefined ? 1 : 2;
    const dive = keeper.special?.kind === 'dive' ? ` · Sắp trồi ở luống ${keeper.special.toLane! + 1}` : '';
    renderText(byId('keeper-status'), `${keeper.spec.label} · Pha ${phase} · ${Math.ceil(keeper.hp)} HP${dive}`);
    const health = byId<HTMLMeterElement>('keeper-health');
    health.max = keeper.spec.hp;
    health.low = keeper.spec.hp * .55;
    health.setAttribute('aria-label', 'Sức bền ' + keeper.spec.label);
    health.value = keeper.hp;
  }
  const progress = byId<HTMLProgressElement>('wave-progress');
  const from = content.level.waves[game.wave - 1]?.atSeconds ?? 0;
  const to = content.level.waves[game.wave]?.atSeconds ?? content.level.waves.at(-1)!.atSeconds + 72;
  progress.max = preparing ? game.prep : Math.max(1, (to - from) * HZ);
  progress.value = preparing ? game.now : game.now - game.prep - from * HZ;

  const lock = seconds(game.waterReady - game.now);
  valveNodes.forEach((button, lane) => {
    const wet = lane === game.wet;
    const state = valves[lane];
    const closed = seconds(state.opensAt - game.now);
    const warning = Number.isFinite(state.closesAt) ? seconds(state.closesAt - game.now) : 0;
    const cause = state.sources.includes('keeper') && state.sources.includes('pump') ? 'Bơm và Thợ Vườn Gốm'
      : state.sources.includes('keeper') ? 'Thợ Vườn Gốm' : 'Sự cố bơm';
    const status = closed ? `${cause} · Van đóng ${closed} giây`
      : warning ? `${cause} · Sắp đóng van sau ${warning} giây`
      : wet ? 'Đang có nước' : lock ? 'Van hồi sau ' + lock + ' giây' : 'Luống khô';
    const label = `Tưới luống ${lane + 1}. ${status}.`;
    if (button.getAttribute('aria-label') !== label) {
      button.dataset.valve = closed ? 'closed' : warning ? 'warning' : 'open';
      button.setAttribute('aria-label', label);
      button.setAttribute('aria-pressed', String(wet));
      button.title = label;
      renderText(button.querySelector('span')!, closed ? '×' + closed : warning ? '!' + warning : wet ? '≈' : lock ? String(lock) + 's' : '◇');
    }
  });
  cardNodes.forEach((button) => {
    const id = button.dataset.card as CardId;
    const status = game.cardStatus(id);
    const card = game.cards.get(id)!;
    const remaining = Math.max(0, (game.placementReady.get(id) ?? 0) - game.now);
    button.dataset.available = String(!status);
    button.dataset.locked = String(status.startsWith('Mở'));
    button.setAttribute('aria-disabled', String(Boolean(status)));
    const rank = card.rank && card.rank > 1 ? `Bậc ${card.rank}. ` : '';
    button.setAttribute('aria-label', `${card.label}, ${card.cost} Ánh Hạt. ${rank}${roles[id]}. ${status || 'Sẵn sàng.'}`);
    button.style.setProperty('--cooldown', String(remaining / (card.placementCooldownSeconds * HZ)));
    renderText(button.querySelector('.card-state')!, remaining ? `${seconds(remaining)}s` : status.replaceAll('.', ''));
  });
  if (selection === 'conductor') {
    const card = game.cards.get(selection);
    if (card) {
      const recharge = game.plants.find((plant) => plant.card.id === selection && plant.ready > game.now);
      renderText(byId('card-help'), cardDescription(card, content)
        + (recharge ? ` Tia hồi sau ${seconds(recharge.ready - game.now)} giây.` : ''));
    }
  }
  tileNodes.forEach((button, index) => {
    const lane = Math.floor(index / COLUMNS), col = index % COLUMNS;
    const plant = game.plants.find((unit) => unit.lane === lane && unit.col === col);
    const enemy = game.enemies.find((unit) => game.visible(unit) && game.targetable(unit) && unit.lane === lane && Math.abs(unit.x - col - 0.5) <= 0.5);
    const column = game.columnAt(lane, col);
    const label = `Luống ${lane + 1}, ô ${col + 1}` + (plant ? ', ' + plant.card.label : enemy ? ', ' + enemy.spec.label : column ? `, Cột Gốm, còn ${column.hp} lần chịu đạn` : ', trống');
    if (button.getAttribute('aria-label') !== label) button.setAttribute('aria-label', label);
  });
  if (selectedTile !== null) paintPreview();
  if (game.feedback && game.feedback !== lastFeedback) {
    lastFeedback = game.feedback;
    renderText(byId('readout'), game.feedback);
  } else if (!game.feedback) {
    lastFeedback = '';
    const water = game.wet === null ? 'Các luống đang khô.' : `Đang tưới luống ${game.wet + 1}.`;
    const status = tutorialStep === 'plant' ? stages.raincourt.tip
      : tutorialStep === 'drop' && game.drops.length ? 'Chạm hạt hoặc nhấn S để thu Ánh Hạt.'
      : game.now < game.prep && activeTip && content.level.waterEnabled ? activeTip
      : content.level.waterEnabled ? water : '';
    renderText(byId('readout'), status);
  }
}

function results(game: Garden) {
  sound.setScene('off');
  const win = game.result === 'victory';
  if (adventure && isAdventure(game.content.level.id)) { void adventureResults(game, game.content.level.id); return; }
  const duration = (game.now - game.prep) / HZ;
  const { id, title, coreHealth, puzzle, zone } = content.level;
  const stars = 1 + Number(game.core >= 2) + Number(zone ? game.zoneAction : game.bestChain >= (content.level.waterEnabled ? 3 : 2));
  const campaignId = isCampaign(id) ? id : undefined;
  const next = campaignId ? levels[levels.indexOf(campaignId) + 1] : undefined;
  const endingAvailable = id === 'lightning-dome' || id === 'glass-koi';
  const earned = win && campaignId ? save.win(campaignId, stars, duration) : 0;
  if (win && puzzle) save.clearPuzzle(id as PuzzleId);
  const summary = puzzle ? `<p>${win ? 'Đã hoàn thành mục tiêu.' : game.puzzleFailure ? 'Chưa đạt mục tiêu. ' + game.puzzleFailure : 'Hạt Tim đã tắt.'}</p>
      <p>${win ? '' : puzzle.hint}</p>`
    : win ? `<p>${'★'.repeat(stars)}${'☆'.repeat(3 - stars)} · ${clock(Math.round(duration))} · Hạt Tim ${game.core}/${coreHealth}</p>
      <p>Tia Lan Sét nối nhiều nhất ${game.bestChain} mục tiêu. ${title} an toàn qua đêm.</p>${earned ? `<p>+ ${earned} Hạt Ươm</p>` : ''}`
      : `<p>Địch vượt qua luống ${(game.firstBreach ?? 0) + 1} đầu tiên. Hạt Tim tắt khi địch tràn qua luống ${(game.lastBreach ?? 0) + 1}.</p>`;
  const show = () => openDialog(win ? (campaignId ? stages[campaignId].beat + '!' : 'Đã giải đố!')
    : game.puzzleFailure ? 'Chưa hoàn thành' : 'Hạt Tim đã tắt', `${summary}<p>${storageMessage()}</p>
    <div class="actions">${win && campaignId ? `<button id="advance" class="primary">${next ? 'Tiếp tục · ' + campaign[next].level.title : 'Xem kết thúc'}</button>` : ''}
    ${win && id === 'raincourt' ? adventureLink('result-exp') : ''}
    ${win && endingAvailable && next ? '<button id="original-ending" class="secondary">Xem kết thúc chương</button>' : ''}
    <button id="retry" class="${win ? 'secondary' : 'primary'}">${win ? 'Chơi lại' : 'Thử lại'}</button>
    <button id="result-nursery" class="secondary">Xưởng Ươm</button>
    <button id="result-map" class="secondary">${puzzle ? 'Giải Đố' : 'Bản đồ'}</button></div>`, () => {
    if (win && campaignId) byId('advance').onclick = () => { if (next) enterStage(next); else ending(true); };
    if (win && endingAvailable && next) byId('original-ending').onclick = () => ending(false);
    bindAdventureLink('result-exp');
    byId('retry').onclick = () => { void start(); };
    byId('result-nursery').onclick = () => openNursery(() => { show(); byId('result-nursery').focus(); });
    byId('result-map').onclick = () => { closeDialog(); if (puzzle) puzzleMap(); else map(); };
  }, true);
  show();
}

async function adventureResults(game: Garden, id: AdventureId) {
  const store = adventure!;
  const win = game.result === 'victory';
  const ticks = game.now - game.prep;
  const { reward } = store.rooms[id];
  const next = adventureIds[adventureIds.indexOf(id) + 1];
  const show = (receipt: Receipt = { first: false, mission: false }) => {
    if (garden !== game) return;
    const rewards = receipt.first ? `<p class="exp-reward">+${reward.shards} Mảnh Mầm · +${reward.xp} XP<br>${recipeNames[reward.item]}</p>` : '';
    openDialog(win ? (id === 'exp-burrow' ? 'Luống đã yên!' : 'Sân đã an toàn!') : 'Hạt Tim đã tắt',
      `<p>Hạt Tim ${game.core}/${content.level.coreHealth} · ${clock(Math.round(ticks / HZ))}</p>
        ${rewards}${receipt.mission ? '<p class="exp-reward">Giữ đủ 3 Hạt Tim · +4 Mảnh Mầm</p>' : ''}
        ${win && !receipt.first && !receipt.error ? '<p>Đã nhận phần thưởng lần đầu.</p>' : ''}
        ${receipt.error ? `<p role="status">${receipt.error}</p>` : ''}
        <div class="actions">${win && next && store.unlocked(next) ? `<button id="exp-next" class="primary">Tiếp tục · ${store.rooms[next].level.title}</button>` : ''}
          ${win && !next ? '<button id="exp-done" class="primary">Về Phiêu lưu</button>' : ''}
          ${receipt.error ? '<button id="exp-save-retry" class="primary">Ghi lại biên nhận</button>' : ''}
          <button id="exp-retry" class="${win ? 'secondary' : 'primary'}">${win ? 'Chơi lại' : 'Thử lại'}</button>
          <button id="exp-result-nursery" class="secondary">Xưởng Ươm</button>
          ${win && !next ? '' : '<button id="exp-result-map" class="secondary">Về Phiêu lưu</button>'}
        </div>`, () => {
        const advance = byId('exp-next');
        if (advance && next) advance.onclick = () => enterAdventure(next);
        const retry = byId<HTMLButtonElement>('exp-save-retry');
        if (retry) retry.onclick = async () => { retry.disabled = true; show(await store.win(id, { ticks, core: game.core })); };
        byId('exp-retry').onclick = () => { void start(); };
        byId('exp-result-nursery').onclick = () => openNursery(() => { show(receipt); byId('exp-result-nursery').focus(); }, 'seals');
        (byId('exp-done') ?? byId('exp-result-map')).onclick = adventureMap;
      }, true);
  };
  show(win ? await store.win(id, { ticks, core: game.core }) : undefined);
}

function ending(expansion: boolean) {
  closeDialog();
  leaveBoard();
  view = 'ending';
  app.innerHTML = `<section class="ending">
    <div class="finale-art" aria-hidden="true">
      <canvas id="retreat" width="170" height="145" hidden></canvas>
      <img id="bloom" class="bloom ${save.settings.reduced ? 'still' : ''}" src="./art/retro/plants/fern.webp" alt="">
    </div>
    <h1 tabindex="-1">${expansion ? 'Trăng soi nhà kính' : 'Hạt Tim nảy mầm'}</h1>
    <p>${expansion ? 'Đèn đã dịu, nước đã rút. Hạt Tim đón bình minh bên Mương Trăng.' : 'Ba ca trực đã qua. Bình minh rọi qua mái kính, và Hạt Tim đâm chồi.'}</p>
    <ul class="ending-records">${(expansion ? levels.slice(3) : originals).map((id) => {
      const record = save.record(id);
      return `<li>${campaign[id].level.title} · ${'★'.repeat(record?.stars ?? 0)} · ${clock(Math.round(record?.fastest ?? 0))}</li>`;
    }).join('')}</ul>
    <p>Tác phẩm của AI Game Studio. Hình ảnh và âm thanh gốc của dự án.</p>
    <div class="actions">
      <button id="skip-bloom" class="secondary" ${save.settings.reduced ? 'hidden' : ''}>Bỏ qua hiệu ứng</button>
      <button id="ending-map" class="primary">Về bản đồ</button>
    </div>
  </section>`;
  const skip = byId<HTMLButtonElement>('skip-bloom');
  skip.onclick = () => {
    cancelAnimationFrame(endingFrame);
    byId('retreat').hidden = true;
    byId('bloom').classList.add('still');
    skip.hidden = true;
    byId('ending-map').focus();
  };
  byId('bloom').onanimationend = () => {
    if (document.activeElement === skip) byId('ending-map').focus();
    skip.hidden = true;
  };
  byId('ending-map').onclick = map;
  if (!save.settings.reduced) {
    const canvas = byId<HTMLCanvasElement>('retreat');
    const context = canvas.getContext('2d');
    if (context) void loadMotion(expansion ? 'glass-koi' : 'keeper').then((frames) => {
      if (!frames || !canvas.isConnected || skip.hidden) return;
      let start = 0;
      const draw = (time: number) => {
        if (!start) start = time;
        const age = (time - start) * HZ / 1000;
        if (age >= 45 || save.settings.reduced) { canvas.hidden = true; return; }
        canvas.hidden = false;
        context.clearRect(0, 0, canvas.width, canvas.height);
        context.save();
        context.translate(85 - age * 0.55, 133);
        context.globalAlpha = Math.min(1, (45 - age) / 14);
        drawPose(context, frames, { clip: 'fall', age }, 149);
        context.restore();
        endingFrame = requestAnimationFrame(draw);
      };
      endingFrame = requestAnimationFrame(draw);
    });
  }
  head();
}

const cues = new Set<string>(['plant', 'fern', 'root', 'shock', 'water', 'warning', 'breach', 'victory', 'defeat', 'pod', 'valve-lock', 'bell', 'collect', 'shield-chip', 'unlock', 'keeper-skill', ...moonCues]);

function frame(timestamp: number) {
  const game = garden;
  if (!game || !painter) return;
  if (game.result) {
    if (lastResultFrame && !document.hidden) resultMotion += Math.min(timestamp - lastResultFrame, 80) * HZ / 1000;
    lastResultFrame = timestamp;
    painter.draw(game, false, resultMotion);
    if (resultMotion < 45) animation = requestAnimationFrame(frame);
    return;
  }
  if (!paused) {
    if (lastFrame) accumulated += Math.min(timestamp - lastFrame, 5 * 1000 / HZ);
    const interval = 1000 / HZ;
    while (accumulated >= interval && !game.result) {
      game.step();
      accumulated -= interval;
      const currentEffects = game.effects.filter(({ at }) => at === game.now);
      const credit = currentEffects.reduce((total, effect) => total + (effect.kind === 'collect' ? effect.value ?? 0 : 0), 0);
      if (credit) {
        collectedAt = game.now;
        collectedAmount = credit;
        if (tutorialStep === 'drop') tutorialStep = 'done';
        if (game.now - lastCreditAnnouncement >= HZ) {
          lastCreditAnnouncement = game.now;
          announce.textContent = `Đã thu ${collectedAmount} Ánh Hạt.`;
        }
      }
      for (const effect of currentEffects) {
        if (cues.has(effect.kind)) void sound.cue(effect.kind as Cue);
        if (effect.kind === 'plant' && tutorialStep === 'plant') tutorialStep = 'drop';
        if (effect.kind === 'keeper-skill') announce.textContent = 'Nhịp Ươm đã giảm thời gian hồi thẻ.';
        if (effect.kind === 'unlock') announce.textContent = 'Lan Sét đã mở.';
        if (effect.kind === 'bell') announce.textContent = `Chuông Gốm đã dùng ở luống ${effect.lane + 1}.`;
        if (effect.kind === 'koi-surge' && game.koi?.special?.kind === 'dive') announce.textContent = 'Cá Kính sắp đổi luống.';
        if (effect.kind === 'phase') announce.textContent = 'Thợ Vườn Gốm bước vào pha hai.';
        if (effect.kind === 'keeper-down') announce.textContent = 'Thợ Vườn Gốm đã gục. Hãy dọn địch còn lại.';
        if (effect.kind === 'valve-lock') announce.textContent = `Van luống ${effect.lane + 1} đã đóng.`;
        if (effect.kind === 'breach') announce.textContent = `Địch đã lọt qua luống ${effect.lane + 1}. Hạt Tim còn ${game.core}.`;
        if (effect.kind === 'warning') announce.textContent = effect.x === 0
          ? `Van luống ${effect.lane + 1} sắp đóng.` : `Đợt mới sắp đến luống ${effect.lane + 1}.`;
      }
    }
    if (lastHudTick !== game.now) {
      lastHudTick = game.now;
      updateHud(game);
    }
    sound.setScene(game.wave >= 5 ? 'storm' : 'watch');
    sound.sync();
    painter.draw(game, save.settings.reduced, 0, ghost(game), accumulated / interval);
  }
  lastFrame = timestamp;
  if (game.result) {
    results(game);
    if (!save.settings.reduced && game.fallen.length) animation = requestAnimationFrame(frame);
  } else animation = requestAnimationFrame(frame);
}

document.addEventListener('pointerdown', () => sound.unlock(), { once: true });
document.addEventListener('keydown', () => sound.unlock(), { once: true });
document.addEventListener('keydown', (event) => {
  if (graphView && !dialog.open && !guide && !document.fullscreenElement && event.key === 'Escape') {
    graphView.togglePause();
    event.preventDefault();
    return;
  }
  if (dialog.open || !garden || garden.result || paused || event.altKey || event.ctrlKey || event.metaKey) return;
  if (event.key === 'Escape') {
    if (document.fullscreenElement) return;
    if (selection) { selection = null; updateSelection(); }
    else pauseMenu();
    event.preventDefault();
    return;
  }
  const target = event.target;
  if (target instanceof HTMLElement && target.closest('input, textarea, select, [contenteditable]')) return;
  if (event.key.toLowerCase() === 's') { garden.queue({ kind: 'collect' }); event.preventDefault(); return; }
  if (garden.content.adventure && event.key.toLowerCase() === 'k') {
    if (!event.repeat) garden.queue({ kind: 'keeper-skill' });
    event.preventDefault();
    return;
  }
  if (!/^[1-6]$/.test(event.key)) return;
  const card = deckOrder()[Number(event.key) - 1];
  if (card && garden.cards.has(card)) { select(card); event.preventDefault(); }
});
document.addEventListener('visibilitychange', () => {
  if (!document.hidden || graphView) return;
  if (garden && !garden.result && !guide) pauseMenu();
  else sound.setPaused(true);
});
document.addEventListener('visibilitychange', () => {
  if (!graphView && !document.hidden && !paused) sound.setPaused(false);
});
dialog.addEventListener('cancel', (event) => {
  event.preventDefault();
  if (nurseryBack) { closeNursery(); return; }
  if (dialog.dataset.lock !== 'true') { if (guide) closeDialog(); else resume(); }
});
byId('brand').onclick = () => { if (guide) byId('guide-back').click(); else if (view === 'play') confirmExit(); else if (view !== 'title') title(); };
byId('settings').onclick = settings;
window.addEventListener('storage', (event) => {
  if (event.key && !event.key.startsWith('midnight-greenhouse.')) return;
  save.refreshNursery();
  adventure?.refresh();
  if (view === 'adventure' && !guide && !dialog.open) {
    const id = document.activeElement instanceof HTMLElement && document.activeElement.dataset.expRoom;
    adventureMap();
    if (id) app.querySelector<HTMLElement>(`[data-exp-room="${id}"]`)?.focus();
  }
  if (nurseryBack && !nurseryPending) {
    const id = document.activeElement instanceof HTMLElement ? document.activeElement.id : '';
    renderNursery('', id ? '#' + id : `[data-nursery-card="${nurseryCard}"]`);
  }
});
document.querySelector<HTMLAnchorElement>('.top-actions a')!.onclick = (event) => {
  if (!garden || garden.result) return;
  event.preventDefault();
  openDialog('Quay về thư viện?', '<p>Lần chơi hiện tại sẽ kết thúc.</p><div class="actions"><button id="stay" class="primary">Tiếp tục ca trực</button><a class="plain" href="../../#/">Về thư viện game</a></div>', () => {
    byId('stay').onclick = () => { if (guide) closeDialog(); else resume(); };
  });
};

async function init() {
  try {
    const [response, nurseryResponse, adventureResponse] = await Promise.all([
      fetch('./content.json'), fetch('./nursery.json'), adventurePreview ? fetch('./adventure.json') : undefined,
    ]);
    if (!response.ok || !nurseryResponse.ok) throw new Error('Content fetch: ' + response.status + '/' + nurseryResponse.status);
    campaign = await response.json() as Campaign;
    nurseryData = await nurseryResponse.json() as typeof nurseryData;
    save.configureNursery(nurseryData.nursery);
    if (adventureResponse) {
      if (!adventureResponse.ok) throw new Error('Adventure fetch: ' + adventureResponse.status);
      adventure = new AdventureSave(await adventureResponse.json() as AdventureRooms);
    }
    title();
    if (inGuide()) mountGuide();
  } catch (error) {
    console.error('Greenhouse content failed to load', error);
    app.innerHTML = '<p class="loading">Không tải được dữ liệu nhà kính. <button id="retry-boot" class="secondary">Thử lại</button></p>';
    byId('retry-boot').onclick = () => { void init(); };
  }
}
void init();
