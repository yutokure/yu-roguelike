/**
 * One independent golden check for every named keypad function, every advertised
 * numeric/CAS helper, and all five unit templates through the real MiniExp entry.
 * Usage: CHROMIUM_PATH=/path/to/chromium node tests/mathlab-surface.browser.js
 */
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const http = require('node:http');
const path = require('node:path');
const { chromium } = require('playwright');

const root = path.resolve(__dirname, '..');
const mime = { '.html':'text/html', '.js':'text/javascript', '.css':'text/css', '.json':'application/json', '.woff2':'font/woff2' };
const approx = (expected, rel = 1e-8, abs = 1e-9) => raw => {
  const cleaned = String(raw).trim().replace(/[−]/g,'-').replace(/(?:…|\.{3})$/, '');
  const actual = Number(cleaned);
  assert.ok(cleaned && Number.isFinite(actual) && Math.abs(actual-expected) <= Math.max(abs,Math.abs(expected) * rel),
    `expected ${expected}, got ${raw}`);
};
const exact = expected => raw => assert.equal(String(raw).replace(/\s+/g,''),expected);
const numbers = (values, tol = 1e-8) => raw => {
  const actual = String(raw).match(/[+\-−]?\d+(?:\.\d+)?(?:e[+\-]?\d+)?/ig)?.map(s=>Number(s.replace('−','-'))) || [];
  assert.equal(actual.length,values.length,raw);
  for (let i=0;i<values.length;i++) approx(values[i],tol)(actual[i]);
};
const within = (regex) => raw => assert.match(String(raw),regex);
const golden = [
  ['operators','(2+8)/5-3*2+3^2',approx(5)],
  ['Power64','2^64',(raw,symbolic)=>assert.equal(symbolic,'18446744073709551616')],
  ['Power1024','2^1024',(raw,symbolic)=>assert.equal(symbolic,String(2n ** 1024n))],
  ['literal-scientific','1e-2',approx(.01)],
  ['large-factorial','171!',(raw,symbolic)=>{
    const ref = Array.from({length:171},(_,k)=>BigInt(k+1)).reduce((a,b)=>a*b,1n);
    assert.equal(symbolic,String(ref));
  }],
  ['sqrt','sqrt(2)+1/3',approx(Math.SQRT2+1/3)],
  ['nthRoot','nthRoot(max(64),3)',approx(4)],
  ['abs','abs(-7/2)',approx(3.5)],
  ['exp','exp(1)',approx(Math.E)],
  ['log','log(8,2)',approx(3)], ['ln','ln(e)',approx(1)],
  ['derivative','derivative(x^3,x)',within(/(?:3\s*\*?\s*x\s*\^\s*2|3\s*x²)/)],
  ['integral','integral(x^2,x,0,1)',approx(1/3)],
  ['taylorSeries','taylorSeries(exp(x),x,2,0)',within(/x\^2|x²/)],
  ['sin','sin(pi/2)',approx(1)], ['cos','cos(pi)',approx(-1)], ['tan','tan(pi/4)',approx(1)],
  ['asin','asin(1)',approx(Math.PI/2)], ['acos','acos(0)',approx(Math.PI/2)],
  ['atan','atan(1)',approx(Math.PI/4)], ['atan2','atan2(1,-1)',approx(3*Math.PI/4)],
  ['sinh','sinh(1)',approx(Math.sinh(1))], ['cosh','cosh(1)',approx(Math.cosh(1))],
  ['tanh','tanh(1)',approx(Math.tanh(1))], ['asinh','asinh(1)',approx(Math.asinh(1))],
  ['acosh','acosh(2)',approx(Math.acosh(2))], ['atanh','atanh(1/2)',approx(Math.atanh(.5))],
  ['csc','csc(pi/6)',approx(2)], ['sec','sec(pi/3)',approx(2)], ['cot','cot(pi/4)',approx(1)],
  ['acsc','acsc(2)',approx(Math.PI/6)], ['asec','asec(2)',approx(Math.PI/3)],
  ['acot','acot(1)',approx(Math.PI/4)],
  ['i','i',within(/i/)], ['complex','complex(3,4)',within(/3\s*\+\s*4i/)],
  ['conj','conj(2+3*i)',within(/2\s*[-−]\s*3i/)],
  ['re','re(2+3*i)',approx(2)], ['im','im(2+3*i)',approx(3)], ['arg','arg(1+i)',approx(Math.PI/4)],
  ['det','det([[3,1],[2,4]])',approx(10)], ['trace','trace([[1,2],[3,4]])',approx(5)],
  ['transpose','transpose([[1,2],[3,4]])',numbers([1,3,2,4])],
  ['solveLinear','solveLinear([[1,1],[1,-1]],[3,1])',numbers([2,1])],
  ['eigs','eigs([[2,0],[0,3]]).values',numbers([2,3])],
  ['factorial','5!',approx(120)], ['gamma','gamma(1/2)',approx(Math.sqrt(Math.PI))],
  ['digamma','digamma(1)',approx(-0.5772156649015329)],
  ['polygamma','polygamma(1,1)',approx(Math.PI*Math.PI/6)],
  ['beta','beta(2,3)',approx(1/12)], ['zeta','zeta(2)',approx(Math.PI*Math.PI/6,1e-6)],
  ['harmonic','harmonic(3)',approx(11/6)], ['erf','erf(1)',approx(0.8427007929497149)],
  ['erfc','erfc(1)',approx(0.1572992070502851)],
  ['lambertW','lambertW(1)',approx(0.5671432904097839)],
  ['logGamma','logGamma(3)',approx(Math.log(2))],
  // Independent SciPy jv/yv/iv/kv reference values.
  ['besselj','besselj(0,1)',approx(0.7651976865579666)],
  ['bessely','bessely(0,1)',approx(0.088256964215677)],
  ['besseli','besseli(0,1)',approx(1.2660658777520084)],
  ['besselk','besselk(0,1)',approx(0.42102443824070834)],
  ['combinations','combinations(5,2)',approx(10)], ['permutations','permutations(5,2)',approx(20)],
  ['sum','sum([1,2,3])',approx(6)], ['prod','prod([1,2,3,4])',approx(24)],
  ['fft','fft([1,0,0,0])',numbers([1,1,1,1])],
  ['tetra','tetra(2,4)',approx(65536)], ['slog','slog(2,16)',approx(3)],
  ['normalPdf','normalPdf(0)',approx(1/Math.sqrt(2*Math.PI))],
  ['normalCdf','normalCdf(0)',approx(.5)], ['normalInv','normalInv(.01)',approx(-2.3263478740408408)],
  ['cdf-scaled-tail','normalCdf(-9)*10^20',approx(11.2858840595)],
  ['erfc-scaled-tail','erfc(6)*10^17',approx(2.15197367125)],
  ['binomial-scaled-tail','binomialPmf(0,1,1-10^(-18))*10^18',approx(1)],
  ['lambert-lower-bound','lambertW(-1/e,-1)',approx(-1)],
  ['bessel-conversion','besselj(0,1)*3',approx(2.2955930596739)],
  ['poissonPmf','poissonPmf(0,1)',approx(1/Math.E)], ['poissonCdf','poissonCdf(41,41)',approx(.54140704713)],
  ['binomialPmf','binomialPmf(1,1,.5)',approx(.5)], ['binomialCdf','binomialCdf(0,1,.5)',approx(.5)],
  ['logit','logit(.25)',approx(Math.log(1/3))], ['sigmoid','sigmoid(0)',approx(.5)],
  ['solveEq','solveEq("x^2=4",x,3)',approx(2)],
  ['solveSystem','solveSystem(["x+y=3","x-y=1"],["x","y"])',numbers([2,1])],
  ['numericIntegrate','numericIntegrate(sin(x),x,0,pi)',approx(2,1e-6)],
  ['integral-cancellation','numericIntegrate(1e16+x-1e16,x,0,1)',approx(.5)],
  ['solve-cancellation','solveEq("x-(1e16+1-1e16)",x,0)',approx(1)],
  ['minimize','minimize((x-2)^2,x,0)',numbers([2,0])],
  ['maximize','maximize(-(x-2)^2,x,0)',numbers([2,0])],
  ['baseDecode','baseDecode("FF",16)',approx(255)],
  ['baseEncode','baseEncode(255,16)',within(/FF/)], ['baseConvert','baseConvert("FF",16,2)',within(/11111111/)],
  ['pi','pi',approx(Math.PI)], ['e','e',approx(Math.E)],
  ['implicit-pi','2π',approx(2*Math.PI)], ['reciprocal-phi','1/φ',approx(2/(1+Math.sqrt(5)))],
  ['phi','(1+sqrt(5))/2',approx((1+Math.sqrt(5))/2)],
  ['light','number(speedOfLight,"m/s")',approx(299792458)],
  ['gravity','number(gravitationConstant,"m^3/(kg*s^2)")*10^10',approx(0.66743)],
  ['hbar','number(reducedPlanckConstant,"J*s")',approx(1.0545718176461565e-34,1e-8,1e-42)],
  ['deg','number(180 deg,"rad")',approx(Math.PI)],
  ['rad','number(pi rad,"deg")',approx(180)],
  ['kg','number(1 kg,"g")',approx(1000)], ['m','number(1 m,"cm")',approx(100)]
];

