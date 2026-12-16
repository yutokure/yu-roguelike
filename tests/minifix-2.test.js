const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { JSDOM } = require('jsdom');

function source(name){
  return fs.readFileSync(path.join(__dirname, '..', 'games', name + '.js'), 'utf8');
}

function seeded(initial){
  let s = initial;
  return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
}

// Virtualize the browser scheduling APIs while retaining the real DOM and
// event handlers. Canvas coordinates recorded here use the same callbacks.
function fixture(name, difficulty = 'NORMAL', seed = 1){
  const { window } = new JSDOM('<!doctype html><div id="root"></div>', { runScripts: 'outside-only' });
  const { document } = window;
  const root = document.querySelector('#root');
  window.Math.random = seeded(seed);
  let time = 1000, nextId = 0;
  const jobs = new Map();
  const clock = (fn, delay, interval = false) => {
    const id = ++nextId;
    jobs.set(id, { fn, deadline: time + delay, interval: interval ? delay : 0 });
    return id;
  };
  const cancel = id => jobs.delete(id);
  Object.defineProperty(window.performance, 'now', { value: () => time });
  window.Date.now = () => time;
  window.setTimeout = (fn, delay) => clock(fn, delay);
  window.clearTimeout = cancel;
  window.setInterval = (fn, delay) => clock(fn, delay, true);
  window.clearInterval = cancel;
  window.requestAnimationFrame = fn => clock(() => fn(time), 1000 / 60);
  window.cancelAnimationFrame = cancel;
  async function advance(ms){
    const end = time + ms;
    for (;;){
      const [id, task] = [...jobs].sort((a,b) => a[1].deadline - b[1].deadline)[0] || [];
      if (!task || task.deadline > end) break;
      time = task.deadline;
      if (task.interval) task.deadline += task.interval;
      else jobs.delete(id);
      task.fn();
      await Promise.resolve();
    }
    time = end;
  }

  const balls = [], fills = new Map();
  const ctx = new Proxy({}, {
    get(target, key){
      if (key in target) return target[key];
      if (key === 'arc') return (x, y, r) => {
        if (r === 10 && target.fillStyle === '#f8fafc') balls.push([x, y]);
      };
      if (key === 'fillRect') return (x,y,w,h) => fills.set([x,y,w,h].join(','), target.fillStyle);
      if (String(key).endsWith('Gradient')) return () => ({ addColorStop(){} });
      if (key === 'measureText') return () => ({ width: 0 });
      return () => {};
    }
  });
  const proto = window.HTMLCanvasElement.prototype;
  proto.getContext = () => ctx;
  proto.getBoundingClientRect = function(){ return { left: 0, top: 0, width: this.width, height: this.height }; };
  proto.setPointerCapture = proto.releasePointerCapture = () => {};

  let def;
  window.registerMiniGame = entry => { def = entry; };
  window.eval(source(name));
  assert.ok(def, name + ' must register');
  const rewards = [];
  const runtime = def.create(root, (n, meta) => { rewards.push([n, meta?.type || meta?.reason]); return n; }, { difficulty });
  runtime.start();
  function emit(type, x,y, target = root.querySelector('canvas'), opts = {}){
    target.dispatchEvent(new window.MouseEvent(type, { bubbles:true, cancelable:true, clientX:x, clientY:y, ...opts }));
  }
  function key(key, type = 'keydown'){
    document.dispatchEvent(new window.KeyboardEvent(type, { bubbles:true, cancelable:true, key }));
  }
  const btn = label => [...root.querySelectorAll('button')].find(e => e.textContent === label);
  return { window, root, runtime, rewards, balls, fills, emit, key, btn, advance, close(){
    runtime.destroy(); window.close();
  } };
}

function sudokuSolutions(solution, mask){
  const groups = Array.from({ length: 27 }, () => []);
  for (let idx = 0; idx < 81; idx++){
    const row = Math.floor(idx / 9), col = idx % 9;
    groups[row].push(idx);
    groups[9 + col].push(idx);
    groups[18 + 3 * Math.floor(row / 3) + Math.floor(col / 3)].push(idx);
  }
  const neighbors = Array.from({ length: 81 }, (_,i) => [...new Set(groups.filter(g => g.includes(i)).flat())]);
  const cells = [...solution].map((v,i) => mask[i] === '1' ? v : '');
  const results = [];
  function solve(){
    let best = -1, candidates;
    for (let i = 0; i < 81; i++){
      if (cells[i]) continue;
      const allowed = [...'123456789'].filter(v => !neighbors[i].some(n => cells[n] === v));
      if (!allowed.length) return;
      if (!candidates || allowed.length < candidates.length){ best = i; candidates = allowed; }
    }
    if (best === -1){ results.push(cells.join('')); return; }
    for (const v of candidates){ cells[best] = v; solve(); }
    cells[best] = '';
  }
  solve();
  return results;
}

