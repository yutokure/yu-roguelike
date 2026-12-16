const { test } = require('node:test');
const { JSDOM } = require('jsdom');
const { checkCalculus } = require('./mathlab-symbolic-cases');

test('Math Lab calculus: analytic checks, convergence, domains and raw scopes', async () => {
  const dom = new JSDOM('<!doctype html><body></body></html>', { url: 'http://localhost/' });
  global.window = dom.window;
  global.document = dom.window.document;
  window.MathJax = {
    tex2chtmlPromise: () => Promise.resolve(),
    startup: { promise: Promise.resolve() }
  };
  window.math = require('../libs/math.js');
  let game;
  window.registerMiniGame = config => { game = config.create(document.body, () => {}, {}); };
  require('../games/math_lab.js');
  game.start();
  await new Promise(resolve => setTimeout(resolve, 0));
  try {
    await checkCalculus(async expr => {
      document.querySelector('textarea').value = expr;
      [...document.querySelectorAll('button')].find(btn => btn.textContent.includes('計算')).click();
      return [...document.querySelectorAll('[data-raw-value]')].map(node => node.dataset.rawValue);
    }, () => [...document.querySelectorAll('span')].find(node => node.textContent === 'Degrees' || node.textContent === '度').click());
  } finally {
    game.destroy();
    dom.window.close();
  }
});
