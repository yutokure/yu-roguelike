/* Run with installed Playwright: CHROMIUM_PATH=/path/to/chromium node --test tests/minifix-3-browser.js */
const assert = require('node:assert/strict');
const { before, after, test } = require('node:test');
const fs = require('node:fs/promises');
const http = require('node:http');
const path = require('node:path');
const { chromium } = require('playwright');

const root = path.resolve(process.env.MINIFIX_ROOT || path.join(__dirname, '..'));
const types = { '.html':'text/html', '.js':'text/javascript', '.json':'application/json',
  '.css':'text/css', '.svg':'image/svg+xml', '.woff2':'font/woff2' };
let server, origin, browser;
before(async () => {
  server = http.createServer(async (req, res) => {
    try {
      const name = new URL(req.url, 'http://localhost').pathname;
      const file = path.resolve(root, '.' + decodeURIComponent(name));
      if (!file.startsWith(root + path.sep) || req.method !== 'GET') {
        res.writeHead(404).end();
        return;
      }
      const data = await fs.readFile(file);
      res.writeHead(200, { 'content-type': types[path.extname(file)] || 'application/octet-stream' });
      res.end(data);
    } catch { res.writeHead(404).end(); }
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  origin = 'http://127.0.0.1:' + server.address().port;
  browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || undefined,
    args: ['--disable-dev-shm-usage','--mute-audio']
  });
});
after(async () => {
  await browser?.close();
  server?.close();
});

async function exercise(id, body, fixture, prepare) {
  const page = await browser.newPage({ locale:'ja-JP', viewport:{ width:1366, height:768 },
    reducedMotion:'reduce', serviceWorkers:'block' });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('dialog', dialog => dialog.dismiss());
  try {
    await page.route('**/*', async route => {
      const url = new URL(route.request().url());
      if (url.origin !== origin) return route.abort();
      if (fixture && url.pathname === '/games/' + fixture.file + '.js') {
        let source = await fs.readFile(path.join(root, url.pathname.slice(1)), 'utf8');
        for (const [find, replace] of fixture.replacements || []) {
          assert.ok(source.includes(find), 'fixture source changed: ' + find);
          source = source.replace(find, replace);
        }
        if (fixture.observe) {
          const offset = source.indexOf('{', source.indexOf('function create(')) + 1;
          source = source.slice(0, offset) + 'window.inspectMini = () => (' + fixture.observe + ');' + source.slice(offset);
        }
        return route.fulfill({ contentType:'text/javascript', body:source });
      }
      return route.continue();
    });
    await page.goto(origin + '/index.html', { waitUntil:'load' });
    await page.locator('#tab-button-miniexp').click();
    await page.waitForFunction(() => document.querySelector('#miniexp-list>div'));
    await prepare?.(page);
    await page.evaluate(id => {
      const index = MINIEXP_MANIFEST.findIndex(d => d.id === id);
      document.querySelector('#miniexp-list').children[index].querySelector('button:not(.miniexp-favorite-btn)').click();
      document.querySelector('#miniexp-start').click();
    }, id);
    await page.waitForFunction(() => !document.querySelector('#miniexp-quit').disabled);
    const q = page.locator('#miniexp-container');
    const key = k => page.keyboard.press(k);
    const click = text => q.getByText(text, { exact:true }).first().click();
    const read = () => page.evaluate(() => structuredClone(window.inspectMini?.()));
    const record = () => page.evaluate(id => getGameStateSnapshot().miniExp.records[id] || {}, id);
    const toolbar = async name => {
      const button = page.locator('#miniexp-' + name);
      await button.click();
      // Exercise game input, not the focused browser button's Space shortcut.
      await button.evaluate(e => e.blur());
    };
    const xp = async () => (await record()).totalExpEarned || 0;
    const hold = async (k, ms) => {
      await page.keyboard.down(k);
      await page.waitForTimeout(ms);
      await page.keyboard.up(k);
    };
    await body({ page, q, key, click, read, record, toolbar, xp, hold });
    assert.deepEqual(errors, []);
  } finally { await page.close(); }
}

