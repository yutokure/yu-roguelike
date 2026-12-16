/* Run: CHROMIUM_PATH=/path/to/chromium node tests/minifix-4-browser.test.js */
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const http = require('node:http');
const { chromium } = require('playwright');
const root = path.resolve(__dirname, '..');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml' };

async function main(){
  const server = http.createServer(async (req, res) => {
    try {
      const file = path.resolve(root, '.' + decodeURIComponent(new URL(req.url, 'http://localhost').pathname));
      if (!file.startsWith(root + path.sep) || req.method !== 'GET') return res.writeHead(404).end();
      const data = await fs.readFile(file);
      res.writeHead(200, { 'content-type': MIME[path.extname(file)] || 'application/octet-stream' }).end(data);
    } catch {
      if (!res.headersSent) res.writeHead(404).end();
      else res.destroy();
    }
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args: ['--disable-dev-shm-usage', '--mute-audio'] });
  let count = 0;
  async function run(id, scenario, options = {}){
    if (process.argv.length > 2 && !process.argv.slice(2).includes(id)) return;
    const context = await browser.newContext({ locale: 'ja-JP', timezoneId: 'Asia/Tokyo', viewport: { width: 1366, height: 768 }, serviceWorkers: 'block', ...options });
    await context.route(/^https?:\/\//, r => new URL(r.request().url()).origin === base ? r.continue() : r.abort());
    const page = await context.newPage();
    page.setDefaultTimeout(8000);
    page.on('dialog', d => d.accept());
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    const host = page.locator('#miniexp-container');
    const btn = (name) => host.getByRole('button', { name, exact: true });
    const mounted = () => page.waitForFunction(() => !document.querySelector('#miniexp-quit').disabled);
    const start = async () => { await page.locator('#miniexp-start').click(); await mounted(); };
    const quit = () => page.locator('#miniexp-quit').click();
    const pause = () => page.locator('#miniexp-pause').click();
    const toggle = async () => { await pause(); await pause(); };
    async function records(){ return page.locator('#miniexp-records').innerText(); }
    function waitForRecords(pattern){
      return page.waitForFunction(({ source, flags }) =>
        new RegExp(source, flags).test(document.querySelector('#miniexp-records').innerText),
      { source: pattern.source, flags: pattern.flags });
    }
    try {
      await page.goto(base + '/index.html');
      await page.locator('#tab-button-miniexp').click();
      await page.waitForFunction(() => window.MINIEXP_MANIFEST?.length && document.querySelector('#miniexp-list').children.length);
      await page.evaluate(id => {
        const i = MINIEXP_MANIFEST.findIndex(d => d.id === id);
        document.querySelector('#miniexp-list').children[i].querySelector('button:not(.miniexp-favorite-btn)').click();
      }, id);
      await scenario({ page, host, btn, start, quit, pause, toggle, records, waitForRecords });
      assert.deepEqual(errors, [], `${id}: unexpected page errors`);
      console.log(`PASS ${id}`);
      count++;
    } finally {
      await context.close();
    }
  }

  try {
    await run('exceler', async ({ page, start, host, btn, toggle, records }) => {
      await start();
      const formula = host.locator('input[placeholder*="SUM"]');
      async function exportXlsx(){
        const download = page.waitForEvent('download');
        await btn('エクスポート').click();
        const file = await (await download).path();
        assert.equal((await fs.readFile(file)).subarray(0, 4).toString('hex'), '504b0304');
        return file;
      }
      await exportXlsx(); // Empty workbook.
      assert.equal(await host.locator('[data-ref]').count(), 4800);
      await toggle();
      await toggle();
      assert.equal(await host.locator('[data-ref]').count(), 4800);
      assert.match(await records(), /\+20\b/); // open 8 + export 12, no additional launch rewards
      await formula.fill('=2+3*4');
      await formula.press('Enter');
      assert.equal(await host.locator('[data-ref=A1]').innerText(), '14');
      const path = await exportXlsx();
      const file = { name: 'roundtrip.xlsx', mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', buffer: await fs.readFile(path) };
      await btn('新規').click();
      assert.equal(await host.locator('[data-ref=A1]').innerText(), '');
      const chooser = page.waitForEvent('filechooser');
      await btn('インポート').click();
      await (await chooser).setFiles(file);
      await host.locator('[data-ref=A1]').getByText('14', { exact: true }).waitFor();
      assert.equal(await formula.inputValue(), '=2+3*4');
    });

    await run('blockcode', async ({ start, host, btn }) => {
      await start();
      await btn('実行').click();
      await host.getByText(/実行が完了/).first().waitFor();
      assert.equal(await btn('実行').isEnabled(), true);
      const program = { name: 'Regression', variables: [{ name: 'score', type: 'number', initialValue: 2 }], blocks: [
        { defId: 'whenGameStarts', child: [
          { defId: 'changeVariable', inputs: { variable: 'score', delta: 'Math.floor(5.8) + score * 2' } },
          { defId: 'ifCondition', inputs: { condition: 'score === 11' }, child: [
            { defId: 'logMessage', inputs: { message: 'REGRESSION_OK' } }
          ] }
        ] }
      ] };
      await btn('共有コード').click();
      await host.locator('textarea:not([readonly])').fill(JSON.stringify(program));
      await btn('読み込む').click();
      const close = btn('閉じる');
      if (await close.isVisible()) await close.click();
      await btn('実行').click();
      await host.getByText(/REGRESSION_OK/).last().waitFor();
      await host.getByText(/実行が完了/).last().waitFor();
      assert.equal(await btn('実行').isEnabled(), true);
    });

    await run('paint', async ({ page, start, quit, host, btn }) => {
      await start();
      const canvas = host.locator('canvas').first();
      await btn('🪣 塗りつぶし').click();
      const pixel = () => canvas.evaluate(el => [...el.getContext('2d').getImageData(480, 270, 1, 1).data]);
      const original = await pixel();
      // The decision to Close is made inside the paint action's input event, before the deferred encode.
      await canvas.evaluate(el => el.addEventListener('pointerdown', () => document.querySelector('#miniexp-quit').click(), { once: true }));
      await canvas.click({ position: { x: 42, y: 42 } });
      await start();
      await page.waitForFunction(() => document.querySelector('#miniexp-container canvas').getContext('2d').getImageData(480, 270, 1, 1).data[0] < 100);
      assert.notDeepEqual(await pixel(), original);
      await quit();
    });

    await run('diagram_maker', async ({ page, start, host, btn }) => {
      await start();
      await btn('四角').click();
      await host.locator('svg').first().click({ position: { x: 125, y: 120 } });
      const box = host.locator('textarea');
      const nodes = host.locator('[data-kind=node]');
      await box.fill('abc');
      await box.press('Home');
      await box.press('Delete');
      assert.equal(await nodes.count(), 1);
      assert.equal(await box.inputValue(), 'bc');
      await btn('選択').click();
      await page.keyboard.press('Delete');
      assert.equal(await nodes.count(), 0);
      await page.keyboard.press('Control+z');
      assert.equal(await nodes.count(), 1);
    });

    await run('timer', async ({ page, start, host, btn, records, waitForRecords }) => {
      await start();
      const inputs = host.locator('input[type=number]');
      await inputs.nth(1).fill('0');
      assert.equal(await inputs.nth(1).inputValue(), '0');
      await btn('開始').click();
      assert.match(await host.innerText(), /時間を設定/);
      await inputs.nth(2).fill('1');
      await btn('開始').click();
      await host.getByText('完了！お疲れさまでした', { exact: true }).waitFor();
      await waitForRecords(/\+7\b/);
    });

    await run('login_bonus', async ({ page, start, host, btn, records, waitForRecords }) => {
      await page.clock.setFixedTime(new Date('2026-12-16T08:00:00Z'));
      await start();
      await page.clock.setFixedTime(new Date('2026-12-17T08:00:00Z'));
      await btn('今日のボーナスを受け取る').click();
      assert.match(await host.innerText(), /2026年12月17日.*ボーナスを受け取りました/);
      await waitForRecords(/\+2,?000\b/);
      assert.equal(await btn('今日のボーナスを受け取る').isDisabled(), true);
      assert.doesNotMatch(await host.innerText(), /\{amount\}/);
    });

    await run('calc_combo', async ({ page, start, host }) => {
      await start();
      const result = await page.evaluate(() => {
        const root = document.querySelector('#miniexp-container');
        const input = root.querySelector('input');
        const pause = document.querySelector('#miniexp-pause');
        const question = () => root.innerText.match(/(\d+) ([+\-×÷]) (\d+) = \?/);
        const [, a, op, b] = question();
        input.value = String({ '+': +a + +b, '-': a - b, '×': a * b, '÷': a / b }[op]);
        root.querySelector('form').requestSubmit();
        pause.click();
        pause.click();
        input.value = '93';
        return question()[0];
      });
      await page.waitForTimeout(700);
      assert.match(await host.locator('input').inputValue(), /^93$/);
      assert.ok((await host.innerText()).includes(result));
    });

    await run('math_lab', async ({ page, start, host, btn }) => {
      await start();
      const input = host.locator('input[placeholder*="f(x)"]');
      const moves = () => page.evaluate(() => window.graphMoves);
      await host.locator('canvas').evaluate(c => {
        const ctx = c.getContext('2d');
        const move = ctx.moveTo;
        ctx.moveTo = function(...args){
          if (this.strokeStyle === '#38bdf8') window.graphMoves++;
          return move.apply(this, args);
        };
      });
      for (const [expr, expected] of [['1/x', 2], ['x^2', 1], ['abs(x)', 1]]){
        await page.evaluate(() => { window.graphMoves = 0; });
        await input.fill(expr);
        await btn('グラフ描画').click();
        assert.equal(await moves(), expected, expr);
      }
    });

    await run('tester', async ({ page, start, host, btn, records, waitForRecords }) => {
      await start();
      await btn('CPUベンチマーク').click();
      await page.evaluate(() => {
        const button = [...document.querySelectorAll('#miniexp-container button')].find(el => el.innerText.includes('計測スタート'));
        button.click();
        document.querySelector('#miniexp-quit').click();
      });
      await page.waitForTimeout(150);
      assert.equal(await host.evaluate(el => el.childElementCount), 0);
      assert.match(await records(), /通算獲得EXP\s*0/);
    });

    await run('aim', async ({ page, start, host, pause, quit, records, waitForRecords }) => {
      await page.evaluate(() => {
        const ctx = CanvasRenderingContext2D.prototype;
        const arc = ctx.arc;
        const clear = ctx.clearRect;
        const text = ctx.fillText;
        ctx.arc = function(x, y, r, ...other){
          if (r >= 14 && this.canvas.closest('#miniexp-container')) this.canvas.targets.push([x, y]);
          return arc.call(this, x, y, r, ...other);
        };
        ctx.clearRect = function(...args){
          this.canvas.targets = [];
          this.canvas.labels = [];
          return clear.apply(this, args);
        };
        ctx.fillText = function(label, ...args){
          this.canvas.labels?.push(label);
          return text.call(this, label, ...args);
        };
        const native = window.requestAnimationFrame;
        const queue = [];
        window.requestAnimationFrame = fn => {
          if (fn.name !== 'loop' || !String(fn).includes('0.033')) return native(fn);
          queue.push(fn);
          return 100000;
        };
        window.advanceAim = () => {
          for (let i = 1; i <= 1850 && queue.length; i++) queue.shift()(i * 33);
        };
        // Keep reproducible targets on screen for the time-up assertion.
        Math.random = () => 0.001;
      });
      await start();
      const c = host.locator('canvas');
      const target = () => c.evaluate(el => {
        el.scrollIntoView({ block: 'center', inline: 'center' });
        const [x, y] = el.targets[0];
        const r = el.getBoundingClientRect();
        return [r.x + x * r.width / el.width, r.y + y * r.height / el.height];
      });
      await pause();
      await page.touchscreen.tap(...await target());
      assert.match(await records(), /通算獲得EXP\s*0/);
      await pause();
      await page.touchscreen.tap(...await target());
      await waitForRecords(/\+3\b/);
      await page.evaluate(() => window.advanceAim());
      assert.ok((await c.evaluate(el => el.labels)).some(label => /タイムアップ/.test(label)));
      await page.mouse.click(...await target());
      await page.touchscreen.tap(...await target());
      await quit();
      assert.match(await records(), /ベストスコア\s*10[\s\S]*\+3\b/);
    }, { hasTouch: true });
    await run('music_player', async ({ page, start, host, toggle, records }) => {
      // One second of mono PCM silence; an app import with no host file dependencies.
      const data = Buffer.alloc(16044);
      data.write('RIFF'); data.writeUInt32LE(data.length - 8, 4); data.write('WAVEfmt ', 8);
      data.writeUInt32LE(16, 16); data.writeUInt16LE(1, 20); data.writeUInt16LE(1, 22);
      data.writeUInt32LE(8000, 24); data.writeUInt32LE(16000, 28);
      data.writeUInt16LE(2, 32); data.writeUInt16LE(16, 34);
      data.write('data', 36); data.writeUInt32LE(data.length - 44, 40);
      await start();
      await host.locator('input[type=file]').setInputFiles({ name: 'silence.wav', mimeType: 'audio/wav', buffer: data });
      const seek = host.locator('input[type=range]').first();
      await page.waitForFunction(() => +document.querySelector('#miniexp-container input[type=range]').max === 1);
      await seek.press('End');
      assert.equal(await seek.inputValue(), '1');
      const play = () => host.getByRole('button', { name: '▶', exact: true }).last().click();
      await play();
      await page.waitForFunction(() => document.querySelector('#miniexp-records').innerText.includes('+20'));
      await toggle();
      await play();
      await page.waitForFunction(() => /\+(30|40)\b/.test(document.querySelector('#miniexp-records').innerText));
      assert.match(await records(), /\+30\b/);
    });

    await run('video_player', async ({ page, start, host, pause, records, waitForRecords }) => {
      // Tiny, silent 96×48 VP8 clip generated for this regression.
      const buffer = Buffer.from('GkXfo59ChoEBQveBAULygQRC84EIQoKEd2VibUKHgQJChYECGFOAZwEAAAAAAAKtEU2bdLpNu4tTq4QVSalmU6yBoU27i1OrhBZUrmtTrIHWTbuMU6uEElTDZ1OsggEjTbuMU6uEHFO7a1OsggKX7AEAAAAAAABZAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAVSalmsCrXsYMPQkBNgIxMYXZmNjEuNy4xMDNXQYxMYXZmNjEuNy4xMDNEiYhAj0AAAAAAABZUrmvIrgEAAAAAAAA/14EBc8WInFMf+1Ie/2GcgQAitZyDdW5kiIEAhoVWX1ZQOIOBASPjg4QHc1lA4JCwgWC6gTCagQJVsIRVuYEBElTDZ/tzc59jwIBnyJlFo4dFTkNPREVSRIeMTGF2ZjYxLjcuMTAzc3PWY8CLY8WInFMf+1Ie/2FnyKFFo4dFTkNPREVSRIeUTGF2YzYxLjE5LjEwMSBsaWJ2cHhnyKFFo4hEVVJBVElPTkSHkzAwOjAwOjAxLjAwMDAwMDAwMAAfQ7Z1QO7ngQCjwYEAAIBwAwCdASpgADAAAEcIhYWIhYSIAgICdaoCBrmBcgsWLFixYpgA/v+N5P/9tA//bQP/20D/7aB/jebzWrEAo5aBAH0A0QEABRCsABgAGFgv9AAIhIAAo5aBAPoA0QEABRCsABgAGFgv9AAIhIAAo5aBAXcA0QEABRCsABgAGFgv9AAIhIAAo5aBAfQA0QEABRCsABgAGFgv9AAIhIAAo5aBAnEA0QEABRCsABgAGFgv9AAIhIAAo5aBAu4A0QEABRCsABgAGFgv9AAIhIAAo5aBA2sA0QEABRAQFGAAYWC/0AAiEgAAHFO7a5G7j7OBALeK94EB8YIBo/CBAw==', 'base64');
      await start();
      await host.locator('input[type=file]').setInputFiles({ name: 'demo.webm', mimeType: 'video/webm', buffer });
      const video = host.locator('video');
      await page.waitForFunction(() => document.querySelector('#miniexp-container video').readyState >= 1);
      const url = await video.evaluate(el => { el.currentTime = 0.2; return el.src; });
      await pause();
      await pause();
      assert.equal(await video.evaluate(el => el.src), url);
      assert.ok((await video.evaluate(el => el.currentTime)) >= 0.19);
      await video.evaluate(el => el.play());
      await page.waitForFunction(() => document.querySelector('#miniexp-container video').ended);
      await waitForRecords(/\+14\b/);
    });

    await run('clock_hub', async ({ page, start, host, btn }) => {
      await start();
      await page.evaluate(() => {
        window.clockMutations = 0;
        new MutationObserver(entries => { window.clockMutations += entries.length; })
          .observe(document.querySelector('#miniexp-container'), { childList: true, attributes: true, characterData: true, subtree: true });
      });
      await page.waitForTimeout(1100);
      assert.ok((await page.evaluate(() => window.clockMutations)) < 45, 'hidden clock panels should not update during the digital view');
      await btn('詳細').click();
      await btn('残り時間').click();
      assert.match(await host.innerText(), /次の秒/);
      assert.match(await host.innerText(), /(?:ms|ミリ秒)/);
      await btn('カレンダー').click();
      assert.match(await host.innerText(), /本日:/);
      await btn('アナログ時計').click();
      assert.equal(await host.locator('canvas').isVisible(), true);
    });

    await run('pomodoro', async ({ page, start, host, btn, records, waitForRecords }) => {
      await page.evaluate(() => {
        const native = window.setInterval;
        window.pomodoroPhases = [];
        window.setInterval = (fn, ms, ...args) => {
          if (ms === 1000 && String(fn).includes('runtimeState.remainingSec')) window.pomodoroPhases.push(fn);
          return native(fn, ms, ...args);
        };
      });
      await start();
      await btn('▶ 開始').click();
      const phase = (n) => page.evaluate(n => { const fn = window.pomodoroPhases.at(-1); for (let i = 0; i < n; i++) fn(); }, n);
      await phase(1500);
      await phase(300);
      if (await btn('▶ 開始').isVisible()) await btn('▶ 開始').click();
      await phase(1500);
      assert.match(await host.innerText(), /連続集中\s*2 回/);
      await waitForRecords(/\+117\b/);
    });

    await run('wording', async ({ page, start, host, toggle, records }) => {
      let prompts = 0;
      page.on('dialog', d => { if (d.type() === 'prompt') prompts++; });
      await start();
      await host.locator('[contenteditable=true]').press('Control+Shift+s');
      assert.equal(prompts, 1);
      const before = await records();
      await toggle();
      assert.equal(await records(), before);
    });

    await run('stopwatch', async ({ page, start, host, btn }) => {
      await start();
      await btn('スタート').click();
      await btn('ラップ').evaluate(el => { for (let i = 0; i < 62; i++) el.click(); });
      assert.match(await host.innerText(), /ラップ 62[\s\S]+ラップ 61/);
    });

    await run('calculator', async ({ page, start, host, btn, waitForRecords }) => {
      await start();
      await btn('プログラマー').click();
      await btn('30進 (基数30)').click();
      await page.keyboard.press('r');
      assert.match(await host.innerText(), /プログラマーモード/);
      await waitForRecords(/\+1\b/);
    });

    assert.ok(count > 0, 'No matching scenario');
  } finally {
    await browser.close();
    await new Promise(resolve => server.close(resolve));
  }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
