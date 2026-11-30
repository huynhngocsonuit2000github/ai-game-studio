import { test, expect } from '@playwright/test';
import type { Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { URL } from 'node:url';

const advancedRoutes: { title: string; shots: string[]; hits: number[] }[] =
  JSON.parse(readFileSync(new URL('./graph-advanced-routes.json', import.meta.url), 'utf8'));

const game = '/ai-game-studio/games/midnight-greenhouse/index.html';
const graphKey = 'midnight-greenhouse.graph-puzzles.v1';
const legacyKey = 'midnight-greenhouse.progress.v1';
const legacyWin = JSON.stringify({ version: 1, raincourt: { stars: 3, fastest: 260 } });

function clientErrors(page: Page) {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (entry) => { if (entry.type() === 'error') errors.push(entry.text()); });
  page.on('response', (response) => { if (response.status() >= 400) errors.push(response.status() + ' ' + response.url()); });
  return errors;
}

async function prepare(page: Page) {
  await page.goto(game);
  await page.evaluate(([key, value]) => localStorage.setItem(key, value), [legacyKey, legacyWin]);
  await page.reload();
}

const menu = (page: Page) => page.locator('#title-puzzles').click();
const trial = (page: Page, id: string) => page.locator(`[data-graph="graph-${id}"]`);
const input = (page: Page) => page.getByRole('textbox', { name: 'Công thức' });
const fire = (page: Page) => page.getByRole('button', { name: 'Bắn', exact: true });
const ammo = (page: Page) => page.locator('#graph-ammo');
const feedback = (page: Page) => page.locator('#graph-feedback');
const result = (page: Page) => page.locator('.graph-result');
const replay = (page: Page) => page.locator('[data-action=restart]');
const next = (page: Page) => page.locator('[data-action=next]');
const back = (page: Page) => page.locator('[data-action=return]');
const remaining = (page: Page) => page.locator('#graph-remaining');

async function expectFit(page: Page) {
  await expect.poll(() => page.evaluate(() => {
    const app = document.querySelector('#app')!;
    return {
      horizontal: Math.max(document.documentElement.scrollWidth - innerWidth, app.scrollWidth - app.clientWidth),
      vertical: Math.max(document.documentElement.scrollHeight - innerHeight, app.scrollHeight - app.clientHeight),
    };
  })).toEqual({ horizontal: 0, vertical: 0 });
}