test('Bomberman #761: can leave the spawn, evade a bomb, and safely resolve a chain', async () => {
  await exercise('bomberman', async ({page, key, read, hold}) => {
    const initial = await read();
    assert.deepEqual(initial.player, [1.5, 1.5]);
    await key('Space');
    // Place a second bomb along the open leg, then move around the corner.
    await hold('ArrowRight', 740);
    assert.ok((await read()).player[0] >= 3.1);
    await key('Space');
    assert.equal((await read()).bombs, 2);
    await hold('ArrowDown', 500);
    await page.waitForFunction(() => inspectMini().bombs < 2, null, { timeout:4000 });
    const afterFirstBlast = await read();
    assert.equal(afterFirstBlast.bombs, 0, 'the first explosion consumes both bombs');
    assert.equal(afterFirstBlast.lives, 2, 'the chain hits once, then respawns');
    assert.deepEqual((await read()).player, [1.5, 1.5]);

    await key('Space');
    await hold('ArrowRight', 740);
    await hold('ArrowDown', 420);
    assert.ok((await read()).player[1] > 2.2);
    await page.waitForFunction(() => inspectMini().bombs === 0, null, { timeout:4000 });
    assert.equal((await read()).lives, 2, 'escape route leaves the blast');
  }, { file:'bomberman', observe:'({player:[players[0].x,players[0].y],bombs:bombs.length,lives})',
    replacements:[['const rand = mulberry32(Date.now() & 0xffffffff);','const rand = mulberry32(20);']] });
});

for (const [id, file, observe, replacements] of [
  ['tetris','tetris','({ended,running,grid})',[]],
  ['falling_puyos','puyo','({ended,running,grid})',[
    ['function randColor(){ return Math.floor(Math.random() * config.colors); }',
     'let fixtureColor = 0; function randColor(){ return (fixtureColor++) % 2; }']
  ]]
]) {
  test(id + ': pause blocks drops, top-out stops input and EXP', async () => {
    await exercise(id, async ({key, read, toolbar, xp}) => {
      await key('Space');
      const before = await read();
      const earned = await xp();
      assert.ok(earned > 0);
      await toolbar('pause');
      await key('Space');
      assert.deepEqual((await read()).grid,before.grid);
      assert.equal(await xp(), earned);
      await toolbar('pause');
      for (let i=0; i<32 && !(await read()).ended; i++) await key('Space');
      assert.equal((await read()).ended,true);
      const finished = await xp();
      await key('Space');
      assert.equal(await xp(),finished);
    }, { file, observe, replacements });
  });
}

test('Puyo progress records are numeric for the host', async () => {
  await exercise('falling_puyos', async ({key, toolbar, record}) => {
    await key('Space');
    await key('Space');
    await toolbar('quit');
    assert.equal((await record()).bestScore,4);
  }, { file:'puyo', replacements:[['function randColor(){ return Math.floor(Math.random() * config.colors); }',
                                  'function randColor(){ return 0; }']] });
});

for (const [id, file] of [['game2048','2048'],['falling_2048','falling_2048']]) {
  test(id + ': resume the current board, do not consume input while stopped', async () => {
    await exercise(id, async ({q,key,read,toolbar}) => {
      await q.locator('button').first().click();
      await key(id === 'game2048' ? 'ArrowLeft' : 'Space');
      const board = (await read()).board;
      await toolbar('pause');
      await key('ArrowRight');
      await key('Space');
      assert.deepEqual((await read()).board,board);
      await toolbar('pause');
      assert.deepEqual((await read()).board,board);
      await key('ArrowRight');
      if (id === 'falling_2048') await key('Space');
      assert.notDeepEqual((await read()).board,board);
    }, { file, observe:'({board,running})', replacements:file === '2048' ?
      [['addRand(); addRand();','board[0][0]=2; board[0][1]=2;']] : [] });
  });
}

test('Sokoban: stop prevents moves, resume restores key focus and clear records', async () => {
  await exercise('sandbox_sokoban', async ({q,click,key,toolbar,xp,record}) => {
    await q.locator('textarea').fill(JSON.stringify({ width:8,height:6,player:[1,1],crates:[[3,1]],goals:[[4,1]],walls:[] }));
    await click('インポート');
    await click('プレイ');
    await key('ArrowRight');
    await toolbar('pause');
    await key('ArrowRight');
    assert.equal(await xp(),0);
    await toolbar('pause');
    await key('ArrowRight');
    assert.equal(await xp(),125);
    await toolbar('quit');
    assert.equal((await record()).bestScore,1);
  });
});

