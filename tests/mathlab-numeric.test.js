const assert = require('node:assert/strict');
const { JSDOM } = require('jsdom');
const mathjs = require('../libs/math.js');

async function run() {
  const dom = new JSDOM('<main></main>', { url: 'http://localhost/' });
  const contexts = [];
  let registration;
  global.window = dom.window;
  global.document = dom.window.document;
  window.MathJax = { tex2chtmlPromise: () => Promise.resolve(), startup: { promise: Promise.resolve() } };
  window.math = { ...mathjs, create: (...args) => {
    const engine = mathjs.create(...args);
    contexts.push(engine);
    return engine;
  } };
  window.registerMiniGame = config => { registration = config; };
  require('../games/math_lab.js');
  const game = registration.create(document.querySelector('main'), () => {}, {});
  try {
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(contexts.length, 2);
    const [exact, decimal] = contexts;
    const f = expr => exact.evaluate(expr, new Map());
    const b = expr => decimal.evaluate(expr, new Map());
    const text = value => value.isFraction ? value.toFraction(false)
      : value.isBigNumber && value.isInteger() ? value.toFixed(0) : String(value);
    const near = (actual, expected, msg) => assert.ok(
      Math.abs(Number(actual) - expected) <= 2e-12 * Math.max(1, Math.abs(expected)),
      `${msg}: ${actual} != ${expected}`
    );
    // Exact anchors use independent known identities/values, not the overlay formatter
    // or the same algorithms as the calculator functions.
    const factorial171 = '1241018070217667823424840524103103992616605577501693185388951803611996075221691752992751978120487585576464959501670387052809889858690710767331242032218484364310473577889968548278290754541561964852153468318044293239598173696899657235903947616152278558180061176365108428800000000000000000000000000000000000000000';
    for (const evaluate of [f, b]) {
      for (const [expr, expected] of [
        ['0!', '1'], ['5!', '120'], ['factorial(171)', factorial171],
        ['171!', factorial171], ['combinations(100,50)', '100891344545564193334812497256'],
        ['combinations(100,97)', '161700'], ['combinations(0,0)', '1'],
        ['combinations(5,0)', '1'], ['permutations(5,2)', '20'], ['permutations(5)', '120'],
        ['permutations(0,0)', '1'], ['permutations(5,0)', '1'],
        ['combinations(9007199254740993, 1)', '9007199254740993'],
        ['baseDecode("Aa",16)', '170'], ['baseDecode("  -1.1  ",2)', '-1.5'],
        ['baseDecode("1.",2)', '1'], ['baseDecode(".1",2)', '0.5'],
        ['baseDecode("20000000000001",16)', '9007199254740993'],
        ['baseDecode("T",30)', '29'], ['baseEncode(9007199254740993,16)', '20000000000001'],
        ['baseEncode(-1/3,10,3)', '-0.333'],
        ['baseEncode(3/2,10,0)', '1'], ['baseEncode(-1/2,10,0)', '0'],
        ['baseConvert("20000000000001",16,10)', '9007199254740993'],
        ['baseConvert("-1.1",3,9)', '-1.3'],
        ['baseConvert("0.1",3,10,24)', '0.333333333333333333333333'],
        ['tetra(2,4)', '65536'], ['tetra(3,3)', '7625597484987'],
        ['tetra(4,3)', (4n ** 256n).toString()], ['tetra(2,0)', '1'],
        ['tetra(1,50000)', '1'], ['tetra(0,3)', '0'], ['tetra(0,4)', '1']
      ]) {
        const out = evaluate(expr);
        // Compare exact fractions and integers as strings; the terminating
        // radix examples written here as decimals are also compared numerically.
        if (expr.startsWith('baseDecode') && expected.includes('.')) {
          assert.equal(Number(out), Number(expected), expr);
        } else {
          assert.equal(text(out), expected, expr);
        }
      }
      near(evaluate('tetra(2,2.5)'), 8, 'non-integer tetra');
      near(evaluate('tetra(2,-2.5)'), 1/8, 'negative tetra');
      near(evaluate('tetra(2,-3)'), 1/16, 'exact reciprocal tetra');
      near(evaluate('slog(2,8)'), 2.5, 'interpolated slog');
      near(evaluate('slog(2,1/8)'), -2.5, 'negative slog');
      near(evaluate('slog(4,tetra(4,3))'), 3, 'large tower inverse');
      for (const expr of [
        'factorial(0.5)', 'factorial(-0.5)', 'factorial(-1)', '(-1)!', 'factorial(i)', 'factorial(10001)',
        'combinations(5,6)', 'combinations(-1,1)', 'combinations(5,0.5)', 'combinations(5)',
        'permutations(5,6)', 'permutations(2.5,2)', 'permutations(20000)',
        'baseDecode(".",2)', 'baseDecode("+.",2)', 'baseDecode("2",2)', 'baseDecode("x",30)',
        'baseDecode("10",1)', 'baseConvert("10",10,31)', 'baseEncode(i,10)', 'baseEncode(1,10,25)',
        'baseEncode(1,10,1/2)', 'tetra(2,5)', 'tetra(0,-1)', 'tetra(-2,2)', 'tetra(0,0.5)',
        'slog(1.1,3)', 'slog(2,0)', 'slog(2,-1)', 'sin(90 m)', 'asin(1 rad)'
      ]) {
        assert.throws(() => evaluate(expr), Error, expr);
      }
    }
    assert.equal(text(f('baseDecode(".1",3)')), '1/3');
    assert.equal(f('baseEncode(1/3,3,10)'), '0.1');
    assert.deepEqual(f('factorial([0,4,5])').toArray().map(text), ['1', '24', '120']);
    assert.deepEqual(f('baseDecode(["1","10"],2)').toArray().map(text), ['1', '2']);
    assert.deepEqual(f('baseEncode([1,2],2)').toArray(), ['1', '10']);

    const common = [
      ['sin(90 deg)', 1], ['cos(pi rad)', -1], ['sin(sqrt(8100) deg)', 1], ['sin(100 grad)', 1],
      ['sinh(1)', Math.sinh(1)], ['cosh(1)', Math.cosh(1)], ['tanh(1)', Math.tanh(1)],
      ['asinh(1)', Math.asinh(1)], ['acosh(2)', Math.acosh(2)], ['atanh(1/2)', Math.atanh(0.5)],
      ['sech(1)', 1/Math.cosh(1)], ['csch(1)', 1/Math.sinh(1)], ['coth(1)', 1/Math.tanh(1)],
      ['asech(1/2)', Math.acosh(2)], ['acsch(2)', Math.asinh(0.5)], ['acoth(2)', Math.atanh(0.5)]
    ];
    const values = [
      ['sin',1,30,.5], ['cos',1,60,.5], ['tan',1,45,1], ['sec',1,60,2],
      ['csc',1,30,2], ['cot',1,45,1],
      ['asin',.5,.5,30], ['acos',.5,.5,60], ['atan',1,1,45],
      ['acsc',2,2,30], ['asec',2,2,60], ['acot',1,1,45],
      ['atan2', '1,-1', '1,-1', 135]
    ];
    const radValues = [
      Math.sin(1), Math.cos(1), Math.tan(1), 1/Math.cos(1), 1/Math.sin(1), 1/Math.tan(1),
      Math.PI/6, Math.PI/3, Math.PI/4, Math.PI/6, Math.PI/3, Math.PI/4, 3*Math.PI/4
    ];
    function compareAngles(degrees) {
      for (const evaluate of [f, b]) {
        for (const [expr, expected] of common) near(evaluate(expr), expected, expr);
        for (const [i, [name, x, deg, expected]] of values.entries()) {
          const expr = `${name}(${degrees ? deg : x})`;
          near(evaluate(expr), degrees ? expected : radValues[i], expr);
        }
        const [zero, one] = evaluate(degrees ? 'sin([0,90])' : 'sin([0,1])').toArray();
        near(zero, 0, 'matrix zero angle');
        near(one, degrees ? 1 : Math.sin(1), 'matrix nonzero angle');
        const paired = evaluate('atan2([1,1],[1,-1])').toArray();
        near(paired[0], degrees ? 45 : Math.PI/4, 'matrix atan2 45');
        near(paired[1], degrees ? 135 : 3*Math.PI/4, 'matrix atan2 135');
      }
    }
    compareAngles(false);
    Array.from(document.querySelectorAll('span,button')).find(el => el.textContent === 'Degrees').click();
    compareAngles(true);
  } finally {
    game.destroy();
    dom.window.close();
  }
}

run().catch(error => { console.error(error); process.exitCode = 1; });
