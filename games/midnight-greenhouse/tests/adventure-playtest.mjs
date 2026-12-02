/* global document, localStorage */
import assert from 'node:assert/strict';
import { Buffer } from 'node:buffer';
import { URL } from 'node:url';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import process from 'node:process';
import { chromium, expect } from '@playwright/test';

const entry = new URL(process.env.GREENHOUSE_ADVENTURE_URL ??
  'http://127.0.0.1:4189/ai-game-studio/games/midnight-greenhouse/index.html');
const output = process.env.GREENHOUSE_ADVENTURE_EVIDENCE ?? new URL('../test-results/adventure/', import.meta.url).pathname;
const routes = JSON.parse(await readFile(new URL('adventure-routes.json', import.meta.url), 'utf8'));
const legacy = 'midnight-greenhouse.progress.v1';
const ledger = 'midnight-greenhouse.adventure.v1';
const prior = JSON.stringify({ version: 1, raincourt: { stars: 2, fastest: 421 } });
const rooms = await (await globalThis.fetch(new URL('adventure.json', entry))).json();
await mkdir(output, { recursive: true });

const browser = await chromium.launch({
  executablePath: process.env.STUDIO_CHROMIUM_PATH,
  args: ['--autoplay-policy=user-gesture-required'],
});
const context = await browser.newContext({ viewport: { width: 1280, height: 720 } });
const page = await context.newPage();
const errors = [];
page.on('pageerror', (error) => errors.push(error.message));
page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
page.on('response', (response) => { if (response.status() >= 400) errors.push(response.status() + ' ' + response.url()); });

const screenshot = (name) => page.screenshot({ path: join(output, name + '.png') });
const count = (id) => Number(id.match(/\d+/)?.[0] ?? 0);
async function atTime(stage, second) {
  await page.waitForFunction(({ target, prep, starts }) => {
    const time = document.querySelector('#time')?.textContent ?? '';
    const wave = Number(document.querySelector('#wave')?.textContent?.match(/\d+/)?.[0] ?? 0);
    const elapsed = document.querySelector('#wave-progress')?.value ?? 0;
    const tick = time.startsWith('Chuẩn bị') ? elapsed : prep + (starts[wave - 1] ?? 0) + elapsed;
    return tick >= target || Boolean(document.querySelector('dialog[open][data-lock="true"]'));
  }, { target: Math.round(second * 30), prep: stage.preparationSeconds * 30,
    starts: stage.level.waves.map(({ atSeconds }) => atSeconds * 30) }, { timeout: 260_000 });
}

async function plant(card, lane, col) {
  const button = page.locator(`[data-card="${card}"]`);
  await expect(button).toHaveAttribute('aria-disabled', 'false', { timeout: 1800 });
  if (await button.getAttribute('aria-pressed') !== 'true') await button.click();
  const tile = page.locator('.tile').nth(lane * 8 + col);
  const position = await tile.evaluate((node) => {
    const { x, y, width, height } = node.getBoundingClientRect();
    for (const across of [.5, .17, .83]) for (const down of [.8, .64, .28]) {
      const left = width * across, top = height * down;
      if (document.elementFromPoint(x + left, y + top) === node) return { x: left, y: top };
    }
    return undefined;
  });
  await tile.click({ position, timeout: 2200 });
  await expect(tile).toHaveAccessibleName(new RegExp(await button.locator('strong').innerText()));
}

async function captureScene(name) {
  const cdp = await context.newCDPSession(page);
  const frames = [];
  cdp.on('Page.screencastFrame', (frame) => {
    void cdp.send('Page.screencastFrameAck', { sessionId: frame.sessionId }).catch(() => {});
    if (frame.metadata.timestamp !== undefined) frames.push([frame.metadata.timestamp, frame.data]);
  });
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 78, maxWidth: 960, maxHeight: 540, everyNthFrame: 2 });
  return async () => {
    await cdp.send('Page.stopScreencast');
    await cdp.detach();
    const first = frames[0]?.[0];
    const last = frames.at(-1)?.[0];
    if (first === undefined || last === undefined || last - first < 15) throw new Error('Gameplay recording too short');
    const directory = join(output, name + '-frames');
    await mkdir(directory, { recursive: true });
    let current = 0;
    const sampleRate = 20;
    const inputs = [];
    for (let i = 0; i < (last - first) * sampleRate; i++) {
      const at = first + i / sampleRate;
      while (current + 1 < frames.length && frames[current + 1][0] <= at) current++;
      inputs.push(writeFile(join(directory, String(i).padStart(4, '0') + '.jpg'), Buffer.from(frames[current][1], 'base64')));
    }
    await Promise.all(inputs);
    return { frames: inputs.length, sampleRate, durationSeconds: last - first };
  };
}

