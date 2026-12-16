/* Run: CHROMIUM_PATH=/path/to/chromium node tests/mathlab-ui.browser.js */
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const http = require('node:http');
const path = require('node:path');
const { chromium } = require('playwright');

const root = path.resolve(__dirname, '..');
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2' };

async function main() {
  const server = http.createServer(async (req, res) => {
    try {
      const file = path.resolve(root, '.' + decodeURIComponent(new URL(req.url, 'http://localhost').pathname));
      if (!file.startsWith(root + path.sep) || req.method !== 'GET') return res.writeHead(404).end();
      res.writeHead(200, { 'content-type': mime[path.extname(file)] || 'application/octet-stream' })
        .end(await fs.readFile(file));
    } catch {
      if (!res.headersSent) res.writeHead(404).end();
      else res.destroy();
    }
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  let browser;
  try {
    browser = await chromium.launch({
      executablePath: process.env.CHROMIUM_PATH || undefined,
      args: ['--disable-dev-shm-usage', '--mute-audio']
    });
    for (const [width, height] of [[360, 800], [390, 844], [1366, 768]]) {
      const mobile = width < 500;
      const context = await browser.newContext({
        viewport: { width, height }, isMobile: mobile, hasTouch: mobile,
        locale: 'ja-JP', serviceWorkers: 'block'
      });
      try {
        await context.route(/^https?:\/\//, route => new URL(route.request().url()).origin === base ? route.continue() : route.abort());
        const page = await context.newPage();
        page.setDefaultTimeout(8000);
        const errors = [];
        page.on('pageerror', err => errors.push(err.message));
        const activate = el => mobile ? el.tap() : el.click();
        await page.goto(base + '/index.html');
        await activate(page.locator('#tab-button-miniexp'));
        await page.locator('#miniexp-search').fill('数学ラボ');
        await activate(page.locator('#miniexp-list .miniexp-card').filter({ hasText: '数学ラボ' })
          .locator('button:not(.miniexp-favorite-btn)'));
        await activate(page.locator('#miniexp-start'));
        const lab = page.locator('.math-lab-root');
        const named = (role, name) => lab.getByRole(role, { name, exact: true });
        const button = name => named('button', name);
        const input = named('textbox', '計算式');
        const readResult = () => lab.locator('.math-lab-formula[data-raw-value]')
          .evaluateAll(els => els.map(el => el.dataset.rawValue).filter(Boolean));
        const calc = async expr => {
          await input.fill(expr);
          await input.press('Shift+Enter');
        };
        await page.waitForFunction(() => document.activeElement?.getAttribute('aria-label') === '計算式' &&
          /初期化/.test(document.querySelector('.math-lab-toolbar [role="status"]')?.textContent));
        const layout = await input.evaluate(el => {
          const r = el.getBoundingClientRect();
          const stage = el.closest('.miniexp-stage');
          const footer = document.querySelector('#player-summary .player-status-card')?.getBoundingClientRect();
          return {
            usable: document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2) === el &&
              r.top >= 0 && r.bottom <= Math.min(window.innerHeight, footer?.top ?? window.innerHeight),
            stage: [stage.clientWidth, stage.scrollWidth],
            desktop: getComputedStyle(el.closest('.math-lab-workspace')).gridTemplateColumns.split(' ').length === 2
          };
        });
        assert.ok(layout.usable, `${width}: start focus must be visible above the fixed status card`);
        assert.deepEqual(layout.stage, [layout.stage[0], layout.stage[0]], `${width}: worksheet must fit its stage`);
        assert.equal(layout.desktop, !mobile);
        assert.equal(await button('ラジアン').getAttribute('aria-pressed'), 'true');
        await button('ラジアン').focus();
        await page.keyboard.press('Tab');
        await page.keyboard.press('Space');
        assert.equal(await button('度').getAttribute('aria-pressed'), 'true');
        assert.equal(await button('ラジアン').getAttribute('aria-pressed'), 'false');
        await page.keyboard.press('Enter');
        await named('spinbutton', 'グラフの最小 x').waitFor();
        await named('spinbutton', 'グラフの最大 x').waitFor();
        await named('img', '関数 f(x) のグラフ').waitFor();

        await lab.locator('a').first().getAttribute('href').then(href =>
          assert.match(href, /manual\/minigames\/game-math-lab\.html$/));
        await input.fill('sqrt(9)');
        await input.press('Shift+Enter');
        assert.ok((await readResult()).includes('3'));
        const count = await lab.locator('.math-lab-history').evaluate(el => el.childElementCount);
        // A held key or an IME input must not create new history entries or rewards.
        await input.dispatchEvent('keydown', { key: 'Enter', code: 'Enter', shiftKey: true, repeat: true });
        await input.dispatchEvent('keydown', { key: 'Enter', code: 'Enter', shiftKey: true, isComposing: true });
        assert.equal(await lab.locator('.math-lab-history').evaluate(el => el.childElementCount), count);
        await activate(button('数学記号'));
        assert.equal(await button('数学記号').getAttribute('aria-pressed'), 'true');
        assert.equal(await input.inputValue(), '√(9)');
        await activate(button('関数表記'));
        await activate(button('小数'));
        assert.equal(await button('小数').getAttribute('aria-pressed'), 'true');

        // Close the fixed host status panel only after exercising the initial-focus check.
        await activate(page.locator('#player-summary-toggle'));
        await named('combobox', '単位変換テンプレート').selectOption('70 kg to lb');
        await input.fill('');
        await activate(button('挿入'));
        assert.equal(await input.inputValue(), '70 kg to lb');
        await input.press('Shift+Enter');
        assert.ok((await readResult()).some(text => text.includes('lb')));
        await activate(lab.getByRole('button', { name: /定数・単位/ }));
        for (const [label, expression, suffix] of [
          ['c', 'speedOfLight', 'm / s'],
          ['G', 'gravitationConstant', 'm^3 / (kg s^2)'],
          ['ℏ', 'reducedPlanckConstant', 'J s']
        ]) {
          await input.fill('');
          await activate(button(label));
          assert.equal(await input.inputValue(), expression);
          await input.press('Shift+Enter');
          assert.ok((await readResult()).some(text => text.endsWith(suffix)), label);
        }
        await calc('1/3 + 1/6');
        assert.ok((await readResult()).some(text => text === '0.5' || text === '1/2'));
        await named('textbox', 'グラフの式 f(x)').fill('x^2');
        await activate(button('グラフ描画'));

        if (!mobile) {
          await page.locator('#language-select').selectOption('fr');
          await named('button', 'Degrés').waitFor();
          const help = await named('link', 'Aide').getAttribute('href');
          assert.match(help, /manual\/minigames\/game-math-lab-fr\.html$/);
          const guide = await page.request.get(help);
          assert.ok(guide.ok());
          assert.match(await guide.text(), /<html lang="fr">/);
          await named('spinbutton', 'Borne inférieure de x').waitFor();
          await named('button', 'Tracer').waitFor();
        }
        await activate(page.locator('#miniexp-quit'));
        assert.equal(await lab.count(), 0);
        assert.equal(await page.locator('#miniexp-start').isEnabled(), true);
        assert.deepEqual(errors, []);
      } finally {
        await context.close();
      }
    }
    console.log('Math Lab UI: 360px, 390px and 1366px passed');
  } finally {
    if (browser) await browser.close();
    await new Promise(resolve => server.close(resolve));
  }
}
main().catch(err => { console.error(err); process.exitCode = 1; });
