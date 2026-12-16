/* Run: CHROMIUM_PATH=/path/to/chromium node tests/mathlab-stats.browser.js */
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const http = require('node:http');
const { chromium } = require('playwright');
const { cases, checkResult, precisionSteps } = require('./mathlab-stats-cases');

async function main(){
  const root = path.resolve(__dirname, '..');
  const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json' };
  const server = http.createServer(async (req, res) => {
    try {
      const file = path.resolve(root, '.' + decodeURIComponent(new URL(req.url, 'http://localhost').pathname));
      if (!file.startsWith(root + path.sep) || req.method !== 'GET') return res.writeHead(404).end();
      const data = await fs.readFile(file);
      res.writeHead(200, { 'content-type': mime[path.extname(file)] || 'application/octet-stream' }).end(data);
    } catch {
      if (!res.headersSent) res.writeHead(404).end();
      else res.destroy();
    }
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  let browser;
  try {
    browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args: ['--disable-dev-shm-usage', '--mute-audio'] });
    const context = await browser.newContext({ locale: 'ja-JP', viewport: { width: 1366, height: 768 }, serviceWorkers: 'block' });
    await context.route(/^https?:\/\//, route => new URL(route.request().url()).origin === base ? route.continue() : route.abort());
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(base + '/index.html');
    await page.locator('#tab-button-miniexp').click();
    await page.waitForFunction(() => window.MINIEXP_MANIFEST?.length && document.querySelector('#miniexp-list').children.length);
    const index = await page.evaluate(() => MINIEXP_MANIFEST.findIndex(definition => definition.id === 'math_lab'));
    assert.ok(index >= 0, 'Math Lab is listed');
    await page.locator('#miniexp-list > *').nth(index).locator('button:not(.miniexp-favorite-btn)').click();
    await page.locator('#miniexp-start').click();
    const host = page.locator('#miniexp-container');
    await host.getByText(/数学エンジンを初期化しました/).first().waitFor();
    await host.getByRole('button', { name: '小数', exact: true }).click();
    const selected = process.argv.includes('--all') ? cases : cases.filter(([, , inBrowser]) => inBrowser);
    const input = host.locator('textarea:visible').first();
    for (const [index, [expr, expected]] of selected.entries()) {
      await input.fill(expr);
      if (index === 0) await host.getByRole('button', { name: '計算 (Shift+Enter)', exact: true }).click();
      else await input.press('Shift+Enter');
      const result = await host.evaluate((el, steps) => {
        const more = [...el.querySelectorAll('button')].find(b => b.textContent === '桁を増やす');
        for (let i = 0; i < steps && more && more.style.display !== 'none'; i++) more.click();
        return [...el.querySelectorAll('[data-raw-value]')].map(result => result.dataset.rawValue);
      }, precisionSteps(expected));
      assert.equal(result.length, 2, expr);
      checkResult(expr, expected, ...result);
    }
    assert.deepEqual(errors, []);
    console.log(`Math Lab Chromium ${browser.version()}: ${selected.length} cases passed`);
  } finally {
    if (browser) await browser.close();
    await new Promise(resolve => server.close(resolve));
  }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
