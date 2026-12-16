/* Run from a checkout with Playwright: CHROMIUM_PATH=/path/to/chromium node tests/mathlab-core.browser.js */
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const http = require('node:http');
const { chromium } = require('playwright');
const root = path.resolve(__dirname, '..');
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml' };

async function main(){
  let browser;
  const server = http.createServer(async (req,res) => {
    const file = path.resolve(root, '.' + new URL(req.url,'http://localhost').pathname);
    if (!file.startsWith(root + path.sep) || req.method !== 'GET') return res.writeHead(404).end();
    try {
      const data = await fs.readFile(file);
      res.writeHead(200, {'content-type':mime[path.extname(file)] || 'application/octet-stream'}).end(data);
    } catch { res.writeHead(404).end(); }
  });
  await new Promise(resolve => server.listen(0,'127.0.0.1',resolve));
  try {
    const base = 'http://127.0.0.1:' + server.address().port;
    browser = await chromium.launch({
      executablePath: process.env.CHROMIUM_PATH || undefined,
      args:['--disable-dev-shm-usage','--mute-audio']
    });
    const ctx = await browser.newContext({ locale:'ja-JP', viewport:{width:1366,height:768},serviceWorkers:'block' });
    await ctx.route(/^https?:\/\//, route => new URL(route.request().url()).origin === base ? route.continue() : route.abort());
    const page = await ctx.newPage();
    await page.goto(base + '/index.html');
    const errors = [];
    page.on('pageerror', err => errors.push(err.message));
    page.setDefaultTimeout(8000);
    await page.locator('#tab-button-miniexp').click();
    await page.waitForFunction(() => MINIEXP_MANIFEST?.length && document.querySelector('#miniexp-list').childElementCount);
    await page.evaluate(() => {
      const i = MINIEXP_MANIFEST.findIndex(d => d.id === 'math_lab');
      document.querySelector('#miniexp-list').children[i].querySelector('button:not(.miniexp-favorite-btn)').click();
    });
    const host = page.locator('#miniexp-container');
    const start = () => page.locator('#miniexp-start').click();
    const stop = () => page.locator('#miniexp-quit').click();
    let loads = 0;
    await page.route('**/libs/math.js', route => ++loads === 1 ? route.abort() : route.continue());
    await start();
    await host.getByText(/読み込みに失敗しました/).waitFor();
    await stop();
    await start();
    const btn = name => host.getByRole('button', {name,exact:true});
    const expr = host.locator('textarea').first();
    await expr.waitFor();
    await page.waitForFunction(() => window.math?.create && !document.body.innerText.includes('数学エンジンを読み込んでいます'));
    assert.equal(loads, 2);
    const read = () => host.locator('[data-raw-value]').evaluateAll(els => els.map(el => el.dataset.rawValue));
    async function evalExpr(str, expected){
      await expr.fill(str);
      await expr.press('Shift+Enter');
      const actual = await read();
      if (expected) assert.deepEqual(actual, expected, str);
      return actual;
    }
    const xp = async () => {
      // MiniExp updates the records panel on the following animation frame.
      await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
      const text = await page.locator('#miniexp-records').innerText();
      const parsed = text.match(/通算獲得EXP\s+\+?([\d,]+)/);
      assert.ok(parsed, text);
      return Number(parsed[1].replaceAll(',',''));
    };
    await evalExpr('2',['2','2']);
    await evalExpr('ans+1',['3','3']);
    await evalExpr('ans',['3','3']);
    await btn('変数をクリア').click();
    await evalExpr('ans',['3','3']);
    const beforeComments = await xp();
    await evalExpr('# only comment',['3','3']);
    await evalExpr(';',['3','3']);
    assert.equal(await xp(), beforeComments);
    await evalExpr('a=2;');
    await evalExpr('ans',['3','3']);
    await evalExpr('a',['2','2']);
    await evalExpr('a=a+1',['3','3']);
    await evalExpr('a',['3','3']);
    await evalExpr('z=11',['11','11']);
    let beforeError = await xp();
    assert.match((await evalExpr('(z=60)+badname'))[1], /badname/);
    assert.equal(await xp(), beforeError);
    await evalExpr('z',['11','11']);
    await evalExpr('obj={v:1}');
    beforeError = await xp();
    assert.match((await evalExpr('(obj.v=60)+badname'))[1], /badname/);
    assert.equal(await xp(), beforeError);
    await evalExpr('obj.v',['1','1']);
    await evalExpr('f(t)=t+z');
    await evalExpr('z=20');
    await evalExpr('f(1)',['21','21']);

    await evalExpr('1/3',['1/3','0.3333333333']);
    await btn('小数').click();
    for (let i=0; i<5; i++) await btn('桁を増やす').click();
    assert.deepEqual(await read(), ['1/3','0.' + '3'.repeat(35)]);
    await evalExpr('a=1/3',['1/3','0.3333333333']);
    await evalExpr('a',['1/3','0.3333333333']);
    for (let i=0; i<4; i++) await btn('桁を増やす').click();
    assert.equal((await read())[1], '0.' + '3'.repeat(30));
    await evalExpr('[1/2,2]', ['[1/2, 2/1]', '[0.5, 2]']);
    const unit = await evalExpr('2 cm to inch');
    assert.ok(Math.abs(parseFloat(unit[1]) - 100/127) < 1e-12);
    const mixed = await evalExpr('sqrt(2)+1/3');
    assert.ok(Math.abs(parseFloat(mixed[1]) - (Math.SQRT2 + 1/3)) < 1e-9);
    await evalExpr('a=[1,2]');
    await evalExpr('a[1]=3',['3','3']);
    await evalExpr('a[1]',['3','3']);

    const canvas = host.locator('canvas');
    await canvas.evaluate(c => {
      const ctx = c.getContext('2d');
      window.graphOps = [];
      for (const name of ['moveTo','lineTo','arc']) {
        const original = ctx[name];
        ctx[name] = function(...args){
          if ((name === 'arc' ? this.fillStyle : this.strokeStyle) === '#38bdf8') window.graphOps.push([name,...args]);
          return original.apply(this,args);
        };
      }
    });
    const view = () => host.locator('[data-graph-state]').innerText();
    const input = host.locator('input[placeholder*="f(x)"]');
    const range = host.locator('input[type=number]');
    async function plot(str,[min,max] = ['-10','10']){
      await page.evaluate(() => { window.graphOps.length = 0; });
      await input.fill(str);
      await range.nth(0).fill(String(min));
      await range.nth(1).fill(String(max));
      await btn('グラフ描画').click();
      return { info:await view(), ops:await page.evaluate(() => window.graphOps) };
    }
    for (const [str, lim] of [['x+1',[-1,1]], ['2*sin(x)',[-10,10]], ['sqrt(1-x^2)',[-1,1]], ['10^20',[-10,10]], ['f(x)',[-1,1]]]) {
      const {info,ops} = await plot(str,lim);
      assert.match(info,/321\s*\/\s*321/, str + ': ' + info);
      assert.equal(ops.filter(p=>p[0]==='moveTo').length,1,str);
      assert.equal(ops.filter(p=>p[0]==='lineTo').length,320,str);
      assert.ok(ops.every(op => op.slice(1).every(Number.isFinite)),str);
    }
    function checkGeometry(path, expected, min = -10, max = 10){
      const samples = path.ops.map(op => {
        const x = min + (max - min) * op[1] / 640;
        return expected(x);
      });
      const yMin = Math.min(...samples);
      const yMax = Math.max(...samples);
      for (let i = 0; i < samples.length; i++) {
        const y = 240 * (1 - (samples[i] - yMin) / (yMax - yMin));
        assert.ok(Math.abs(path.ops[i][2] - y) < 1e-7, 'sample ' + i);
      }
    }
    const canonical = x => Math.sin(x) + Math.cos(x) + Math.sin(2*x) + Math.cos(2*x);
    checkGeometry(await plot('sin(x)+cos(x)+sin(2*x)+cos(2*x)'), canonical);
    await host.getByText('度',{exact:true}).click();
    checkGeometry(await plot('sin(x)', [-90,90]), x=>Math.sin(x*Math.PI/180), -90, 90);
    await host.getByText('ラジアン',{exact:true}).click();
    const sinc = await plot('sin(x)/x');
    assert.match(sinc.info, /320\s*\/\s*321/);
    assert.equal(sinc.ops.filter(p=>p[0]==='moveTo').length,2);
    checkGeometry(sinc, x => Math.sin(x)/x);
    const userPole = await plot('1/(x-0.125)');
    assert.match(userPole.info, /320\s*\/\s*321/);
    assert.equal(userPole.ops.filter(p=>p[0]==='moveTo').length,2);
    checkGeometry(userPole, x=>1/(x-0.125));
    const gap = await plot('1/x');
    assert.match(gap.info, /320\s*\/\s*321/);
    assert.equal(gap.ops.filter(p=>p[0]==='moveTo').length,2);
    const two = await plot('sqrt(-(x^2-1)^2)');
    assert.match(two.info,/2\s*\/\s*321/);
    assert.deepEqual(two.ops.map(op=>op.slice(0,3)), [['arc',288,120],['arc',352,120]]);
    const preInvalid = await xp();
    const unitGraph = await plot('x < 0 ? 1 m : 100 cm');
    assert.match(unitGraph.info,/単位付き[^0-9]*321/);
    assert.equal(unitGraph.ops.length,0);
    const mutation = await plot('(obj.v=obj.v+1)+missing');
    assert.match(mutation.info,/代入/);
    const badName = await plot('aNoSuchSymbol');
    assert.match(badName.info,/aNoSuchSymbol/);
    for (const lim of [['',10],[-1e308,1e308],[1,1.0000000000000002]]) {
      const result = await plot('x', lim);
      assert.match(result.info,/範囲/);
      assert.equal(result.ops.length,0);
    }
    assert.equal(await xp(),preInvalid);
    await evalExpr('obj.v',['1','1']);
    assert.equal(await canvas.evaluate(c => {
      const pixels = c.getContext('2d').getImageData(0,0,c.width,c.height).data;
      let colored = 0;
      for (let i=0;i<pixels.length;i+=4) if (pixels[i] < 90 && pixels[i+1] > 120 && pixels[i+2] > 190) colored++;
      return colored;
    }),0);
    // Closed-form H18 check: execution already returns this exact Fraction, with no second simplification.
    const terms = Array.from({length:18},(_,i)=>'1/' + (i+1)).join(' + ');
    const h18 = await evalExpr(terms);
    assert.equal(h18[0], '14274301/4084080');
    await page.waitForFunction(() => typeof window.MathJax?.tex2chtmlPromise === 'function');
    await evalExpr('1/3');
    await host.evaluate(el => {
      const evaluate = [...el.querySelectorAll('button')].find(b=>/^計算\s*\(/.test(b.textContent));
      for (let i = 0; i < 83; i++) evaluate.click();
    });
    await btn('分数/記号').click();
    await page.evaluate(async () => {
      await (window.MathJax.whenReady?.(() => {}) || Promise.resolve());
      const original = window.MathJax.tex2chtmlPromise;
      window.texCalls = 0;
      window.MathJax.tex2chtmlPromise = function(...args){
        window.texCalls++;
        return original.apply(this,args);
      };
    });
    const evaluateBtn = host.getByRole('button',{name:/^計算\s*\(/});
    await evaluateBtn.click();
    await page.waitForFunction(() => window.texCalls >= 2);
    assert.equal(await page.evaluate(() => window.texCalls),2,'Last result and newest history row only');
    assert.deepEqual(errors,[]);
    await stop();
    console.log('PASS Math Lab core browser: transactions, precision, sampled graphs, EXP, and loader recovery');
  } finally {
    await browser?.close();
    await new Promise(resolve => server.close(resolve));
  }
}
main().catch(err => { console.error(err); process.exitCode=1; });
