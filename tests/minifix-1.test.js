const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { JSDOM } = require('jsdom');

function setup(file, expose){
  const dom = new JSDOM('<div id="game"></div>', { runScripts: 'outside-only', pretendToBeVisual: true });
  const { window } = dom;
  const root = window.document.querySelector('#game');
  const defs = new Map(), timers = new Map(), xp = [], canvasText = [];
  const ctx = new Proxy({}, {get: (_, key) => key === 'measureText'
    ? value => ({ width: String(value).length * 8 })
    : key === 'fillText' ? (...args) => canvasText.push(args)
    : () => ({ addColorStop() {} })});
  window.HTMLCanvasElement.prototype.getContext = () => ctx;
  window.ResizeObserver = class { observe(){} disconnect(){} };
  window.confirm = () => true;
  let ms = 0, seq = 0;
  window.setTimeout = (cb, delay) => { const id = ++seq; timers.set(id, { cb, at: ms + delay }); return id; };
  window.clearTimeout = id => timers.delete(id);
  // Static RAF in these tests: only explicit player/AI steps drive canvas render checks.
  window.requestAnimationFrame = () => 1;
  window.cancelAnimationFrame = () => {};
  window.registerMiniGame = def => defs.set(def.id, def);
  const filePath = path.join(__dirname, '..', 'games', file + '.js');
  let source = fs.readFileSync(filePath, 'utf8');
  if (expose){
    const [needle, statement] = expose;
    assert.ok(source.includes(needle));
    source = source.replace(needle, statement + '\n' + needle);
  }
  window.eval(source);
  const buttons = () => Array.from(root.querySelectorAll('button'));
  const button = (...texts) => buttons().find(b => texts.includes(b.textContent));
  const clock = (step = 0) => {
    const until = ms + step;
    for (let i = 0; i < 2000; i++){
      const next = [...timers].sort((a, b) => a[1].at - b[1].at)[0];
      if (!next || next[1].at > until){ ms = until; return; }
      timers.delete(next[0]); ms = next[1].at; next[1].cb();
    }
    assert.fail('Unbounded timer recursion');
  };
  const start = (id = file, difficulty = 'NORMAL') => {
    const rt = defs.get(id).create(root, (amount, meta) => { xp.push([amount, meta?.type]); return amount; }, { difficulty });
    rt.start();
    return rt;
  };
  const click = (x,y,w,h) => {
    const canvas = root.querySelector('canvas');
    if (w){
      canvas.getBoundingClientRect = () => ({ left: 0, top: 0, width: w, height: h });
      x *= w / canvas.width; y *= h / canvas.height;
    }
    canvas.dispatchEvent(new window.MouseEvent('click', { clientX:x, clientY:y, bubbles:true }));
  };
  return { dom, window, root, start, click, clock, xp, buttons, button, canvasText };
}

function board(n, fill = null){ return Array.from({length:n}, () => Array(n).fill(fill)); }

{
  const g = setup('mahjong', ['    return { start, stop, destroy, getScore };',
    '    window.fixture = { players, checkRonOnDiscard, getTurn: () => currentTurn };']);
  g.window.Math.random = () => 0.345;
  const rt = g.start('riichi_mahjong', 'EASY');
  const count = () => g.buttons().length - 4;
  assert.equal(count(), 14);
  g.clock(500);
  assert.equal(count(), 14, 'dealer must not draw twice');
  g.buttons()[0].click();
  assert.equal(count(), 13);
  assert.equal(g.window.fixture.getTurn(), 1);
  rt.stop();
  const before = g.root.textContent;
  g.clock(2400);
  assert.equal(g.root.textContent, before);
  rt.start();
  for (const next of [2, 3, 0]){ g.clock(600); assert.equal(g.window.fixture.getTurn(), next); }
  g.clock(300);
  assert.equal(count(), 14);

  const { players, checkRonOnDiscard } = g.window.fixture;
  const hand = 'm2 m3 m4 p2 p3 p4 s2 s3 s4 m6 m7 m8 p6'.split(' ').map(tile => tile + '-0');
  players.forEach(p => { p.hand = []; p.discards = []; p.riichi = false; p.furiten = false; });
  players[0].hand = hand;
  checkRonOnDiscard(1,'p6-1');
  const cancel = g.button('Cancel'), ron = g.button('Ron');
  assert.equal(ron.disabled, false, 'valid ron should await a choice');
  cancel.click();
  assert.equal(ron.disabled, true);
  assert.equal(players[0].furiten, true);
  assert.equal(g.window.fixture.getTurn(), 1, 'passing advances exactly once');
  players[0].furiten = false;
  checkRonOnDiscard(1,'p6-1');
  ron.click();
  assert.deepEqual(g.xp.filter(([,kind]) => kind === 'ron'), [[200,'ron']]);
  rt.destroy();
  g.clock(5000);
  assert.equal(g.xp.length, 1, 'destroy must cancel the pending result reward');
  g.dom.window.close();
}

