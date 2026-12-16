/* CHROMIUM_PATH=/path/to/chromium node tests/minifix-6-browser.test.js
 * Requires Playwright, like core-browser-smoke.test.js. No outside requests.
 */
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const http = require('node:http');
const path = require('node:path');
const { chromium } = require('playwright');

const root = path.resolve(__dirname, '..');
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml' };
const close = (server) => new Promise(resolve => server.close(resolve));

async function run(){
  const server = http.createServer(async (req, res) => {
    try {
      const pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
      const file = path.resolve(root, '.' + (pathname === '/' ? '/index.html' : pathname));
      if (!file.startsWith(root + path.sep)) return res.writeHead(404).end();
      const content = await fs.readFile(file);
      res.writeHead(200, { 'content-type': mime[path.extname(file)] || 'application/octet-stream' }).end(content);
    } catch { res.writeHead(404).end(); }
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  let browser;
  try {
    browser = await chromium.launch({
      ...(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}),
      args: ['--disable-dev-shm-usage', '--mute-audio']
    });
    const base = 'http://127.0.0.1:' + server.address().port;
    let failures = 0;
    async function test(id, go){
      if (process.env.TEST_FILTER && !new RegExp(process.env.TEST_FILTER).test(id)) return;
      const context = await browser.newContext({ viewport: { width: 1440, height: 1080 }, locale: 'ja-JP', hasTouch: true });
      await context.route('**/*', route => route.request().url().startsWith(base + '/') ? route.continue() : route.abort());
      const page = await context.newPage();
      page.setDefaultTimeout(5000);
      const errors = [];
      page.on('pageerror', err => errors.push(err.message));
      try {
        await page.goto(base + '/');
        await page.locator('#tab-button-miniexp').click();
        const launch = async target => {
          await page.locator('#miniexp-search').fill(target);
          await page.locator('#miniexp-list .miniexp-entry, #miniexp-list .miniexp-card > button').first().click();
          await page.locator('#miniexp-start').click();
          await page.locator('#miniexp-quit:enabled').waitFor();
        };
        const box = page.locator('#miniexp-container');
        const button = (name) => box.getByRole('button', { name, exact: typeof name === 'string' }).first();
        const exp = () => page.evaluate(() => getMiniExpBalance());
        const pause = () => page.locator('#miniexp-pause').evaluate(el => el.click());
        const quit = () => page.locator('#miniexp-quit').evaluate(el => el.click());
        await go({page, launch, box, button, exp, pause, quit});
        assert.deepEqual(errors, [], id + ' uncaught browser errors');
        console.log('PASS:', id);
      } catch (error){
        console.error('FAIL:', id, error.message);
        failures++;
      } finally {
        await context.close();
      }
    }

    await test('imperial_realm #772', async ({page, launch, box, pause, quit, exp}) => {
      await page.evaluate(() => {
        const attach = window.addEventListener.bind(window);
        const detach = window.removeEventListener.bind(window);
        const clear = CanvasRenderingContext2D.prototype.clearRect;
        const request = window.requestAnimationFrame.bind(window);
        const cancel = window.cancelAnimationFrame.bind(window);
        window.rtsWatch = { keys: new Set(), frames: new Set(), detachedDraws: 0 };
        const own = () => new Error().stack.includes('imperial_realm.js');
        window.addEventListener = (event, fn, opts) => {
          if (event === 'keydown' && own()) rtsWatch.keys.add(fn);
          return attach(event, fn, opts);
        };
        window.removeEventListener = (event, fn, opts) => {
          if (event === 'keydown') rtsWatch.keys.delete(fn);
          return detach(event, fn, opts);
        };
        window.requestAnimationFrame = (cb) => {
          const id = request(t => { rtsWatch.frames.delete(id); cb(t); });
          if (own()) rtsWatch.frames.add(id);
          return id;
        };
        window.cancelAnimationFrame = id => { rtsWatch.frames.delete(id); cancel(id); };
        CanvasRenderingContext2D.prototype.clearRect = function(...args){
          if (!this.canvas.isConnected && own()) rtsWatch.detachedDraws++;
          return clear.apply(this, args);
        };
      });
      await launch('imperial_realm');
      const canvas = box.locator('canvas').first();
      await canvas.evaluate(el => {
        // The known opening's selection area and nearest food.
        const {left, top} = el.getBoundingClientRect();
        for (const [type,x,y,button] of [
          ['mousedown',140,232,0],['mousemove',270,330,0],['mouseup',270,330,0],['contextmenu',176,130,2]
        ]) el.dispatchEvent(new MouseEvent(type, { bubbles:true, clientX:left+x, clientY:top+y, button }));
      });
      assert.match(await box.innerText(), /採集を指示/);
      await pause();
      const wave = () => box.innerText().then(t => t.match(/次のウェーブ\s+(\d+)秒/)[1]);
      const before = await wave();
      await page.waitForTimeout(1300);
      assert.equal(await wave(), before);
      assert.equal(await page.evaluate(() => rtsWatch.frames.size), 0);
      await pause();
      await quit();
      const after = await exp();
      await launch('imperial_realm');
      await quit();
      await page.waitForTimeout(420);
      assert.equal(await exp(), after);
      assert.deepEqual(await page.evaluate(() => [rtsWatch.keys.size, rtsWatch.frames.size, rtsWatch.detachedDraws]), [0,0,0]);
    });

    await test('trump_games #773', async ({page, launch, box, button, exp, pause, quit}) => {
      await launch('trump_games');
      await button(/神経衰弱/).click();
      const flip = (after) => page.evaluate(action => {
        const cards = document.querySelector('.mini-trump-grid').children;
        cards[0].click();
        cards[1].click();
        document.querySelector(action).click();
      }, after);
      await flip('#miniexp-pause');
      await page.waitForTimeout(390);
      assert.equal(await exp(), 0, 'No pending pair resolves while paused');
      await pause();
      await page.waitForFunction(() => getMiniExpBalance() > 0);
      const pairExp = await exp();
      await quit();
      await launch('trump_games');
      await button(/神経衰弱/).click();
      await flip('#miniexp-quit');
      await launch('typing');
      await page.waitForTimeout(410);
      assert.equal(await exp(), pairExp, 'Exited turn cannot pay the next session');
      await quit();
      await launch('trump_games');
      await button(/神経衰弱/).click();
      await page.evaluate(() => {
        const cards = document.querySelector('.mini-trump-grid').children;
        cards[0].click();
        cards[1].click();
        [...document.querySelectorAll('#miniexp-container button')].find(b => b.textContent.includes('ハーツ')).click();
      });
      await page.waitForTimeout(420);
      assert.match(await box.locator('.mini-trump-main').innerText(), /ハーツ/);
      assert.doesNotMatch(await box.locator('.mini-trump-main').innerText(), /ペア \d+\/15/);
      assert.equal(await exp(), pairExp);
    });

    await test('memo_studio #803', async ({page, launch, button, quit}) => {
      await launch('memo_studio');
      await button('ノート').click();
      await page.locator('.memo-note-overlay textarea').fill('保存するメモ');
      await page.locator('.memo-note-save').click();
      await button('ノート').click();
      await page.locator('.memo-note-overlay textarea').fill('破棄するメモ');
      await page.evaluate(() => window.oldNoteButton = document.querySelector('.memo-note-save'));
      await quit();
      assert.equal(await page.locator('.memo-note-overlay').count(), 0);
      await launch('memo_studio');
      await page.evaluate(() => oldNoteButton.click());
      await button('ノート').click();
      assert.equal(await page.locator('.memo-note-overlay textarea').inputValue(), '保存するメモ');
      await page.waitForTimeout(1150);
      assert.equal(await page.evaluate(() => JSON.parse(localStorage.mini_memostudio_state_v1).decks[0].cards[0].note), '保存するメモ');
      await quit();
      assert.equal(await page.locator('.memo-note-overlay').count(), 0);
    });

    await test('electro_instrument #789', async ({page, launch, box, pause}) => {
      await launch('electro_instrument');
      await page.evaluate(() => {
        window.oscStarts = [];
        const start = OscillatorNode.prototype.start;
        const schedule = AudioParam.prototype.setValueAtTime;
        const values = new WeakMap();
        AudioParam.prototype.setValueAtTime = function(value, time){
          values.set(this, value);
          return schedule.call(this, value, time);
        };
        OscillatorNode.prototype.start = function(...args){
          oscStarts.push(values.get(this.frequency));
          return start.apply(this, args);
        };
      });
      const score = () => box.locator('.electro-meter .value').textContent().then(Number);
      await page.keyboard.down('a');
      assert.ok(await box.locator('[data-note="C4"].active').count());
      await page.keyboard.up('a');
      assert.equal(await box.locator('[data-note="C4"].active').count(), 0);
      const keyboardFreq = await page.evaluate(() => [...oscStarts]);
      assert.ok(keyboardFreq.some(f => f > 260 && f < 263));
      await page.evaluate(() => oscStarts.length = 0);
      await box.locator('[data-note="C4"]').click();
      assert.deepEqual(await page.evaluate(() => [...oscStarts]), keyboardFreq);
      await box.locator('[data-note="D4"]').tap();
      await page.keyboard.press('p');
      assert.ok(Math.abs(await score() - 3.6) < 1e-9);
      assert.equal(await page.locator('#miniexp-pause').innerText(), '一時停止');
      await pause();
      await page.keyboard.press('s');
      await box.locator('[data-note="D4"]').dispatchEvent('pointerdown', { button:0, pointerType:'touch' });
      assert.ok(Math.abs(await score() - 3.6) < 1e-9);
    });

    await test('typing #802', async ({page, launch, box, exp, pause, quit}) => {
      await page.clock.install();
      for (const mode of ['none','wrong','mixed','correct']){
        await launch('typing');
        const field = box.locator('input[type=text]');
        const word = await box.locator('.typing-current').textContent();
        const before = await exp();
        if (mode === 'wrong' || mode === 'mixed'){
          await field.fill('?'.repeat(word.length-1)+word.at(-1));
          await field.press('Enter');
          assert.equal(await exp(), before);
          assert.equal(await field.inputValue(), '');
        }
        let gain = 0;
        if (mode === 'mixed' || mode === 'correct'){
          await field.fill(word.slice(0,2));
          await pause();
          await page.clock.fastForward(3500);
          assert.ok(await field.isDisabled());
          await pause();
          assert.equal(await field.inputValue(), word.slice(0,2));
          await field.fill(word);
          await field.press('Enter');
          gain = Math.floor(word.length * .2 + (word.length >= 10 ? 3 : 0));
        }
        await page.clock.fastForward(61000);
        await box.locator('.typing-result-overlay.active').waitFor({state:'attached'});
        const total = await exp();
        assert.equal(total - before, gain + (mode === 'correct' ? 60 : 0));
        await pause();
        await pause();
        assert.equal(await box.locator('.typing-result-overlay.active').count(), 1);
        await quit();
      }
    });

    await test('gamble_hall #790', async ({page, launch, box, exp, pause, quit}) => {
      await page.clock.install();
      for (const mode of ['slot','dice','roulette']){
        for (const interruption of ['pause','quit']){
          await page.evaluate(() => {
            const snapshot = window.getGameStateSnapshot();
            snapshot.player.exp = 25;
            window.applyGameStateSnapshot(snapshot, { applyUI: false });
            Math.random = () => 0;
          });
          await launch('gamble_hall');
          let expected;
          let playLabel;
          if (mode === 'slot'){
            await box.getByRole('button', {name:/パチンコスロット/}).first().click();
            playLabel = 'スタート';
            expected = 110;
          } else if (mode === 'dice'){
            await box.getByRole('button', {name:/ラッキーダイス/}).first().click();
            playLabel = 'ロール';
            expected = 20; // HIGH loses on 1/1/1, even when changed to triple while spinning.
          } else {
            await box.locator('select:visible').first().selectOption('number');
            await box.locator('select:visible').nth(1).selectOption('0');
            playLabel = 'スピン';
            expected = 200;
          }
          await box.locator('input[type=number]').fill('5');
          await box.getByRole('button', {name:playLabel, exact:true}).evaluate(b => b.click());
          if (mode === 'dice') await box.locator('select:visible').selectOption('triple');
          if (interruption === 'pause'){
            await pause();
            await pause();
            assert.equal(await box.locator('.mini-gh-history-list li').count(), 1);
          } else await quit();
          await page.clock.fastForward(3300);
          assert.equal(await exp(), expected, mode + '/' + interruption);
          if (interruption === 'pause'){
            assert.equal(await box.locator('.mini-gh-history-list li').count(), 1);
            await quit();
          }
        }
      }
    });

    await test('logic_circuit #815', async ({page, launch, box}) => {
      await launch('logic_circuit');
      await box.evaluate(el => {
        const board = el.querySelector('.logic-board');
        const rect = board.getBoundingClientRect();
        const tools = [...el.querySelectorAll('button.logic-tool-button')];
        const add = (label, i) => {
          tools.find(b => b.innerText.includes(label)).click();
          board.dispatchEvent(new MouseEvent('mousedown', {bubbles:true, clientX:rect.x+120+180*(i%3), clientY:rect.y+66+90*Math.floor(i/3)}));
        };
        add('LED',0);
        add('バッファ',1);
        for(let i=2;i<=16;i++) board.dispatchEvent(new MouseEvent('mousedown', {bubbles:true, clientX:rect.x+220, clientY:rect.y+90}));
        add('トグル入力',17);
        const comps = [...el.querySelectorAll('.logic-component')];
        for(let i=1;i<comps.length;i++){
          comps[i].querySelector('.logic-port.output').click();
          comps[i-1].querySelector('.logic-port.input').click();
        }
      });
      assert.equal(await box.locator('.logic-component').count(), 18);
      await box.locator('.logic-component .logic-mini-button').first().click({force:true});
      await box.locator('.logic-led-indicator.on').waitFor({state:'attached'});
      await box.locator('.logic-step-input').focus();
      await page.keyboard.press('Backspace');
      assert.equal(await box.locator('.logic-component').count(), 18);
    });

    await test('circuit_simulator #784 #751', async ({page, launch, box, button, exp}) => {
      await launch('circuit_simulator');
      const totals = () => box.innerText().then(t => [t.match(/供給電力: ([\d.]+) W/)[1], t.match(/消費電力: ([\d.]+) W/)[1]]);
      assert.deepEqual(await totals(), ['1.19','1.19']);
      const connect = indexes => box.evaluate((el, ports) => {
        const nodes = [...el.querySelectorAll('circle[data-node-id]')];
        for (const i of ports) {
          el.querySelector('circle[data-node-id="' + nodes[i].dataset.nodeId + '"]').dispatchEvent(new MouseEvent('click', {bubbles:true}));
        }
      }, indexes);
      await button('電圧計').click();
      await connect([0,1]);
      assert.deepEqual(await totals(), ['1.19','1.19']);
      await button('電力計').click();
      await connect([0,1]);
      assert.deepEqual(await totals(), ['1.19','1.19']);
      await button('AC解析').click();
      assert.deepEqual(await totals(), ['1.19','1.19']);
      await button('ノード追加').click();
      await box.locator('svg').first().click({position:{x:50,y:50}});
      assert.equal(await exp(), 6);
    });
    await test('ten_ten pause does not commit a drag', async ({page, launch, box, exp, pause}) => {
      await page.evaluate(() => { Math.random = () => .001; });
      await launch('ten_ten');
      const board = box.locator('canvas').first();
      const pieces = box.locator('canvas').nth(1);
      for (let j = 0; j < 10; j++){
        await pieces.evaluate(e => e.scrollIntoView({ block:'center', behavior:'instant' }));
        const b = await board.boundingBox();
        const p = await pieces.boundingBox();
        await page.mouse.move(p.x+18,p.y+18);
        await page.mouse.down();
        await page.mouse.move(b.x+j*38+12,b.y+14,{steps:2});
        if (j===9) await pause();
        await page.mouse.up();
      }
      assert.equal(await exp(), 0);
      await pause();
      const b = await board.boundingBox();
      const p = await pieces.boundingBox();
      await page.mouse.move(p.x+18,p.y+18);
      await page.mouse.down();
      await page.mouse.move(b.x+9*38+12,b.y+14,{steps:2});
      await page.mouse.up();
      assert.equal(await exp(), 2);
    });

    await test('onigokko #785', async ({page, launch, box, exp, pause}) => {
      await page.clock.install();
      await launch('onigokko');
      await page.waitForFunction(() => document.querySelector('#miniexp-container').innerText.includes('鬼ごっこ開始'));
      await page.clock.runFor(1100);
      const remaining = () => box.locator('.mini-onigokko span').first().textContent()
        .then(text => Number(text.match(/([\d.]+)s/)[1]));
      await pause();
      const after = await remaining();
      const gained = await exp();
      assert.ok(after < 64.1 && gained >= 3);
      await page.clock.fastForward(3600);
      assert.equal(await remaining(), after);
      await pause();
      assert.ok(Math.abs(await remaining() - after) < 0.15);
      await page.clock.runFor(1050);
      assert.ok(await remaining() <= after - 0.9);
    });

    await test('darumasan #785', async ({page, launch, box, pause}) => {
      await page.clock.install();
      await launch('darumasan');
      await page.keyboard.down('Space');
      await page.clock.runFor(400);
      await page.keyboard.up('Space');
      await pause();
      const before = await box.innerText();
      const progress = () => box.innerText().then(value => Number(value.match(/距離 ([\d.]+)%/)[1]));
      const position = await progress();
      assert.ok(position > 0);
      await page.clock.fastForward(3000);
      assert.equal(await box.innerText(), before);
      await pause();
      assert.equal(await progress(), position);
      assert.doesNotMatch(await box.innerText(), /一時停止中/);
    });

    await test('janken and acchimuitehoi pause', async ({page, launch, button, box, exp, pause, quit}) => {
      await page.clock.install();
      await launch('janken');
      await page.evaluate(() => { Math.random = () => .4; });
      await button(/グー/).click();
      await pause();
      await page.clock.fastForward(1800);
      assert.equal(await exp(), 0);
      assert.ok(await button(/グー/).isDisabled());
      await pause();
      await page.clock.runFor(1100);
      assert.equal(await exp(), 10);
      await quit();
      await launch('acchimuitehoi');
      await button(/グー/).click();
      await pause();
      await page.clock.fastForward(2600);
      assert.equal(await exp(), 10);
      assert.ok(await box.getByRole('button', {name:/↓/}).isDisabled());
      await pause();
      await box.getByRole('button', {name:/↓/}).click();
      assert.equal(await exp(), 25);
    });

    await test('tosochu generates once before escaping', async ({page, launch, box}) => {
      await page.evaluate(() => {
        const register = window.registerMiniGame;
        window.stageGenerations = 0;
        window.registerMiniGame = def => register({...def, create(root, award, opts){
          return def.create(root, award, {...opts, dungeon: {...opts.dungeon, generateStage(...args){
            stageGenerations++;
            return opts.dungeon.generateStage(...args);
          }}});
        }});
      });
      await launch('tosochu');
      await page.waitForFunction(() => document.querySelector('#miniexp-container').innerText.includes('逃走開始'));
      assert.equal(await page.evaluate(() => stageGenerations), 1);
      assert.doesNotMatch(await box.innerText(), /逃走中スタンバイ/);
    });

    await test('populite blocks actions during both pause modes', async ({page, launch, box, exp, pause}) => {
      await launch('populite');
      const canvas = box.locator('canvas').first();
      const initial = await exp();
      await page.keyboard.press('Space');
      await canvas.dispatchEvent('pointerdown', {button:2});
      await page.keyboard.press('2');
      assert.equal(await exp(), initial);
      await page.keyboard.press('Space');
      await pause();
      await page.keyboard.press('2');
      assert.equal(await exp(), initial);
      await pause();
      await box.getByRole('button', {name:/隆起/}).click();
      assert.ok(await exp() >= initial + 6);
    });

    await test('physics_sandbox pauses the drawing loop', async ({page, launch, box, button, exp, pause}) => {
      await launch('physics_sandbox');
      await button('円').click();
      await box.locator('canvas').first().click({position:{x:120,y:100}});
      assert.equal(await exp(), 10);
      await button('開始').click();
      await page.evaluate(() => {
        window.draws = 0;
        const clear = CanvasRenderingContext2D.prototype.clearRect;
        CanvasRenderingContext2D.prototype.clearRect = function(...args){
          if (this.canvas.closest('#miniexp-container')) draws++;
          return clear.apply(this, args);
        };
      });
      await pause();
      const before = await page.evaluate(() => draws);
      await page.waitForTimeout(380);
      assert.equal(await page.evaluate(() => draws), before);
      await pause();
      await page.waitForFunction(() => draws > 0);
    });
    await test('treasure_hunt reports starting distance and cancels retries', async ({page, launch, box, quit}) => {
      await page.clock.install();
      await page.evaluate(() => {
        const register = window.registerMiniGame;
        window.failedSites = false;
        window.stageGenerations = 0;
        window.registerMiniGame = def => register({...def, create(root, award, opts){
          return def.create(root, award, {...opts, dungeon: {...opts.dungeon, async generateStage(...args){
            stageGenerations++;
            const stage = await opts.dungeon.generateStage(...args);
            if (failedSites) stage.pickFloorPosition = () => null;
            return stage;
          }}});
        }});
      });
      await launch('treasure_hunt');
      await page.waitForFunction(() => /開始地点からの距離: \d+マス/.test(document.querySelector('#miniexp-container').innerText));
      await quit();
      await page.evaluate(() => { window.failedSites = true; });
      await launch('treasure_hunt');
      await box.getByText(/宝配置に失敗/).waitFor();
      await quit();
      const count = await page.evaluate(() => stageGenerations);
      await page.clock.fastForward(3200);
      assert.equal(await page.evaluate(() => stageGenerations), count);
    });
    assert.equal(failures, 0, 'MiniExp regression scenarios');
  } finally {
    await browser?.close();
    await close(server);
  }
}
run().catch(error => { console.error(error); process.exitCode = 1; });
