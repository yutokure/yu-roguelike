/* Run with CHROMIUM_PATH=/path/to/chromium node tests/mathlab-symbolic.browser.js */
const assert = require('node:assert/strict');
const { readFile } = require('node:fs/promises');
const http = require('node:http');
const path = require('node:path');
const { test } = require('node:test');
const { chromium } = require('playwright');
const { checkCalculus } = require('./mathlab-symbolic-cases');

const root = path.resolve(__dirname, '..');
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml' };

test('Math Lab calculus through the MiniExp worksheet in Chromium', async () => {
  const server = http.createServer(async (req, res) => {
    try {
      const file = path.resolve(root, '.' + decodeURIComponent(new URL(req.url, 'http://localhost').pathname));
      if (req.method !== 'GET' || !file.startsWith(root + path.sep)) return res.writeHead(404).end();
      const data = await readFile(file);
      res.writeHead(200, { 'content-type': mime[path.extname(file)] || 'application/octet-stream' }).end(data);
    } catch {
      res.writeHead(404).end();
    }
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const origin = `http://127.0.0.1:${server.address().port}`;
  let browser;
  try {
    browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined,
      args: ['--disable-dev-shm-usage', '--mute-audio'] });
    const context = await browser.newContext({ locale: 'ja-JP', viewport: { width: 1366, height: 768 }, serviceWorkers: 'block' });
    await context.route(/^https?:\/\//, route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
    const page = await context.newPage();
    page.setDefaultTimeout(8000);
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(origin + '/index.html');
    await page.locator('#tab-button-miniexp').click();
    await page.waitForFunction(() => window.MINIEXP_MANIFEST?.length && document.querySelector('#miniexp-list').children.length);
    await page.evaluate(() => {
      const index = MINIEXP_MANIFEST.findIndex(game => game.id === 'math_lab');
      document.querySelector('#miniexp-list').children[index].querySelector('button:not(.miniexp-favorite-btn)').click();
    });
    await page.locator('#miniexp-start').click();
    await page.waitForFunction(() => window.math && document.querySelector('.math-lab-root textarea')
      && !document.querySelector('.math-lab-root').textContent.includes('数学エンジンを読み込んでいます…'));
    const lab = page.locator('.math-lab-root');
    await checkCalculus(async expr => {
      const input = lab.locator('textarea:visible').first();
      await input.fill(expr);
      await input.press('Shift+Enter');
      return lab.locator('[data-raw-value]').evaluateAll(nodes => nodes.map(node => node.dataset.rawValue));
    }, () => lab.getByText('度', { exact: true }).click());
    await page.locator('#miniexp-quit').click();
    assert.deepEqual(errors, []);
  } finally {
    await browser?.close();
    await new Promise(resolve => server.close(resolve));
  }
});