{
  const g = setup('xiangqi');
  const rt = g.start();
  const cell = (x, y) => g.root.querySelector(`[data-x="${x}"][data-y="${y}"]`);
  for (const [x,y,u,v] of [[0,6,0,5],[4,3,4,4],[2,6,2,5],[4,4,4,5],[8,6,8,5],[4,5,3,5],[1,7,4,7]]){
    cell(x,y).click();cell(u,v).click();
  }
  const checked = g.root.textContent;
  assert.deepEqual(g.xp, [[35, undefined]], 'a cannon uses its own side as the screen');
  cell(0,3).click();cell(0,4).click();
  assert.equal(g.root.textContent, checked, 'a non-evasion cannot clear check');
  rt.stop();rt.start();
  assert.equal(g.root.textContent, checked);
  rt.destroy();g.dom.window.close();
}

for (const [id, moves, size] of [
  ['checkers', [38.75,356.25,96.25,298.75], [272,295]],
  ['shogi', [312,440,312,376], [342,342]],
]){
  const g = setup(id), rt = g.start();
  const move = () => { g.click(...moves.slice(0,2),...size);g.click(...moves.slice(2),...size); };
  move();
  assert.equal(g.xp[0][0], 1, id + ' must accept CSS-scaled clicks');
  rt.stop();
  const drawsAtStop = g.canvasText.length;
  g.clock(800);
  assert.equal(g.canvasText.length, drawsAtStop, id + ' AI must not run during pause');
  rt.start(); g.clock(800);
  if (id === 'shogi'){
    const restart = g.button('リスタート', 'Restart');
    restart.click();move();restart.click();
    const drawsAtRestart = g.canvasText.length;
    g.clock(800);
    assert.equal(g.canvasText.length, drawsAtRestart, 'previous shogi match must not play on the restarted board');
  }
  rt.destroy();g.dom.window.close();
}

{
  const g = setup('shogi', ['  function create(root, awardXp, opts){',
    '  window.fixture = { createPiece, generateLegalMoves };']);
  const { createPiece, generateLegalMoves } = g.window.fixture, b = board(9);
  for (const [x,y,type,owner] of [[4,0,'K','b'],[3,0,'L','b'],[5,0,'L','b'],[3,1,'P','b'],[5,1,'P','b'],[4,2,'G','w'],[4,8,'K','w']]){
    b[y][x] = createPiece(type,owner,false);
  }
  const dropsAt41 = (brd) => generateLegalMoves(brd,{b:{},w:{P:1}},'w').filter(m => m.drop && m.to.x === 4 && m.to.y === 1);
  assert.equal(dropsAt41(b).length, 0, 'pawn drop mate not legal');
  b[0][3] = null;
  assert.equal(dropsAt41(b).length, 1, 'checking pawn drop remains legal when opponent can escape');
  g.dom.window.close();
}

{
  const g = setup('chess', ['  function createInitialBoard(){',
    '  window.fixture = { insufficientMaterial, generateLegalMoves, applyMoveOn, isKingInCheck };']);
  const f = g.window.fixture, b = board(8);
  b[7][0]='k';b[6][2]='K';b[5][2]='N';b[4][3]='N';
  assert.equal(f.insufficientMaterial(b), false);
  const move = f.generateLegalMoves(b,'w').find(m => m.toX === 1 && m.toY === 5 && m.fromX === 3 && m.fromY === 4);
  const next = f.applyMoveOn(b, move);
  assert.equal(f.isKingInCheck(next, 'b'), true);
  assert.equal(f.generateLegalMoves(next, 'b').length, 0);
  g.dom.window.close();
}

