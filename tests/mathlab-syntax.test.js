const assert = require('node:assert/strict');
const { test } = require('node:test');
const { JSDOM } = require('jsdom');

test('Math Lab preserves meaning across input modes and preview', async () => {
  const dom = new JSDOM('<!doctype html><body></body>', { url: 'http://localhost/' });
  global.window = dom.window;
  global.document = dom.window.document;
  global.navigator = dom.window.navigator;
  try {
    window.math = require('../libs/math.js');
    window.MathJax = { startup: { promise: Promise.resolve() }, tex2chtmlPromise: () => Promise.resolve() };
    let game;
    window.registerMiniGame = (config) => { game = config; };
    require('../games/math_lab.js');
    const session = game.create(document.body, () => {}, {});
    session.start();
    try {
      const [classic, pretty] = document.querySelectorAll('textarea');
      const button = (name) => Array.from(document.querySelectorAll('button')).find(el => el.textContent.startsWith(name));
      const calculate = () => { button('計算').click(); };
      const edit = (field, value) => {
        field.value = value;
        field.dispatchEvent(new window.Event('input'));
      };
      const result = () => Array.from(document.querySelectorAll('[data-raw-value]'), el => el.dataset.rawValue);
      const preview = Array.from(document.querySelectorAll('div')).find(el => el.textContent === '数式プレビュー').nextElementSibling;
      const value = () => {
        const [symbol, decimal] = result();
        assert.doesNotMatch(symbol, /^(?:エラー|Error)$/, decimal);
        return Number.parseFloat(decimal);
      };
      const checkValue = (field, source, expected) => {
        edit(field, source);
        calculate();
        assert.ok(Math.abs(value() - expected) < 1e-9, source);
      };
      const confirmRejection = (field, source) => {
        edit(field, source);
        calculate();
        assert.match(result()[0], /^(?:エラー|Error)$/, source);
      };
      await new Promise(resolve => setImmediate(resolve));

      for (const [raw, glyph, expected, tex] of [
        ['nthRoot( max(16), 4 )', '∜( max(16) )', 2, '\\sqrt[4]{\\max\\left(16\\right)}'],
        ['nthRoot(max(64),3)', '∛(max(64))', 4, '\\sqrt[3]{\\max\\left(64\\right)}'],
        ['sqrt(sqrt(16))', '√(√(16))', 2, '\\sqrt{\\sqrt{16}}'],
        ['phi', 'φ', (1 + Math.sqrt(5)) / 2, '\\phi'],
        ['log(8,2)', 'log(8,2)', 3, '\\log_{2}\\left(8\\right)'],
      ]) {
        checkValue(classic, raw, expected);
        assert.equal(preview.dataset.tex, tex, raw);
        button('数学記号').click();
        assert.equal(pretty.value, glyph);
        button('関数表記').click();
        assert.equal(classic.value, raw);
        assert.equal(preview.dataset.tex, tex, raw);
        calculate();
        assert.ok(Math.abs(value() - expected) < 1e-9, raw);
      }
      checkValue(classic, 'baseDecode("phi",30)', 23028);
      button('数学記号').click();
      assert.equal(pretty.value, 'baseDecode("phi",30)');
      button('関数表記').click();
      checkValue(classic, "baseDecode('PI',30)", 768);
      checkValue(classic, "baseDecode('pI',30)", 768);
      confirmRejection(classic, 'baseDecode("π",30)');
      confirmRejection(classic, "baseDecode('²',10)");
      checkValue(classic, "2'+3", 5);

      edit(classic, '1 # π × keep comment\n2');
      assert.equal(pretty.value, '1 # π × keep comment\n2');
      calculate();
      assert.equal(result()[1], '[1, 2]');
      checkValue(classic, 'pi2=77', 77);
      checkValue(classic, 'α=3', 3);
      checkValue(classic, 'α2=11', 11);
      checkValue(classic, 'x=4', 4);
      button('数学記号').click();
      for (const [raw, expected] of [
        ['π²', Math.PI ** 2],
        ['α²', 9],
        ['x²', 16],
        ['2x', 8],
        ['½x', 2],
        ['1÷½', 2],
        ['⅔²', 4 / 9],
        ['√¼', 0.5],
        ['16^½', 4],
        ['6⁄2', 3],
        ['2⁻³', 0.125],
        ['∜((1+3)^2)', 2],
        ['∛(√(9)+5)', 2],
        ['√√16', 2],
        ['2√9', 6],
        ['3(2+1)', 9],
        ['⅐', 1 / 7],
      ]) checkValue(pretty, raw, expected);
      for (const raw of ['1½', '1 ½', '²+3', '2²3', '2⁺3', '1+(', 'πx=77']) confirmRejection(pretty, raw);
      edit(pretty, '2ℯ+2');
      assert.equal(classic.value, '2 e+2', 'Euler constant must not turn into scientific notation');
      edit(pretty, 'πx');
      assert.equal(classic.value, 'pi x', 'constant plus variable must not become a single identifier');
      edit(pretty, '1/');
      pretty.setSelectionRange(2, 2);
      button('φ').click();
      assert.equal(classic.value, '1/phi');
      button('関数表記').click();
      checkValue(classic, '1/2', 0.5);

      edit(classic, 'sqrt\n(4)');
      assert.equal(pretty.value, 'sqrt\n(4)', 'a newline between a symbol and group is preserved');
      edit(classic, 'nthRoot(-4,2)');
      assert.equal(pretty.value, classic.value, 'nthRoot(...,2) is not the complex-domain sqrt');
    } finally {
      session.destroy();
    }
  } finally {
    dom.window.close();
    delete global.window;
    delete global.document;
    delete global.navigator;
  }
});