test('Sugoroku #753/#810: close during branch, end rewards once', async () => {
  await exercise('sandbox_sugoroku', async ({q,click,toolbar,record,xp}) => {
    await click('サイコロを振る');
    assert.match(await q.innerText(),/進む先を選択/);
    await toolbar('quit');
    assert.equal(await q.locator('*').count(),0);
    assert.equal((await record()).totalPlays,1);
    await toolbar('start');

    await click('サイコロを振る');
    await q.getByRole('button',{name:'チャンス', exact:true}).last().click();
    assert.equal(await xp(),80);
    for (let i=0;i<3;i++) await click('サイコロを振る');
    assert.equal(await xp(),80);
    assert.match(await q.innerText(),/リセットで再スタート/);
    const json = q.locator('textarea').last();
    const board = JSON.parse(await json.inputValue());
    board.nodes.find(n => n.effectType === 'exp').effectValue = 25_001;
    board.nodes.find(n => n.effectType === 'reward').effectValue = 900_000;
    await json.fill(JSON.stringify(board));
    await click('インポート');
    const normalized = JSON.parse(await json.inputValue());
    assert.equal(normalized.nodes.find(n => n.effectType === 'exp').effectValue,10_000);
    assert.equal(normalized.nodes.find(n => n.effectType === 'reward').effectValue,400_000);
  }, { file:'sandbox_sugoroku', replacements:[
    ['const roll = 1 + Math.floor(Math.random() * sides);','const roll = Math.min(3, sides);']
  ] });
});

test('Triomino #755/#811: second-player R rotates, resume preserves match, CPU cannot award itself XP', async () => {
  await exercise('triomino_columns', async ({page,q,key,read,toolbar,xp}) => {
    await clickMode('VS.2P');
    const original = await read();
    await key('r');
    assert.equal((await read()).mode,'VS_2P');
    assert.notEqual((await read()).rotation,original.rotation);
    await toolbar('pause');
    const paused = await read();
    await key('a');
    assert.equal((await read()).x,paused.x);
    await toolbar('pause');
    await key('a');
    assert.notEqual((await read()).x,paused.x);
    await toolbar('restart');
    await clickMode('VS.RIVAL');
    const before = await xp();
    await q.getByRole('button').filter({hasText:/1\. カラクリン/}).click();
    // Fixture makes the human top out on the first update, isolating the award.
    await page.waitForFunction(() => !inspectMini().running, null, { timeout:3000 });
    assert.match(await q.innerText(),/敗北/);
    assert.equal(await xp(),before);

    function clickMode(name){ return q.getByRole('button').filter({hasText:name}).first().click(); }
  }, { file:'triomino_columns',
    observe:'({mode:currentMode, running, rotation:boards[1]?.current?.rotation,x:boards[1]?.current?.x})',
    replacements:[
      ['boards.push(player, rival);','boards.push(player, rival); player.alive = false;']
    ] });
});

test('Watermelon #812: moving pair contacts merge exactly once, even with a third touching fruit', async () => {
  await exercise('watermelon_stack', async ({page,key,read,xp}) => {
    await page.waitForFunction(() => inspectMini().fruitCount === 2, null, { timeout:2000 });
    assert.equal((await read()).merges,1);
    assert.equal(await xp(),2);
    await key('p');
    await key('Space');
    assert.equal((await read()).fruitCount,2);
  }, { file:'watermelon_stack',
    observe:'({ fruitCount:fruits.length, merges })',
    replacements:[['    resize();\n    ensurePreview();', `    resize();
    fruits = [makeFruit(0, 170, 360), makeFruit(0, 205, 360), makeFruit(0, 240, 360)];
    for (const fruit of fruits) fruit.ready = true;
    ensurePreview();`]] });
});