async function run(){
  const server = http.createServer(async (req,res)=>{
    try {
      const url = decodeURIComponent(new URL(req.url,'http://localhost').pathname);
      const file = path.resolve(root,'.'+(url==='/'?'/index.html':url));
      if (!file.startsWith(root+path.sep)) return res.writeHead(404).end();
      const data = await fs.readFile(file);
      res.writeHead(200,{'Content-Type':mime[path.extname(file)] || 'application/octet-stream'}).end(data);
    } catch { res.writeHead(404).end(); }
  });
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  let browser;
  try {
    browser = await chromium.launch({
      ...(process.env.CHROMIUM_PATH ? {executablePath:process.env.CHROMIUM_PATH} : {}),
      args:['--disable-dev-shm-usage']
    });
    const context = await browser.newContext({viewport:{width:1366,height:768},locale:'ja-JP'});
    const base = 'http://127.0.0.1:'+server.address().port;
    await context.route('**/*',r=>r.request().url().startsWith(base+'/') ? r.continue() : r.abort());
    const page = await context.newPage();
    const errors=[];
    page.on('pageerror',err=>errors.push(err.message));
    await page.goto(base,{waitUntil:'load'});
    await page.locator('#tab-button-miniexp').click();
    const list=page.locator('#miniexp-list');
    await list.locator('> div').first().waitFor();
    const index=await page.evaluate(()=>MINIEXP_MANIFEST.findIndex(e=>e.id==='math_lab'));
    assert.ok(index>=0);
    await list.locator('> div').nth(index).locator('button:not(.miniexp-favorite-btn)').click();
    await page.locator('#miniexp-start').click();
    await page.waitForFunction(()=>window.math?.create);
    const container=page.locator('#miniexp-container');
    await container.getByRole('button',{name:'小数',exact:true}).click();
    const execute = expr => page.evaluate(expr=>{
      const root=document.querySelector('#miniexp-container');
      const input=[...root.querySelectorAll('textarea')].find(n=>getComputedStyle(n).display!=='none');
      if (expr!=null) {
        input.value=expr;
        input.dispatchEvent(new Event('input',{bubbles:true}));
      }
      const before=getGameStateSnapshot().miniExp.records.math_lab?.totalExpEarned || 0;
      [...root.querySelectorAll('button')].find(el=>el.textContent.includes('計算')&&el.textContent.includes('Shift')).click();
      const nodes=[...root.querySelectorAll('[data-raw-value]')];
      return {
        xp:(getGameStateSnapshot().miniExp.records.math_lab?.totalExpEarned || 0)-before,
        raw:nodes.find(node=>node.style.fontFamily?.includes('Fira Code'))?.dataset.rawValue,
        exact:nodes.find(node=>node.style.fontFamily?.includes('Noto Sans Math'))?.dataset.rawValue
      };
    },expr);
    const failures=[];
    let count=0;
    for (const [key,expr,check] of golden){
      if (process.env.MATHLAB_ONLY && !process.env.MATHLAB_ONLY.split(',').includes(key)) continue;
      try {
        const res=await execute(expr);
        assert.equal(res.xp,12,`evaluation failed: ${JSON.stringify(res)}`);
        check(res.raw,res.exact);
        count++;
        console.log('PASS',key);
      } catch(err) { failures.push(`${key}: ${expr}: ${err.message}`); }
    }
    if (!process.env.MATHLAB_ONLY) {
      try {
        // Real pointer after text edit: blur must not replace a rendered preview
        // and move the button between mouse down and up.
        await execute('gamma(1)');
        await container.locator('textarea:visible').fill('gamma([1,2,3])');
        await container.locator('mjx-container').first().waitFor({state:'visible'});
        const before = await page.evaluate(()=>getGameStateSnapshot().miniExp.records.math_lab.totalExpEarned);
        await container.getByRole('button',{name:/計算.*Shift/}).click();
        const actual = await page.evaluate(()=>{
          const node=[...document.querySelectorAll('#miniexp-container [data-raw-value]')].find(el=>el.style.fontFamily.includes('Fira Code'));
          return [getGameStateSnapshot().miniExp.records.math_lab.totalExpEarned,node?.dataset.rawValue];
        });
        assert.equal(actual[0]-before,12);
        numbers([1,1,2])(actual[1]);
        count++;
      } catch(err) { failures.push(`actual pointer calculation: ${err.message}`); }

      for (const expr of ['besselj(1/2,1)', 'bessely(0,0)', 'besselk(13,1)', 'besseli(0,13)']) {
        try {
          const res = await execute(expr);
          assert.equal(res.xp,0,`invalid Bessel inputs must not settle: ${JSON.stringify(res)}`);
          assert.match(res.raw,/Bessel/i);
          count++;
        } catch(err) { failures.push(`${expr}: ${err.message}`); }
      }
      const templateValues=[1.968503937,154.3235835,3600000,77,27.77777778];
      const select=container.locator('select').first();
      assert.equal(await select.locator('option').count(),templateValues.length);
      for(let i=0;i<templateValues.length;i++){
        try{
          await container.locator('textarea:visible').fill('');
          await select.selectOption({index:i});
          await container.getByRole('button',{name:'挿入',exact:true}).click();
          const res=await execute(null);
          assert.equal(res.xp,12,JSON.stringify(res));
          // Unit labels can include digits (e.g. m^3); only read the numeric prefix.
          approx(templateValues[i],1e-7)(String(res.raw).match(/^[+\-−]?\d+(?:\.\d+)?(?:e[+\-]?\d+)?/i)?.[0]);
          count++;
        } catch(err) { failures.push(`unit template ${i}: ${err.message}`); }
      }
      try {
        await context.grantPermissions(['clipboard-read','clipboard-write'], {origin:base});
        await execute('1/3');
        const copy=container.getByRole('button',{name:'結果をコピー',exact:true});
        await copy.click();
        await page.waitForFunction(async()=>/^0\.3333333333/.test(await navigator.clipboard.readText()));
        await container.getByRole('button',{name:'分数/記号',exact:true}).click();
        await copy.click();
        await page.waitForFunction(async()=>String(await navigator.clipboard.readText()).replace(/\s+/g,'')==='1/3');
        await container.getByRole('button',{name:'リセット',exact:true}).click();
        assert.equal(await container.locator('textarea:visible').inputValue(),'');
        assert.equal(await container.locator('[data-raw-value]').count(),0);
        const after=await execute('ans');
        assert.equal(after.xp,12);
        approx(1/3)(after.raw);
        count++;
      } catch(err) { failures.push(`copy and reset: ${err.message}`); }
      const configured=(await fs.readFile(path.join(root,'games/math_lab.js'),'utf8')).split('const buttonGroups = [')[1].split('const RADIX_DIGITS')[0];
      const tokens=[...configured.matchAll(/text:\s*'([A-Za-z]\w*)\('/g)].map(m=>m[1]);
      const keys=new Set(golden.map(e=>e[0]));
      assert.deepEqual([...new Set(tokens.filter(token=>!keys.has(token)))],[],'all named keypad functions must have a golden check');
    }
    assert.deepEqual(errors,[],'uncaught errors');
    for (const f of failures) console.error('FAIL',f);
    console.log(`Math Lab surface: ${count} passed; ${failures.length} failed`);
    assert.equal(failures.length,0);
  } finally {
    if(browser) await browser.close();
    await new Promise(resolve=>server.close(resolve));
  }
}
run().catch(e=>{console.error(e);process.exitCode=1;});