(async () => {
  for (const diff of ['EASY','NORMAL','HARD']){
    const g = fixture('nine_mens_morris', diff);
    try{
      g.emit('click',40,40);
      assert.equal(g.runtime.getScore(),1);
      assert.deepEqual(g.rewards,[[1,'place']]);
      g.runtime.stop();
      await g.advance(600);
      assert.equal(g.runtime.getScore(),1, 'AI turn must not happen during pause');
      g.runtime.start();
      await g.advance(600);
      assert.equal(g.runtime.getScore(),0, 'AI must place a first stone after resume');
    } finally{ g.close(); }
  }

  const cases = [...source('sudoku').matchAll(/solution: '(\d+)',\s+mask: '(\d+)'/g)];
  assert.equal(cases.length,9);
  for (const [, solution, mask] of cases)
    assert.deepEqual(sudokuSolutions(solution, mask),[solution], 'Sudoku mask must yield one solution');
  {
    const g = fixture('sudoku','EASY',1);
    try{
      const cells = [...g.root.querySelectorAll('[data-index]')];
      const original = cases[0][1];
      const digits = {};
      cells.forEach((c,i) => { if(c.textContent) digits[original[i]]=c.textContent; });
      cells.forEach((c,i) => { if(!c.textContent){ c.click(); g.key(digits[original[i]]); } });
      assert.ok(g.rewards.some(([,t]) => t === 'clear'));
      g.btn('新しい盤面').click();
      assert.ok(cells.some(c => !c.textContent), 'New board must open from solved state');
    } finally{ g.close(); }
  }

  {
    const g = fixture('rubiks_cube','EASY',1);
    try{
      const corners = ['U8F2R0','U6F0L2','U0L0B2','U2B0R2','D2F8R6','D0F6L8','D6B8L6','D8B6R8'];
      const edges = ['U7F1','U5R1','U1B1','U3L1','D1F7','D5R7','D7B7','D3L7','F3L5','F5R3','B3R5','B5L3'];
      const cubies = [...corners,...edges];
      const types = cubies.map(key => key.match(/../g).map(([f]) => f).sort().join('')).sort();
      const stickers = cubies.map(key => key.match(/../g).map(([f,i]) => g.root.querySelector('[data-face="' + f + '"][data-index="' + i + '"]')));
      const cube = () => stickers.map(group => group.map(e => e.textContent).sort().join('')).sort();
      const check = () => assert.deepEqual(cube(),types,'Physical corner and edge color sets must survive face rotations');
      const allStickers = () => [...g.root.querySelectorAll('[data-face][data-index]')].map(e => e.textContent).join('');
      check();
      for (const face of ['L','U','F','D','B','R','L2',"L'"]){ g.btn(face).click(); check(); }
      const before = allStickers();
      g.runtime.stop();
      g.btn('L').click();
      g.runtime.start();
      assert.equal(allStickers(),before, 'Resume must preserve scrambled board');
    } finally{ g.close(); }
  }

  {
    const g = fixture('pinball');
    try{
      g.key(' ');
      await g.advance(750);
      g.key(' ', 'keyup');
      await g.advance(4200);
      assert.ok(Math.min(...g.balls.map(([,y]) => y)) < 120, 'Shot must reach the lane at the top');
      assert.ok(g.rewards.some(([,t]) => t === 'rollover' || t === 'bumper'));
      assert.ok(g.balls.some(([x,y]) => x < 380 && y < 300), 'Ball must leave the right-hand chute');
      assert.ok(!g.rewards.some(([,t]) => t === 'flipper'), 'Passive flipper contact is not a shot');
    } finally{ g.close(); }
  }

  // Guard against an unbounded DFS using a VM deadline, not a flaky benchmark.
  {
    const code = source('slitherlink');
    const core = code.slice(code.indexOf('  const difficultySettings'), code.indexOf('  function ensureStyles'));
    for (const [difficulty, seed] of [['EASY',8],['NORMAL',8],['HARD',3]]){
      const math = Object.create(Math); math.random = seeded(seed);
      const result = vm.runInNewContext(core + '\ngeneratePuzzle(diff);', { Math: math, diff:difficulty }, { timeout: 250 });
      assert.ok(result?.clues.every(row => row.every(v => Number.isInteger(v) && v >= 0 && v <= 3)));
    }
  }
  {
    const g = fixture('slitherlink','NORMAL',1);
    try{
      const edges = [...g.root.querySelectorAll('.slitherlink-edge')];
      const hit = i => {
        g.emit('pointerdown',0,0,edges[i]);
        g.emit('pointerup',0,0,edges[i]);
      };
      const path = [8,9,10,12,13,17,21,24,25,26,30,31,32,33,35,36,37,38,39,40,51,54,56,62,63,66,67,69,74,76,77,82];
      g.runtime.stop();
      path.forEach(hit);
      assert.deepEqual(g.rewards,[]);
      g.runtime.start();
      path.forEach(hit);
      assert.equal(g.rewards.length,1);
      assert.equal(g.rewards[0][0],150);
      assert.match(g.root.textContent,/完全なループ！/);
      hit(path[0]);
      assert.doesNotMatch(g.root.textContent,/完全なループ！/);
      hit(path[0]);
      assert.equal(g.rewards.length,1);
    } finally{ g.close(); }
  }

  {
    const g = fixture('minesweeper','EASY');
    try {
      const at = i => g.emit('click', 71*(i%9+0.5), 71*(Math.floor(i/9)+0.5));
      at(0);
      const opened = g.runtime.getScore();
      at(72);
      assert.equal(opened,8);
      assert.equal(g.runtime.getScore(),opened, 'A loss is not a timed clear');
      g.runtime.stop();
      g.root.querySelector('button').click();
      at(0);
      assert.equal(g.runtime.getScore(),opened,'In-game reset must not bypass pause');
    } finally{ g.close(); }
  }

  {
    const g = fixture('number_link','NORMAL',1);
    try {
      const canvas = g.root.querySelector('canvas');
      const size = Math.floor((canvas.width-48)/6);
      const move = (event,i) => g.emit(event,canvas.width/2 + (i%6-2.5)*size, canvas.height/2 + (Math.floor(i/6)-2.5)*size);
      const used = () => g.root.textContent.match(/使用マス(\d+)/)?.[1];
      move('pointerdown',19);
      [13,14,15].forEach(i=>move('pointermove',i));
      move('pointerup',15);
      assert.equal(used(),'3','A foreign endpoint cannot be covered');
      move('pointerdown',15);move('pointermove',21);move('pointerup',21);
      assert.equal(used(),'5','A foreign endpoint remains a valid start');
    } finally { g.close(); }
  }

  {
    const g = fixture('match3');
    try{
      const colors = Array.from({ length:80 },(_,i) => g.fills.get([14+44*(i%8),38+44*Math.floor(i/8),36,36].join(',')));
      assert.ok(colors.every(Boolean));
      const fit = (c,i) => (i%8<6 && c[i]===c[i+1] && c[i]===c[i+2]) || (i<64 && c[i]===c[i+8] && c[i]===c[i+16]);
      let swap;
      outer: for(let i=0;i<80;i++) for (const j of [i+1,i+8]){
        if (j>=80 || (j===i+1 && i%8===7)) continue;
        const c=colors.slice(); [c[i],c[j]]=[c[j],c[i]];
        if(c.some((_,k)=>fit(c,k))){ swap=[i,j]; break outer; }
      }
      assert.ok(swap);
      function click(i){ g.emit('click',32+44*(i%8),56+44*Math.floor(i/8)); }
      swap.forEach(click);
      [72,73].forEach(click);
      g.runtime.stop();
      await g.advance(1000);
      assert.deepEqual(g.rewards,[],'No clear during pause');
      g.runtime.start();
      await g.advance(100);
      assert.equal(g.rewards.length,1,'Only one clear can settle');
      g.close();
      await g.advance(1000);
      assert.equal(g.rewards.length,1,'No delayed reward after destroy');
    } finally { g.window.close(); }
  }

  {
    const g = fixture('number_sum_sudoku');
    try {
      const cells = [...g.root.querySelectorAll('.numbersum-cell')];
      const solve = () => [0,2,6,8,10,14,16,17,22,24].forEach(i => cells[i].click());
      g.runtime.stop();
      solve();
      assert.equal(g.root.querySelectorAll('.circled').length,0);
      g.runtime.start();
      solve();
      assert.equal(g.rewards.length,1);
      assert.equal(g.rewards[0][0],220);
    } finally { g.close(); }
  }

  {
    const g = fixture('sugoroku_life');
    try {
      g.window.Math.random = () => 0.99;
      const roll = g.root.querySelector('.mini-sugoroku-roll');
      const step = () => g.root.querySelector('.mini-sugoroku-cell.active').dataset.step;
      roll.click();
      assert.equal(step(),'2');
      g.runtime.stop();
      await g.advance(3250);
      g.runtime.start();
      assert.equal(step(),'3');
      assert.equal(roll.disabled,true,'The first roll is still moving');
      roll.click();
      await g.advance(2400);
      assert.equal(step(),'7');
      assert.equal(roll.disabled,false);
    } finally { g.close(); }
  }

  console.log('MiniExp batch 2 regressions passed.');
})().catch(error => { console.error(error); process.exitCode=1; });