const evidence = {};
async function complete(id) {
  const stage = rooms[id];
  await expect(page.locator('#deck-count')).toHaveText('6/6');
  await page.locator('#start-deck').click();
  await expect(page.locator('[data-arena]')).toHaveAttribute('data-arena', id);
  const start = Date.now();
  assert.equal(count(await page.locator('#exp-remaining').innerText()), id === 'exp-courtyard' ? 54 : 64);
  const captures = id === 'exp-courtyard' ? [[30, 'capture', 'columns'], [69, 'capture', 'ceramic']]
    : [[54, 'record'], [60.7, 'capture', 'drill'], [75, 'end-record']];
  const plan = [...routes[id], ...captures].sort(([a], [b]) => a - b);
  let stopRecording;
  for (const [time, action, lane, col] of plan) {
    await atTime(stage, time);
    if (action === 'capture') await screenshot(id + '-' + lane);
    else if (action === 'record' && process.env.GREENHOUSE_ADVENTURE_RECORD === '1') stopRecording = await captureScene(id);
    else if (action === 'end-record' && stopRecording) evidence.recording = await stopRecording();
    else if (action === 'water') {
      const valve = page.locator('.valve').nth(lane);
      await valve.click();
      await expect(valve).toHaveAttribute('aria-pressed', 'true');
    } else if (action === 'skill') {
      await expect(page.locator('#keeper-skill')).toHaveAttribute('aria-disabled', 'false', { timeout: 800 });
      await page.keyboard.press('k');
      await expect(page.locator('#keeper-skill-state')).toHaveText(/4[12]s/);
    } else if (!['record', 'end-record'].includes(action)) await plant(action, lane, col);
  }
  await expect(page.locator('#dialog-title')).toHaveText(id === 'exp-courtyard' ? 'Sân đã an toàn!' : 'Luống đã yên!', { timeout: 260_000 });
  await expect(page.getByRole('dialog')).toContainText('Hạt Tim 3/3');
  await expect(page.getByRole('dialog')).toContainText('+' + stage.reward.shards + ' Mảnh Mầm');
  if (id === 'exp-burrow') await expect(page.getByRole('dialog')).toContainText('+4 Mảnh Mầm');
  await screenshot(id + '-reward');
  evidence[id] = { elapsedWallSeconds: (Date.now() - start) / 1000,
    record: await page.evaluate(({ key, id }) => JSON.parse(localStorage.getItem(key)).wins[id], { key: ledger, id }) };
  globalThis.console.log(id, evidence[id]);
}

