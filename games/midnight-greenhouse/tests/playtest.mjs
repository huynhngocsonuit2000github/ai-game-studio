/* global document, fetch, localStorage */
import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import process from 'node:process';
import { URL } from 'node:url';
import { chromium } from '@playwright/test';
import { observeMotion } from './motion-observer.mjs';

const previousDirect = process.env.GREENHOUSE_PLAYTEST_URL;
const project = new URL(process.env.GREENHOUSE_PAGES_URL
  ?? (previousDirect ? new URL('../../', previousDirect).href : 'http://127.0.0.1:4189/ai-game-studio/'));
const direct = new URL(previousDirect ?? './games/midnight-greenhouse/index.html', project);
const output = new URL('../test-results/moonwater-normal-speed/', import.meta.url);
const probes = JSON.parse(await readFile(new URL('../design/expansion-moonwater/RANK1_PROBE_ROUTES.json', import.meta.url), 'utf8'));
const moonwater = JSON.parse(await readFile(new URL('./moonwater-routes.json', import.meta.url), 'utf8'));
const routes = {
  ...Object.fromEntries(probes.routes.map(({ route, actions }) => [route, actions])),
  ...moonwater,
};
routes['lightning-dome'].push([282, 'water', 1, null]);
const campaign = ['raincourt-collector', 'pump-gallery', 'lightning-dome',
  'firefly-lane', 'veil-garden', 'lantern-festival', 'moon-canal', 'tidal-crossing', 'glass-koi'];
const authoredStage = new Map();
const mode = process.argv[2] ?? 'campaign';
const touch = ['touch', 'pump-touch', 'dome-touch'].includes(mode);
const stages = { desktop: 'raincourt-collector', touch: 'raincourt-fern', 'pump-touch': 'pump-gallery', 'dome-touch': 'lightning-dome' };
const samples = { raincourt: [12, 100, 170, 230], 'pump-gallery': [30, 59, 102, 184, 230],
  'lightning-dome': [70, 165, 280, 301], 'firefly-lane': [19, 34, 97],
  'moon-canal': [20, 60, 136], 'glass-koi': [281, 283, 285, 296] };
const seedPrior = mode === 'pump-touch' || mode === 'dome-touch';
await mkdir(output, { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.STUDIO_CHROMIUM_PATH,
  args: ['--autoplay-policy=user-gesture-required'],
});
const viewport = touch ? { width: 844, height: 390 } : { width: 1280, height: 720 };
const context = await browser.newContext({ viewport, isMobile: touch, hasTouch: touch });
await context.addInitScript(observeMotion);
const page = await context.newPage();
const errors = [];
page.on('pageerror', (error) => errors.push(error.message));
page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
page.on('response', (response) => { if (response.status() >= 400) errors.push(response.status() + ' ' + response.url()); });
page.on('requestfailed', (request) => {
  if (!request.failure()?.errorText.includes('ERR_ABORTED')) errors.push(request.url() + ' ' + request.failure()?.errorText);
});

const use = touch ? 'tap' : 'click';
const saveKey = 'midnight-greenhouse.retro.progress.v1';
const capture = (name) => page.screenshot({ path: new URL(name + '.png', output).pathname });

async function waitForTime(second, stage) {
  await page.waitForFunction(({ target, prep, waveStarts }) => {
    const label = document.querySelector('#time')?.textContent ?? '';
    const wave = Number(document.querySelector('#wave')?.textContent?.match(/\d+/)?.[0] ?? 0);
    const elapsed = document.querySelector('#wave-progress')?.value ?? 0;
    const tick = label.startsWith('Chuẩn bị') ? elapsed : prep + (waveStarts[wave - 1] ?? 0) + elapsed;
    return Boolean(document.querySelector('dialog[open][data-lock="true"]')) || tick >= target;
  }, { target: Math.round(second * 30), prep: stage.preparationSeconds * 30,
    waveStarts: stage.level.waves.map(({ atSeconds }) => atSeconds * 30) }, { timeout: 420_000, polling: 'raf' });
}

