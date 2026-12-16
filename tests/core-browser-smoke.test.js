/* Run with an installed Playwright and Chromium, e.g.
 * CHROMIUM_PATH=/path/to/chromium node tests/core-browser-smoke.test.js
 */
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const http = require('node:http');
const path = require('node:path');
const { chromium } = require('playwright');

const root = path.resolve(__dirname, '..');
const mime = {
  '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css',
  '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png'
};

async function run() {
  const server = http.createServer(async (req, res) => {
    try {
      const pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
      const file = path.resolve(root, '.' + (pathname === '/' ? '/index.html' : pathname));
      if (!file.startsWith(root + path.sep)) { res.writeHead(404).end(); return; }
      const content = await fs.readFile(file);
      res.writeHead(200, { 'content-type': mime[path.extname(file)] || 'application/octet-stream' }).end(content);
    } catch {
      res.writeHead(404).end();
    }
  });
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });
  let browser;
  try {
    browser = await chromium.launch({
      ...(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}),
      args: ['--disable-dev-shm-usage']
    });
    const context = await browser.newContext({ viewport: { width: 1140, height: 800 }, hasTouch: true });
    const base = 'http://127.0.0.1:' + server.address().port;
    // Keep the smoke test isolated; game scripts and assets are served from the checkout.
    await context.route('**/*', route =>
      route.request().url().startsWith(base + '/') ? route.continue() : route.abort());
    await context.addInitScript(() => {
      let value = 88;
      Math.random = () => {
        value = (Math.imul(1664525, value) + 1013904223) >>> 0;
        return value / 4294967296;
      };
    });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(base + '/', { waitUntil: 'load', timeout: 30000 });
    await page.locator('#world-buttons button').first().click();
    await page.locator('#dungeon-buttons button').first().click();
    const start = page.locator('#start-dungeon-btn');
    const snapshot = () => page.evaluate(() => {
      const state = window.getGameStateSnapshot();
      return { x: state.player.x, y: state.player.y, hp: state.player.hp, exp: state.player.exp };
    });
    const move = async () => {
      const previous = await snapshot();
      for (const key of ['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp']) {
        await page.keyboard.press(key);
        await page.waitForTimeout(150);
        const next = await snapshot();
        if (next.x !== previous.x || next.y !== previous.y) return;
      }
      assert.fail('No direction produced an actual coordinate change');
    };
    await start.click();
    await page.locator('#game-screen').waitFor({ state: 'visible' });
    await page.waitForTimeout(250);
    await move();
    await move(); // Verifies control returns after an enemy turn.
    await page.locator('#btn-back').click();
    await page.locator('#run-result-overlay').waitFor({ state: 'visible' });
    const stopped = await snapshot();
    for (const key of ['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp']) await page.keyboard.press(key);
    await page.waitForTimeout(150);
    assert.deepEqual(await snapshot(), stopped, 'Results must not mutate the finished run');
    await page.locator('#run-result-primary').click();
    await page.locator('#selection-screen').waitFor({ state: 'visible' });
    const atBase = await snapshot();
    for (const key of ['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp']) await page.keyboard.press(key);
    assert.deepEqual(await snapshot(), atBase, 'Keyboard movement at base must not affect old run');
    await page.locator('#dungeon-buttons button').first().click();
    await start.click();
    await page.waitForTimeout(250);
    await move();

    await page.setViewportSize({ width: 390, height: 844 });
    const canvas = page.locator('#game-canvas');
    const box = await canvas.boundingBox();
    assert.ok(box && box.width >= 130 && box.height >= 80 &&
              box.x + box.width / 2 >= 0 && box.x + box.width / 2 < 390 &&
              box.y + box.height / 2 >= 0 && box.y + box.height / 2 < 844,
    'A narrow touch screen must have a usable board in the viewport');
    const cdp = await context.newCDPSession(page);
    const initial = await snapshot();
    const point = { x: Math.round(box.x + box.width / 2), y: Math.round(box.y + box.height / 2) };
    for (const [dx, dy] of [[36, 0], [0, 36], [-36, 0], [0, -36]]) {
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [point] });
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: point.x + dx, y: point.y + dy }] });
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      await page.waitForTimeout(150);
      const next = await snapshot();
      if (next.x !== initial.x || next.y !== initial.y) break;
    }
    const afterSwipe = await snapshot();
    assert.ok(afterSwipe.x !== initial.x || afterSwipe.y !== initial.y, 'Touch swipes must move the player');
    await page.locator('#btn-back').click();
    await page.locator('#run-result-primary').click();
    await page.setViewportSize({ width: 1140, height: 800 });
    await page.locator('#tab-button-miniexp').click();
    const startMini = async id => {
      await page.locator('#miniexp-search').fill(id);
      await page.locator('#miniexp-list .miniexp-entry, #miniexp-list .miniexp-card > button').first().click();
      await page.locator('#miniexp-start').click();
      await page.locator('#miniexp-quit:enabled').waitFor();
      assert.ok(await page.locator('#miniexp-container').evaluate(el => el.childElementCount > 0));
    };
    await startMini('sandbox_sugoroku');
    await page.locator('#miniexp-container .sandbox-sugoroku-wrapper').waitFor();
    await page.locator('#miniexp-quit').click();
    assert.equal(await page.locator('#miniexp-container').evaluate(el => el.childElementCount), 0);
    await startMini('color_sort');
    assert.equal(await page.locator('#miniexp-container .sandbox-sugoroku-wrapper').count(), 0);
    await page.locator('#miniexp-quit').click();
    assert.deepEqual(errors, [], 'Uncaught browser errors');
    console.log('PASS: actual index.html — exploration, repeated turns, retreat, re-entry, narrow touch and MiniExp switching');
  } finally {
    await browser?.close();
    await new Promise(resolve => server.close(resolve));
  }
}

run().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