test('Random #813: repeat the winning sector and cancel an unfinished spin at exit', async () => {
  await exercise('random_tool', async ({page,q,click,toolbar,xp}) => {
    await click('ルーレット');
    await page.waitForFunction(() => document.querySelector('.mini-random-tool__roulette-wheel')?.dataset.segmentCount === '3');
    const angle = () => q.locator('.mini-random-tool__roulette-wheel').evaluate(e => Number(e.style.transform.match(/rotate\((-?[\d.]+)/)[1]));
    for (const expected of [250,500]) {
      await click('ルーレットを回す');
      await page.waitForFunction(expected => getGameStateSnapshot().miniExp.records.random_tool?.totalExpEarned === expected, expected);
      const stopAngle = await angle();
      assert.ok(stopAngle <= -120 && stopAngle >= -240);
    }
    await click('ルーレットを回す');
    await toolbar('quit');
    await page.waitForTimeout(800);
    assert.equal(await xp(),500);
  }, null, page => page.evaluate(() => { Math.random = () => 0.45; }));
});

test('Random #819: Web Crypto is used and the generated value is not saved', async () => {
  await exercise('random_tool', async ({page,q,click,toolbar}) => {
    await click('ランダムテキスト');
    await click('パスワードを生成');
    const result = q.locator('.mini-random-tool__result-box');
    assert.equal((await result.innerText()).length,16);
    assert.ok(await page.evaluate(() => cryptoCalls >= 16));
    assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('mini_random_tool_state_v1')).textOptions.lastResult), '');
    await toolbar('quit');
    await toolbar('start');
    assert.match(await result.innerText(),/生成するとここに/);
  }, null, page => page.evaluate(() => {
    localStorage.setItem('mini_random_tool_state_v1', JSON.stringify({ textOptions:{ lastType:'password',lastResult:'old-demo' } }));
    const read = crypto.getRandomValues.bind(crypto);
    window.cryptoCalls = 0;
    crypto.getRandomValues = buffer => { ++window.cryptoCalls; return read(buffer); };
  }));
});

test('Notepad #814: r types a character, internal close preserves draft and updates host', async () => {
  await exercise('notepad', async ({page,q,key,click,toolbar,record}) => {
    const input = q.locator('textarea');
    await input.fill('let');
    await key('r');
    assert.equal(await input.inputValue(),'letr');
    await click('×');
    assert.equal(await page.locator('#miniexp-start').isEnabled(),true);
    assert.equal(await page.locator('#miniexp-quit').isDisabled(),true);
    assert.equal((await record()).totalPlays,1);
    await toolbar('start');
    assert.equal(await input.inputValue(),'letr');
  });
});

test('Maze #785: keep the same board and steps through pause', async () => {
  await exercise('maze', async ({key,read,toolbar}) => {
    const initial = await read();
    const k = initial.grid[1][2] === 0 ? 'd' : 's';
    await key(k);
    const moving = await read();
    assert.equal(moving.steps,1);
    assert.notDeepEqual(moving.player,initial.player);
    await toolbar('pause');
    await key(k);
    assert.deepEqual(await read(),moving);
    await toolbar('pause');
    assert.deepEqual(await read(),moving);
    await key(k === 'd' ? 'a' : 'w');
    assert.equal((await read()).steps,2);
    assert.deepEqual((await read()).player,initial.player);
  }, { file:'maze', observe:'({ grid:mazeState.grid, steps:mazeState.steps, player:mazeState.player })' });
});