{
  const g = setup('stone_board_games', ['  for (const cfg of GAME_CONFIGS){',
    '  window.fixture = { detectRenjuFoul, chooseAiMove, cfg: GAME_CONFIGS.find(game => game.renju) };']);
  const { detectRenjuFoul, chooseAiMove, cfg } = g.window.fixture;
  const b = board(15,0);
  for (const [x,y] of [[1,0],[2,0],[3,0],[0,1],[0,2],[0,3]]) b[y][x]=1;
  assert.equal(detectRenjuFoul(b,cfg,0,0,1)?.type, 'renju_double_four');
  b[3][0]=0;
  assert.equal(detectRenjuFoul(b,cfg,0,0,1),null,'only one four is legal');
  const line = board(15,0);
  for (const x of [3,4,6]) line[7][x] = 1;
  assert.equal(detectRenjuFoul(line,cfg,5,7,1),null,'the two ends of one straight four count once');
  line[7][2]=-1;
  line[7][5]=1;
  assert.equal(chooseAiMove(line,cfg,'HARD').x,7,'forced block is preserved before pruning');
  assert.equal(chooseAiMove(line,cfg,'HARD').y,7);
  line[7][8]=1;
  assert.equal(detectRenjuFoul(line,cfg,7,7,1)?.type,'renju_overline');
  const three = board(15,0);
  for (const [x,y] of [[6,7],[8,7],[7,6],[7,8]]) three[y][x]=1;
  assert.equal(detectRenjuFoul(three,cfg,7,7,1)?.type,'renju_double_three');
  g.dom.window.close();
}

{
  const g = setup('backgammon', ['    newGame();\n    resizeCanvas();',
    '    window.fixture = { state, buildLegalMoves, performMove };']);
  const rt = g.start();
  const { state, buildLegalMoves, performMove } = g.window.fixture;
  const label = (moves) => Array.from(moves, m => m.die);
  state.board = Array.from({length:24},()=>({ owner:null,count:0 }));
  state.board[3] = { owner:'player',count:1 };
  state.board[0] = { owner:'ai',count:2 };
  state.board[22] = { owner:'ai',count:13 };
  state.movesLeft = [1,2];
  state.playerOff = 14;
  assert.deepEqual(label(buildLegalMoves()),[2],'only one usable die means choose the higher die');
  state.board[18] = { owner:'ai',count:5 };
  state.movesLeft = [1,6];
  state.playerBar = 2;
  state.playerOff = 12;
  state.awaitingRoll = false;
  g.window.Math.random = () => 0.99;
  const [entry] = buildLegalMoves();
  assert.equal(entry.from,'bar');
  performMove(entry);
  assert.equal(state.playerBar,1);
  assert.equal(state.currentPlayer,'player');
  assert.equal(state.awaitingRoll,true,'impossible remaining die must yield the turn; the AI then completes its turn');
  rt.destroy();g.dom.window.close();
}

{
  const g = setup('card_battle');
  g.window.Math.random = () => 0.1;
  const rt = g.start();
  g.clock(500);
  const end = g.button('ターン終了','End Turn');
  end.click(); end.click(); g.clock(450);
  assert.equal(g.root.textContent.includes('ターン2 / '),true,'turn ended once');
  assert.equal(end.disabled,true);
  const reset = g.button('新しいデュエル','New Duel');
  reset.click();reset.click();g.clock(500);
  assert.equal(g.root.textContent.includes('ターン1 / '),true,'only the new duel advances');
  assert.equal(end.disabled,false);
  rt.destroy();g.dom.window.close();
}

{
  const g = setup('go'), rt = g.start();
  g.click(240,240);
  assert.equal(rt.getRecordScore(),undefined);
  rt.destroy();g.clock(700);
  assert.deepEqual(g.xp,[[1,'place']]);
  g.dom.window.close();
}

console.log('MiniExp 1 regression fixtures passed.');
