const assert = require('node:assert/strict');
const { JSDOM } = require('jsdom');
const { cases, checkResult, precisionSteps } = require('./mathlab-stats-cases');

async function main(){
  const dom = new JSDOM('<!doctype html><body></body>', { url: 'http://localhost/' });
  global.window = dom.window;
  global.document = dom.window.document;
  global.navigator = dom.window.navigator;
  window.math = require('../libs/math.js');
  window.MathJax = { tex2chtmlPromise: () => Promise.resolve(), startup: { promise: Promise.resolve() } };
  let definition;
  window.registerMiniGame = (config) => { definition = config; };
  require('../games/math_lab.js');
  const runtime = definition.create(document.body, () => {}, {});
  runtime.start();
  try {
    await new Promise(resolve => setImmediate(resolve));
    const button = name => {
      const found = Array.from(document.querySelectorAll('button')).find(el => el.textContent === name);
      assert.ok(found, `Missing button: ${name}`);
      return found;
    };
    const evalButton = button('計算 (Shift+Enter)');
    const more = button('More Digits');
    const input = document.querySelector('textarea');
    button('小数').click();
    function run(expr, expected){
      input.value = expr;
      evalButton.click();
      for (let i = 0; i < precisionSteps(expected) && more.style.display !== 'none'; i++) more.click();
      const values = Array.from(document.querySelectorAll('[data-raw-value]'));
      assert.equal(values.length, 2, expr);
      return checkResult(expr, expected, ...values.map(el => el.dataset.rawValue));
    }
    const results = new Map();
    for (const [expr, expected] of cases) results.set(expr, run(expr, expected));
    const near = (a, b, property) => assert.ok(Math.abs(a - b) <= 1e-12, property);
    near(results.get('binomialPmf(0,1,0.5)') + results.get('binomialPmf(1,1,0.5)'), 1, 'Binomial masses sum to 1');
    near(results.get('poissonCdf(2,3)') - run('poissonCdf(1,3)', 4 * Math.exp(-3)),
      results.get('poissonPmf(2,3)'), 'Poisson CDF difference equals its PMF');
    assert.ok(results.get('normalInv(0.02424)') < results.get('normalInv(0.02425)'));
    assert.ok(results.get('normalInv(0.97575)') < results.get('normalInv(0.97576)'));
    for (const branch of [0, -1]) {
      const w = results.get(branch ? 'lambertW(-0.1,-1)' : 'lambertW(-0.1)');
      near(w * Math.exp(w), -0.1, 'Lambert W inverse residual');
      assert.equal(w < -1, branch === -1);
    }
    console.log(`Math Lab stats: ${cases.length} worksheet cases and distribution/inverse invariants passed`);
  } finally {
    runtime.destroy();
    dom.window.close();
  }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