test('Jigsaw #785: placed pieces stay locked and timer resumes', async () => {
  await exercise('jigsaw_puzzle', async ({page,q,read,toolbar}) => {
    await page.waitForFunction(() => inspectMini().pieceCount === 12);
    await q.locator('canvas').last().evaluate(e => e.parentElement.scrollIntoView({block:'center',behavior:'instant'}));
    const move = async () => {
      const points = await q.evaluate(c => {
        for (const e of [...c.querySelectorAll('canvas')].reverse()) {
          const a = e.__piece;
          if (!a || a.locked) continue;
          const rect = e.getBoundingClientRect();
          for (const rx of [0.5,0.3,0.7,0.15,0.85]) for (const ry of [0.5,0.3,0.7,0.15,0.85]){
            const x = rect.x + rect.width * rx, y = rect.y + rect.height * ry;
            if (document.elementFromPoint(x,y) !== e) continue;
            return [x,y,x+a.targetX-a.x,y+a.targetY-a.y];
          }
        }
      });
      assert.ok(points);
      await page.mouse.move(points[0],points[1]);
      await page.mouse.down();
      await page.mouse.move(points[2],points[3],{steps: 3});
      await page.mouse.up();
    };
    await move();
    assert.equal((await read()).correct,1);
    await toolbar('pause');
    const elapsed = (await read()).elapsed;
    await page.waitForTimeout(180);
    assert.equal((await read()).elapsed,elapsed);
    await toolbar('pause');
    assert.equal((await read()).correct,1);
    await page.waitForFunction(elapsed => inspectMini().elapsed > elapsed, elapsed);
    await q.locator('canvas').last().evaluate(e => e.parentElement.scrollIntoView({block:'center',behavior:'instant'}));
    await move();
    assert.equal((await read()).correct,2);
  }, { file:'jigsaw_puzzle', observe:'({correct:correctPieces,elapsed:elapsedMs,pieceCount:pieces.length})' });
});

test('Arrow Escape: paused time is retained and final time is not counted twice', async () => {
  await exercise('arrow_escape', async ({page,q,read,toolbar}) => {
    await page.waitForTimeout(150);
    await toolbar('pause');
    const elapsed = (await read()).elapsed;
    assert.ok(elapsed >= 150);
    await page.waitForTimeout(150);
    assert.equal((await read()).elapsed,elapsed);
    await toolbar('pause');
    assert.equal((await read()).elapsed,elapsed);
    await q.evaluate(container => {
      const tiles = Array.from(container.querySelectorAll('div[role=button]')).map(e=>{
        const b=e.getBoundingClientRect();
        return { e, x:Math.round(b.x), y:Math.round(b.y), d:e.innerText };
      });
      const open = a => !tiles.some(b => a !== b && ({
        '←': a.y===b.y && a.x>b.x, '→': a.y===b.y && a.x<b.x,
        '↑': a.x===b.x && a.y>b.y, '↓': a.x===b.x && a.y<b.y
      })[a.d]);
      while (tiles.length) {
        const next = tiles.findIndex(open);
        if (next < 0) throw new Error('puzzle has no free arrow');
        tiles.splice(next,1)[0].e.click();
      }
    });
    const final = await read();
    assert.equal(final.running,false);
    assert.equal(final.best,final.elapsed);
    assert.equal(final.shown,final.formatted);
  }, { file:'arrow_escape',
    observe:'({ elapsed:elapsedMs, running, best:bestTimeMs, shown:timeInfo.value.textContent, formatted:formatTime(elapsedMs) })' });
});

for (const [id, file, replacement] of [
  ['game2048','2048',['addRand(); addRand();','board[0][0]=1024; board[0][1]=1024;']],
  ['falling_2048','falling_2048',['spawnTile();\n      start();',
    'spawnTile();\n      board[N-1][current.x]=1024; current.value=1024;\n      start();']]
]) {
  test(id + ': 2048 achievement finishes with a success result', async () => {
    await exercise(id, async ({page,q,key,read,xp}) => {
      await q.locator('select').selectOption('4');
      await q.locator('button').first().click();
      await key(id==='game2048'?'ArrowLeft':'Space');
      assert.deepEqual(await read(),{ended:true,running:false,maxTile:2048});
      assert.ok(await xp() >= 788 && await xp() < 789);
      if (id==='game2048') assert.match(await q.innerText(),/2048達成/);
      else {
        await page.waitForFunction(() => window.lastGameResult !== '');
        assert.match(await page.evaluate(() => window.lastGameResult),/2048達成/);
      }
    }, { file, observe:'({ended,running,maxTile})', replacements:[replacement] }, page => page.evaluate(() => {
      window.lastGameResult = '';
      const original = CanvasRenderingContext2D.prototype.fillText;
      CanvasRenderingContext2D.prototype.fillText = function(text,...args){
        if (this.canvas.closest('#miniexp-container') && /2048達成|ゲームオーバー/.test(text)) window.lastGameResult = text;
        return original.call(this,text,...args);
      };
    }));
  });
}