async function apply(card, lane, col) {
  if (card === 'water') {
    const valve = page.locator('.valve').nth(lane);
    if (await valve.getAttribute('aria-pressed') !== 'true') await valve[use]();
    await valve.and(page.locator('[aria-pressed=true]')).waitFor({ timeout: 2500 });
    return;
  }
  const button = page.locator(`[data-card="${card}"]`);
  await button.and(page.locator('[aria-disabled=false]')).waitFor({ timeout: 3500 });
  if (await button.getAttribute('aria-pressed') !== 'true') await button[use]();
  const tile = page.locator('.tile').nth(lane * 8 + col);
  // Find a point that belongs to the tile if a floating token covers its center.
  const position = await tile.evaluate((node) => {
    const { x, y, width, height } = node.getBoundingClientRect();
    for (const across of [.5, .17, .83]) for (const down of [.8, .64, .28]) {
      const left = width * across;
      const top = height * down;
      if (document.elementFromPoint(x + left, y + top) === node) return { x: left, y: top };
    }
    return undefined;
  });
  await tile[use]({ position, timeout: 3500 });
  const label = await button.locator('strong').innerText();
  await page.waitForFunction(({ index, label }) =>
    document.querySelectorAll('.tile')[index]?.getAttribute('aria-label')?.includes(label),
  { index: lane * 8 + col, label }, { timeout: 2000 });
}

async function complete(name) {
  const id = name.startsWith('raincourt') ? 'raincourt' : name;
  const stage = authoredStage.get(id);
  if (stage.level.suggestedDeck) await page.locator('#start-deck')[use]();
  await page.locator(`[data-arena="${id}"]`).waitFor();
  const began = Date.now();
  const evidenceName = mode + '-' + id;
  const actions = [...routes[name], ...(samples[id] ?? []).map((second) => [second, 'capture'])].sort(([a], [b]) => a - b);
  const applied = [];
  for (const [second, card, lane, col] of actions) {
    await waitForTime(second, stage);
    if (await page.locator('dialog[open][data-lock="true"]').isVisible()) break;
    if (card === 'capture') await capture(`${evidenceName}-${second}`);
    else {
      try { await apply(card, lane, col); } catch (error) {
        if (await page.locator('#advance').isVisible()) break;
        throw error;
      }
      applied.push([second, card, lane, col]);
    }
  }
  await page.locator('#advance').waitFor({ timeout: 420_000 });
  await capture(evidenceName + '-win');
  const key = stage.level.zone ? 'midnight-greenhouse.moonwater.progress.v1' : saveKey;
  const saved = JSON.parse(await page.evaluate((key) => localStorage.getItem(key), key));
  const record = {
    saved: saved[id], elapsedWallSeconds: (Date.now() - began) / 1000, applied, errors,
    stock: Number(await page.locator('#stock strong').innerText()),
    bell: await page.locator('#bell-state strong').innerText(),
    canvasFrames: await page.evaluate(() => globalThis.retroMotion),
  };
  await writeFile(new URL(evidenceName + '.json', output), JSON.stringify(record, null, 2) + '\n');
  assert.ok(record.saved, id);
}

try {
  if (mode === 'campaign') {
    await page.goto(project.href);
    await page.getByRole('link', { name: /Nhà Kính Sau Nửa Đêm/ }).click();
    await page.getByRole('link', { name: 'Play preview' }).click();
    assert.equal(page.url(), direct.href);
  } else await page.goto(direct.href);
  if (seedPrior) {
    await page.evaluate(() => localStorage.setItem('midnight-greenhouse.progress.v1', JSON.stringify({
      version: 1, raincourt: { stars: 2, fastest: 429 }, 'pump-gallery': { stars: 2, fastest: 456 },
    })));
    await page.reload();
    await page.locator('#choose-stage')[use]();
    await page.locator(`[data-stage="${stages[mode]}"]`)[use]();
  } else await page.locator('#enter')[use]();

  const content = await page.evaluate(async () => (await fetch('./content.json')).json());
  for (const [id, stage] of Object.entries(content)) authoredStage.set(id, stage);
  if (mode === 'campaign') {
    for (const name of campaign) {
      await complete(name);
      await page.locator('#advance').click();
    }
    await page.locator('.ending').waitFor();
    await capture('campaign-ending');
    const saved = await page.evaluate((key) => localStorage.getItem(key), saveKey);
    await page.reload();
    await page.locator('#choose-stage').click();
    assert.equal(await page.locator('[data-stage]').count(), 9);
    assert.equal(await page.evaluate((key) => localStorage.getItem(key), saveKey), saved);
    await page.getByRole('link', { name: 'Thư viện game (Game Library)' }).click();
    assert.equal(page.url(), new URL('#/', project).href);
  } else if (mode === 'loss') {
    await page.locator('#retry').waitFor({ timeout: 100_000 });
    await capture('defeat');
    await page.locator('#retry').click();
    await page.locator('[data-arena=raincourt]').waitFor();
    assert.equal(await page.locator('#core strong').innerText(), '3/3');
    assert.equal(await page.locator('#stock strong').innerText(), '140');
    assert.equal(await page.locator('#bell-state strong').innerText(), 'Sẵn');
  } else if (stages[mode]) await complete(stages[mode]);
  else throw new Error('Unknown playtest route ' + mode);
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