test('the first-campaign-win gate keeps legacy puzzles and exposes every graph trial together', async ({ page }) => {
  await page.goto(game);
  await menu(page);
  await expect(page.getByText('Hoàn thành Sân Mưa để mở Giải Đố.')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Phòng Thí Nghiệm Quỹ Đạo' })).toBeVisible();
  await expect(page.locator('[data-graph], [data-puzzle]')).toHaveCount(0);

  await prepare(page);
  await menu(page);
  await expect(page.locator('[data-graph]')).toHaveCount(16);
  await expect(page.locator('[data-puzzle]')).toHaveCount(4);
  await trial(page, 'mirror').click();
  await expect(remaining(page)).toHaveText('Pha 1 · 2 mục tiêu');
  await page.locator('[data-action=exit]').click();
  await page.locator('[data-puzzle]').first().click();
  await expect(page.locator('#puzzle-rule')).toBeVisible();
});

test('desktop solves all graph trials with real controls and earns only trajectory progress', async ({ page }, testInfo) => {
  const errors = clientErrors(page);
  await page.setViewportSize({ width: 1280, height: 720 });
  await prepare(page);
  await menu(page);
  await trial(page, 'straight').click();
  await expectFit(page);
  await page.setViewportSize({ width: 1920, height: 945 });
  await expectFit(page);
  const board = (await page.locator('.graph-plot').boundingBox())!;
  const notebook = (await page.locator('.graph-console').boundingBox())!;
  expect(board.width).toBeGreaterThan(1450);
  expect(board.height).toBeGreaterThan(740);
  expect(notebook.x + notebook.width).toBeLessThan(board.x);
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.keyboard.press('Enter');
  await expect(ammo(page)).toHaveText('1/1 lượt bắn');
  await input(page).fill('x / (1 + x)');
  await expect(input(page)).toHaveAttribute('aria-invalid', 'true');
  await expect(fire(page)).toBeDisabled();
  await input(page).press('Enter');
  await expect(ammo(page)).toHaveText('1/1 lượt bắn');
  await page.getByRole('button', { name: 'Gợi ý' }).click();
  await expect(page.locator('#graph-hint')).toBeVisible();
  await page.getByRole('button', { name: 'Tọa độ' }).click();
  await expect(page.locator('#graph-coordinates')).toContainText('1 (2; 0,5)');
  await input(page).fill('0,25*x');
  await expect(feedback(page)).toContainText('3/3');
  await expect(remaining(page)).toHaveText('3 mục tiêu');
  await input(page).press('Enter');
  await expect(ammo(page)).toHaveText('0/1 lượt bắn');
  await expect(feedback(page)).toHaveText('Tia nước đang bay…');
  await expect(result(page)).toBeHidden();
  await expect(result(page)).toContainText('Đã qua thử thách');
  await next(page).click();

  await expect(feedback(page)).toContainText('Tia chạm chậu.');
  await fire(page).click();
  await expect(ammo(page)).toHaveText('0/1 lượt bắn');
  await expect(result(page)).toBeHidden();
  await expect(result(page)).toContainText('x*(10-x)/16');
  await result(page).getByRole('button', { name: 'Thử lại' }).click();
  await expect(ammo(page)).toHaveText('1/1 lượt bắn');
  await page.getByRole('combobox', { name: 'Dạng quỹ đạo' }).selectOption('curve');
  await page.getByRole('button', { name: '1/16', exact: true }).click();
  await expect(input(page)).toHaveValue('x*(10-x)/16');
  await expect(feedback(page)).toHaveText('Dự kiến trúng 3/3 mục tiêu.');
  await expect(ammo(page)).toHaveText('1/1 lượt bắn');
  await page.screenshot({ path: testInfo.outputPath('pot-curve.png') });
  await fire(page).focus();
  await page.keyboard.press('Space');
  await expect(result(page)).toContainText('Đã qua thử thách');
  await next(page).click();

  await input(page).fill('−0,5*x');
  await fire(page).click();
  await expect(ammo(page)).toHaveText('1/2 lượt bắn');
  await expect(remaining(page)).toHaveText('2 mục tiêu');
  await expect(fire(page)).toBeEnabled();
  await input(page).fill('0.25*x');
  await fire(page).click();
  await expect(result(page)).toContainText('Đã qua thử thách');
  await next(page).click();

  await input(page).fill('x/4');
  await fire(page).click();
  await expect(remaining(page)).toHaveText('Pha 1 · 0 mục tiêu');
  await expect(fire(page)).toBeDisabled();
  await expect(feedback(page)).toHaveText('Cá Kính đổi pha…');
  await expect(remaining(page)).toHaveText('Pha 2 · 3 mục tiêu');
  await expect(fire(page)).toBeDisabled();
  await expect(fire(page)).toBeEnabled();
  await replay(page).click();
  await expect(ammo(page)).toHaveText('2/2 lượt bắn');
  await expect(remaining(page)).toHaveText('Pha 1 · 2 mục tiêu');
  await input(page).fill('0,25*x');
  await input(page).press('Enter');
  await expect(remaining(page)).toHaveText('Pha 2 · 3 mục tiêu');
  await expect(fire(page)).toBeEnabled();
  await input(page).fill('−x*(10-x)/16');
  await expect(feedback(page)).toHaveText('Dự kiến trúng 3/3 mục tiêu.');
  await page.screenshot({ path: testInfo.outputPath('koi-phase-two.png') });
  await fire(page).click();
  await expect(result(page)).toContainText('Đã qua thử thách');
  await expect(next(page)).toBeVisible();
  await back(page).click();
  for (const id of ['straight', 'arch', 'split', 'mirror']) await expect(trial(page, id)).toContainText('Chơi lại');

  const saved = await page.evaluate(([graph, legacy]) => ({
    graph: JSON.parse(localStorage.getItem(graph)!), legacy: localStorage.getItem(legacy),
    untouched: ['retro.progress', 'moonwater.progress', 'moonwater.puzzles'].every((key) =>
      localStorage.getItem('midnight-greenhouse.' + key + '.v1') === null),
  }), [graphKey, legacyKey]);
  expect(saved).toEqual({
    graph: { version: 1, completed: ['graph-straight', 'graph-arch', 'graph-split', 'graph-mirror'] },
    legacy: legacyWin, untouched: true,
  });
  await page.reload();
  await page.locator('#title-nursery').click();
  await expect(page.locator('.balance')).toHaveText('34 Hạt Ươm');
  await page.locator('#nursery-back').click();
  await menu(page);
  await expect(trial(page, 'mirror')).toContainText('Chơi lại');
  expect(errors).toEqual([]);
});

test('advanced graph groups expose every route and clear through the three-phase final trial', async ({ page }, testInfo) => {
  test.setTimeout(85_000);
  const errors = clientErrors(page);
  await page.setViewportSize({ width: 1280, height: 720 });
  await prepare(page);
  await menu(page);
  await expect(page.locator('[data-graph-group]')).toHaveCount(4);
  await page.locator('[data-graph-group=polynomial] summary').click();
  await trial(page, 'parabola-eaves').click();
  await input(page).fill('tan(x)');
  await expect(feedback(page)).toContainText('gián đoạn');
  await expect(fire(page)).toBeDisabled();
  await expect(ammo(page)).toHaveText('1/1 lượt bắn');
  for (const [index, { title, shots, hits }] of advancedRoutes.entries()) {
    await expect(page.getByRole('heading', { name: title })).toBeVisible();
    for (const [shot, formula] of shots.entries()) {
      await expect(input(page)).toHaveJSProperty('readOnly', false);
      await input(page).fill(formula);
      await expect(feedback(page)).toContainText(`trúng ${hits[shot]}/`);
      if (title === 'Cá Kính Ba Pha Trăng') {
        await expect(remaining(page)).toContainText(`Pha ${shot + 1} ·`);
        if (shot === 2) await page.screenshot({ path: testInfo.outputPath('koi-third-phase.png') });
      }
      await fire(page).click();
    }
    await expect(result(page)).toContainText('Đã qua thử thách');
    if (index + 1 < advancedRoutes.length) await next(page).click();
  }
  await expect(next(page)).toBeHidden();
  await back(page).click();
  await expect(page.locator('[data-graph-group=expert] summary')).toContainText('4/4 đã qua');
  await expect(trial(page, 'koi-moon')).toContainText('Chơi lại');
  expect(errors).toEqual([]);
});

test('touch controls fit in both orientations and handle typing, fullscreen, suspension and reduced motion', async ({ browser }, testInfo) => {
  const context = await browser.newContext({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2,
    reducedMotion: 'reduce' });
  const page = await context.newPage();
  const errors = clientErrors(page);
  try {
    await prepare(page);
    await page.locator('#title-puzzles').tap();
    await trial(page, 'arch').tap();
    const shape = page.getByRole('combobox', { name: 'Dạng quỹ đạo' });
    await shape.selectOption('tan');
    await expect(input(page)).toHaveValue('tan(x/8)');
    await expect(ammo(page)).toHaveText('1/1 lượt bắn');
    await shape.selectOption('curve');
    await expectFit(page);
    await page.getByRole('button', { name: '−1/16', exact: true }).tap();
    await expect(input(page)).toHaveValue('−x*(10-x)/16');
    await expect(ammo(page)).toHaveText('1/1 lượt bắn');
    await page.locator('#fullscreen').tap();
    await expect(page.locator('#fullscreen')).toHaveAttribute('aria-pressed', 'true');
    await page.locator('#fullscreen').tap();
    await expect(page.locator('#fullscreen')).toHaveAttribute('aria-pressed', 'false');

    await page.setViewportSize({ width: 390, height: 844 });
    await expectFit(page);
    await input(page).tap();
    await input(page).press('ControlOrMeta+a');
    await input(page).pressSequentially('x*(10-x)/16', { delay: 25 });
    await expect(input(page)).toBeFocused();
    await expect(input(page)).toHaveValue('x*(10-x)/16');
    await expect(feedback(page)).toContainText('3/3');
    await expect(ammo(page)).toHaveText('1/1 lượt bắn');
    await page.screenshot({ path: testInfo.outputPath('phone-portrait.png') });

    await input(page).press('Enter');
    const pause = page.locator('[data-action=pause]');
    await pause.tap();
    await expect(feedback(page)).toContainText('Đã tạm dừng.');
    const count = await remaining(page).innerText();
    await page.waitForTimeout(620);
    await expect(remaining(page)).toHaveText(count);
    await page.locator('#settings').tap();
    await expect(page.locator('#mix-reduced')).toBeChecked();
    await page.locator('#settings-done').tap();
    await expect(feedback(page)).toContainText('Đã tạm dừng.');
    await pause.tap();
    await expect(result(page)).toContainText('Đã qua thử thách');

    await next(page).tap();
    await input(page).fill('0.25*x');
    // Model tab visibility without an inactive browser window or clock acceleration.
    await page.evaluate(() => {
      Object.defineProperty(document, 'hidden', { configurable: true, value: true });
      document.dispatchEvent(new Event('visibilitychange'));
    });
    await expect(fire(page)).toBeDisabled();
    await page.evaluate(() => {
      Object.defineProperty(document, 'hidden', { configurable: true, value: false });
      document.dispatchEvent(new Event('visibilitychange'));
    });
    await expect(fire(page)).toBeEnabled();
    await fire(page).tap();
    await page.evaluate(() => {
      Object.defineProperty(document, 'hidden', { configurable: true, value: true });
      document.dispatchEvent(new Event('visibilitychange'));
    });
    const hiddenCount = await remaining(page).innerText();
    await page.waitForTimeout(620);
    await expect(remaining(page)).toHaveText(hiddenCount);
    await page.evaluate(() => {
      Object.defineProperty(document, 'hidden', { configurable: true, value: false });
      document.dispatchEvent(new Event('visibilitychange'));
    });
    await expect(remaining(page)).toHaveText('1 mục tiêu');
    await expect(fire(page)).toBeEnabled();
    expect(errors).toEqual([]);
  } finally {
    await context.close();
  }
});

for (const problem of ['corrupt', 'blocked'] as const) {
  test(`trajectory progress remains playable in-session with ${problem} storage`, async ({ page }) => {
    const errors = clientErrors(page);
    await page.addInitScript(({ graphKey, legacyKey, legacyWin, problem }) => {
      localStorage.setItem(legacyKey, legacyWin);
      localStorage.setItem(graphKey, '{');
      if (problem === 'blocked') {
        const get = Storage.prototype.getItem;
        Storage.prototype.getItem = function (key) {
          if (key === graphKey) throw new DOMException('Denied', 'SecurityError');
          return get.call(this, key);
        };
      }
    }, { graphKey, legacyKey, legacyWin, problem });
    await page.goto(game);
    await menu(page);
    await expect(page.getByText(/Tiến độ mới vẫn giữ trong phiên này/)).toBeVisible();
    await trial(page, 'straight').click();
    await input(page).fill('0.25*x');
    await input(page).press('Enter');
    await expect(result(page)).toContainText('Đã qua thử thách');
    await expect(result(page)).toContainText('Tiến độ mới vẫn giữ trong phiên này');
    await back(page).click();
    await expect(trial(page, 'straight')).toContainText('Chơi lại');
    expect(await page.evaluate((key) => localStorage[key], graphKey)).toBe('{');
    expect(errors).toEqual([]);
  });
}