async function smoke() {
  const profiles = [
    { viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true },
    { viewport: { width: 1920, height: 1080 }, reducedMotion: 'reduce' },
  ];
  for (const profile of profiles) {
    const device = await browser.newContext(profile);
    try {
      await device.addInitScript(([key, value]) => localStorage.setItem(key, value), [legacy, prior]);
      const tab = await device.newPage();
      await tab.goto(entry.href);
      if (profile.hasTouch) {
        await tab.setViewportSize({ width: 390, height: 844 });
        await tab.locator('#title-exp').tap();
        await expect(tab.locator('[data-exp-room="exp-courtyard"]')).toBeVisible();
        assert.equal(await tab.evaluate(() => document.documentElement.scrollWidth), 390);
        await tab.setViewportSize(profile.viewport);
      } else await tab.locator('#title-exp').click();
      const use = profile.hasTouch ? 'tap' : 'click';
      await tab.locator('[data-exp-room="exp-courtyard"]')[use]();
      await tab.locator('#start-deck')[use]();
      await expect(tab.locator('#keeper-skill')).toBeVisible();
      await expect(tab.locator('#keeper-skill')).toHaveAttribute('aria-disabled', 'true');
      const dimensions = {};
      for (const selector of ['#keeper-skill', '#board', '.tile', '#pause']) {
        const box = await tab.locator(selector).last().boundingBox();
        assert.ok(box && box.width > 0 && box.height > 0, selector);
        assert.ok(box.x >= -1 && box.y >= -1 && box.x + box.width <= profile.viewport.width + 1
          && box.y + box.height <= profile.viewport.height + 1, `${selector}: ${JSON.stringify(box)}`);
        dimensions[selector] = box;
      }
      if (profile.hasTouch) {
        await tab.locator('[data-card="fern"]').tap();
        await tab.locator('.tile').first().tap();
      } else {
        await tab.keyboard.press('2');
        await tab.locator('.tile').nth(1).focus();
        await tab.keyboard.press('ArrowLeft');
        await tab.keyboard.press('Enter');
      }
      await expect(tab.locator('.tile').first()).toHaveAccessibleName(/Dương Xỉ Nảy/);
      await tab.locator('#pause')[use]();
      await expect(tab.locator('#dialog-title')).toHaveText('Ca trực tạm dừng');
      const progress = await tab.locator('#wave-progress').getAttribute('value');
      await tab.waitForTimeout(1100);
      assert.equal(await tab.locator('#wave-progress').getAttribute('value'), progress);
      await tab.locator('#resume')[use]();
      const reopened = await tab.evaluate(async () => localStorage.getItem('midnight-greenhouse.adventure.v1'));
      assert.equal(reopened, null);
      await tab.screenshot({ path: join(output, profile.hasTouch ? 'adventure-touch.png' : 'adventure-reduced.png') });
      globalThis.console.log('Adventure viewport', profile.viewport, dimensions);
    } finally { await device.close(); }
  }
}


try {
  if (process.argv.includes('--smoke')) await smoke();
  else await normalPlay();
} finally { await browser.close(); }

async function normalPlay() {
  await page.goto(entry.href);
  await expect(page.locator('#title-exp')).toHaveAttribute('aria-disabled', 'true');
  await expect(page.locator('#title-exp-lock')).toBeVisible();
  await page.evaluate(([key, value]) => localStorage.setItem(key, value), [legacy, prior]);
  await page.reload();
  await page.locator('#title-exp').click();
  await expect(page.locator('[data-exp-room]')).toHaveCount(1);
  await screenshot('adventure-map');
  await page.locator('[data-exp-room="exp-courtyard"]').click();
  await expect(page.locator('[data-prep-card="pod"]')).toContainText('Mượn · Bậc 1');
  await page.locator('[data-prep-card="pod"]').click();
  await expect(page.locator('#start-deck')).toBeDisabled();
  await page.locator('#suggested-deck').click();
  await complete('exp-courtyard');
  await page.locator('#exp-result-nursery').click();
  await expect(page.getByRole('dialog')).toContainText('14 Mảnh Mầm');
  await expect(page.getByRole('dialog')).toContainText('Mượn Bậc 3');
  await page.locator('#nursery-ranks').click();
  await expect(page.getByRole('dialog')).toContainText('Dương Xỉ Nảy · Bậc 1');
  await page.locator('#nursery-back').click();
  await page.locator('#exp-next').click();
  await expect(page.locator('[data-prep-card="fern"]')).toContainText('Mượn · Bậc 3');
  await complete('exp-burrow');
  await page.locator('#exp-done').click();
  await expect(page.locator('.adventure-ledger')).toContainText('34 Mảnh Mầm');
  await expect(page.locator('.adventure-ledger')).toContainText('26 XP');
  await page.reload();
  await page.locator('#title-exp').click();
  await expect(page.locator('.adventure-ledger')).toContainText('34 Mảnh Mầm');
  await expect(page.locator('[data-exp-room]')).toHaveCount(2);
  assert.equal(await page.evaluate((key) => localStorage.getItem(key), legacy), prior);
  assert.deepEqual(errors, []);
  await writeFile(join(output, 'result.json'), JSON.stringify(evidence, null, 2) + '\n');
}
