/* CHROMIUM_PATH=/path/to/chromium node tests/minifix-5-browser.js */
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const http = require('node:http');
const path = require('node:path');
const { chromium } = require('playwright');

const idList = [
  'dodge_race','pseudo3d_race','bowling_duel','topdown_race','falling_shooter',
  'bubble_shooter','jewel_loop','virus_buster','sichuan','piano_tiles','taiko_drum',
  'river_crossing','whack_a_mole','xp_crane','steady_wire','flappy_bird','dino_runner',
  'floor_descent','forced_scroll_jump',
];
const root = path.resolve(__dirname, '..');
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json' };

async function run() {
  const server = http.createServer(async (req, res) => {
    try {
      const file = path.resolve(root, '.' + decodeURIComponent(new URL(req.url, 'http://localhost').pathname));
      if (!file.startsWith(root + path.sep) || req.method !== 'GET'){
        res.writeHead(404).end();
        return;
      }
      const content = await fs.readFile(file);
      res.writeHead(200, { 'content-type': mime[path.extname(file)] || 'application/octet-stream' }).end(content);
    } catch {
      res.writeHead(404).end();
    }
  });
  await new Promise((resolve,reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });

  let browser;
  try{
    browser = await chromium.launch({
      ...(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}),
      args: ['--disable-dev-shm-usage', '--mute-audio'],
    });
    const base = 'http://127.0.0.1:' + server.address().port;
    const context = await browser.newContext({ viewport: { width: 1366, height: 768 }, locale: 'ja-JP', serviceWorkers: 'block' });
    await context.route('**/*', route => route.request().url().startsWith(base + '/') ? route.continue() : route.abort());
    await context.addInitScript(() => {
      // Canvas-only games have no DOM signal for game over. Observe the frame that draws it,
      // instead of assuming the simulation clock advances at wall-clock speed on every runner.
      window.miniEndedCanvases = new WeakSet();
      const proto = CanvasRenderingContext2D.prototype;
      const { clearRect, fillText } = proto;
      proto.clearRect = function (...args) {
        if (args[0] === 0 && args[1] === 0) window.miniEndedCanvases.delete(this.canvas);
        return clearRect.apply(this, args);
      };
      proto.fillText = function (...args) {
        if (/game\s*over|ゲームオーバー/i.test(String(args[0]))) window.miniEndedCanvases.add(this.canvas);
        return fillText.apply(this, args);
      };
    });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.goto(base + '/index.html');
    await page.locator('#tab-button-miniexp').click();
    await page.locator('#miniexp-difficulty').selectOption('NORMAL');

    const pause = page.locator('#miniexp-pause');
    const quit = page.locator('#miniexp-quit');
    const host = page.locator('#miniexp-container');
    const balance = () => page.evaluate(() => window.getMiniExpBalance());
    const pressMany = async (key,count) => { for(let i=0;i<count;i++) await page.keyboard.press(key); };

    const waitForResult = () => page.waitForFunction(() => {
      const canvas = document.querySelector('#miniexp-container canvas');
      return canvas && window.miniEndedCanvases.has(canvas);
    }, null, { timeout: 20000 });
    const waitForRetry = () => page.waitForFunction(() => {
      const canvas = document.querySelector('#miniexp-container canvas');
      return canvas && !window.miniEndedCanvases.has(canvas);
    }, null, { timeout: 5000 });
    for (const id of process.env.MINIFIX_5_IDS ? process.env.MINIFIX_5_IDS.split(',') : idList){
      await page.locator('#miniexp-search').fill(id);
      await page.locator('#miniexp-list .miniexp-card > button, #miniexp-list .miniexp-entry').first().click();
      await page.locator('#miniexp-start').click();
      await page.locator('#miniexp-quit:enabled').waitFor();
      if (id === 'river_crossing'){
        const before = await balance();
        await pause.click();
        await pressMany('ArrowUp',9);
        assert.equal(await balance(), before, id);
        await pause.click();
      } else if (id === 'virus_buster'){
        const before = await balance();
        await pause.click();
        // Check real event dispatch without the HTML button's native Space activation.
        await page.locator('#miniexp-search').evaluate(e => e.blur());
        await page.evaluate(() => document.activeElement?.blur());
        await pressMany('Space',6);
        assert.equal(await balance(), before, id);
        await pause.click();
        await page.evaluate(() => document.activeElement?.blur());
        await pressMany('Space',12);
        assert.ok(await balance() > before, 'Hard drop awards again after resume');
      } else if (id === 'topdown_race'){
        await page.waitForTimeout(3900);
        await pause.click();
        await pause.click();
        await page.keyboard.down('ArrowUp');
        try {
          await page.waitForFunction(() => /SPEED\s*[1-9]/.test(document.getElementById('miniexp-container').innerText), { polling: 'raf' });
        } finally {
          await page.keyboard.up('ArrowUp');
        }
      } else if (id === 'jewel_loop'){
        const canvas = host.locator('canvas');
        const frame = () => canvas.evaluate(c => c.toDataURL());
        await pause.click();
        const frozen = await frame();
        await page.waitForTimeout(120);
        assert.equal(await frame(), frozen);
        await pause.click();
        await page.waitForFunction(previous => document.querySelector('#miniexp-container canvas').toDataURL() !== previous, frozen);
      } else if (id === 'taiko_drum'){
        await host.locator('button').first().click();
        // Wait for chart movement, then compare both visible stats and canvas over the stop.
        await page.waitForTimeout(2450);
        await pause.click();
        const frozen = await host.innerText();
        await pressMany('f',4);
        await page.waitForTimeout(400);
        assert.equal(await host.innerText(), frozen);
        await pause.click();
        await page.waitForFunction(previous => document.getElementById('miniexp-container').innerText !== previous, frozen);
      } else if (id === 'piano_tiles'){
        await pause.click();
        const frozen = await host.locator('canvas').evaluate(c => c.toDataURL());
        await pressMany('d',4);
        await page.waitForTimeout(300);
        assert.equal(await host.locator('canvas').evaluate(c => c.toDataURL()), frozen);
        await pause.click();
        await page.waitForFunction(previous => document.querySelector('#miniexp-container canvas').toDataURL() !== previous, frozen);
      } else if (id === 'floor_descent'){
        const canvas = host.locator('canvas');
        await page.keyboard.down('ArrowRight');
        try {
          await waitForResult();
        } finally {
          await page.keyboard.up('ArrowRight');
        }
        const before = await balance();
        const stopped = await canvas.evaluate(c=>c.toDataURL());
        await pause.click();
        await page.evaluate(() => document.activeElement?.blur());
        await page.keyboard.press('Space');
        await page.keyboard.down('ArrowRight');
        await page.waitForTimeout(900);
        await page.keyboard.up('ArrowRight');
        assert.equal(await balance(),before);
        assert.ok(await canvas.evaluate(c=>c.toDataURL()) === stopped, 'Game over remains fixed while paused and retry is pressed');
        await pause.click();
        await page.evaluate(() => document.activeElement?.blur());
        await page.keyboard.press('Space');
        await waitForRetry();
      } else if (['flappy_bird','dino_runner','forced_scroll_jump'].includes(id)){
        const canvas = host.locator('canvas');
        const read = () => canvas.evaluate(c => c.toDataURL());
        await waitForResult();
        const endedFrame = await read();
        await pause.click();
        await page.evaluate(() => document.activeElement?.blur());
        await page.keyboard.press('Space');
        await page.keyboard.press('Enter');
        await page.waitForTimeout(260);
        assert.ok(await read() === endedFrame, id + ' does not retry from game over until resumed');
        await pause.click();
        await page.evaluate(() => document.activeElement?.blur());
        await page.keyboard.press('Space');
        await waitForRetry();
      } else {
        await pause.click();
        await pause.click();
      }
      await quit.click();
      assert.equal(await host.locator(':scope > *').count(),0,id);
      console.log('Host OK:', id);
    }
    assert.deepEqual(errors, []);
  } finally{
    if (browser) await browser.close();
    await new Promise(resolve => server.close(resolve));
  }
}
run().catch(err => { console.error(err); process.exitCode = 1; });
