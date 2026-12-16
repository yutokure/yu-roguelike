const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
const { JSDOM } = require('jsdom');

// Simulated time advances real input handlers and game loops, without sleeping.
// Read-only probes are inserted into the in-memory copy, never into shipped code.
function setup(file, marker, probe, fn, random, difficulty = 'NORMAL') {
  const dom = new JSDOM('<div id="root"></div>', { runScripts: 'outside-only', url: 'http://localhost' });
  const w = dom.window;
  const root = w.document.getElementById('root');
  let now = 1000, seq = 0, definition;
  const frames = new Map(), timers = new Map(), awards = [];
  let seed = 187;
  w.Math.random = random || (() => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  });
  w.performance.now = () => now;
  w.requestAnimationFrame = callback => { frames.set(++seq, callback); return seq; };
  w.cancelAnimationFrame = id => frames.delete(id);
  w.setTimeout = (callback, delay) => { timers.set(++seq, [callback, now + delay]); return seq; };
  w.clearTimeout = id => timers.delete(id);
  w.HTMLCanvasElement.prototype.getContext = () => new Proxy({}, {
    get: (_, key) => key === 'measureText' ? () => ({ width: 0 }) :
      /Gradient$/.test(String(key)) ? () => ({ addColorStop() {} }) : () => {},
  });
  w.HTMLCanvasElement.prototype.getBoundingClientRect = function () {
    return { left: 0, top: 0, width: this.width, height: this.height };
  };
  const advance = (count, ms = 20) => {
    for (let i = 0; i < count; i++){
      now += ms;
      for (const [id, [cb, due]] of [...timers]){
        if (due <= now && timers.delete(id)) cb();
      }
      for (const [id, cb] of [...frames]){
        if (frames.delete(id)) cb(now);
      }
    }
  };
  const emit = (code, type) => w.document.dispatchEvent(new w.KeyboardEvent(type, {
    key: code === 'Space' ? ' ' : code.startsWith('Key') ? code.slice(3).toLowerCase() : code,
    code, bubbles: true, cancelable: true
  }));
  const down = code => emit(code, 'keydown');
  const up = code => emit(code, 'keyup');
  const tap = code => { down(code); up(code); };
  const point = (type, x, y, target = root.querySelector('canvas')) => target.dispatchEvent(new w.MouseEvent(type, {
    clientX: x, clientY: y, bubbles: true, cancelable: true
  }));
  w.registerMiniGame = def => { definition = def; };
  const source = fs.readFileSync(path.join(__dirname, '..', 'games', file + '.js'), 'utf8');
  const needle = '    ' + marker;
  assert.equal(source.split(needle).length, 2, file + ' probe anchor');
  w.eval(source.replace(needle, '    window.probe = () => (' + probe + ');\n' + needle));
  const rt = definition.create(root, (n, meta) => { awards.push([n, meta?.type, meta]); return n; }, { difficulty });
  try {
    rt.start();
    advance(1);
    fn({ w, root, rt, awards, advance, point, tap, down, up, frames, timers, get: w.probe, now: () => now });
  } finally {
    rt.destroy();
    dom.window.close();
  }
}

test('bowling: pause preserves CPU pending turn, ten frames finish, no payout again', () => {
  for (const value of [0.001, 0.5]) setup('bowling', 'return { start, stop, destroy, getScore };',
    '{ playerFrames, cpuFrames, frameIndex, turn, ended, throwBtn, resetBtn }', ({ rt, get, awards, advance, timers }) => {
      const roll = () => { for (let j = 0; j < 4; j++) get().throwBtn.click(); };
      roll(); roll();
      assert.equal(get().turn, 'cpu');
      rt.stop();
      assert.equal(timers.size, 0);
      advance(150);
      assert.equal(get().cpuFrames[0].rolls.length, 0);
      rt.start();
      advance(300);
      assert.equal(get().frameIndex, 1);
      for (let i = 1; i < 10; i++){
        let rolls = 0;
        while (get().turn === 'player' && get().frameIndex === i && rolls++ < 3) roll();
        advance(300);
      }
      assert.equal(get().ended, true);
      assert.equal(get().cpuFrames[9].rolls.length, 3, 'CPU gets bonus roll after last-frame strike or spare');
      if (value === 0.001) assert.deepEqual(Array.from(get().cpuFrames[9].rolls.slice(0, 2)), [8, 2]);
      else assert.equal(get().cpuFrames[9].rolls[0], 10);
      const n = awards.length;
      rt.stop(); rt.start(); advance(300);
      assert.equal(awards.length, n);
      assert.equal(get().throwBtn.disabled, true);
      assert.equal(get().resetBtn.disabled, false);
      get().resetBtn.click();
      assert.equal(get().ended, false);
    }, () => value);
});

test('virus bottle: blocked entry ends; paused or finished keys cannot change board', () => {
  setup('virus_buster', 'return { start, stop, destroy, getScore, getRecordScore: () => totalVirusCleared };',
    '{ ended, current }', ({ get, rt, tap, awards, advance }) => {
      rt.stop();
      const id = get().current.id;
      tap('Space'); advance(50);
      assert.equal(get().current.id, id);
      assert.equal(awards.length, 0);
      rt.start();
      for (let i = 0; i < 20; i++) tap('Space');
      assert.equal(get().ended, true);
      assert.equal(get().current, null);
      const n = awards.length;
      rt.start(); advance(60);
      assert.equal(awards.length, n);
      tap('KeyR');
      assert.equal(get().ended, false);
      assert.equal(rt.getRecordScore(), 0);
    });
});

test('Sichuan: outer-border turns, rapid selection, double click, and destroy during highlight', () => {
  const play = ({ get, point, awards, rt, advance, timers }) => {
    const cell = x => point('click', 10 + (x - 0.5) * 50, 80);
    const { board, canConnect } = get();
    assert.ok(canConnect(1, 1, 3, 1));
    cell(1); cell(3); cell(3); cell(2);
    assert.deepEqual(Array.from(board[1].slice(1, 5)), [0, 2, 0, 2]);
    assert.equal(awards.length, 1);
    advance(8);
    cell(2); cell(4);
    assert.equal(awards.length, 2);
    rt.stop();
    assert.equal(timers.size, 0);
    advance(20);
    assert.equal(awards.length, 2);
    rt.start();
    cell(5); cell(6);
    assert.equal(awards.length, 3);
    rt.destroy(); advance(25);
    assert.equal(awards.length, 3);
  };
  const random = [0, 0.014, 0];
  setup('sichuan', 'return { start, stop, destroy, getScore };', '{ board, canConnect }', play, () => random.shift() ?? 0);
  setup('sichuan', 'return { start, stop, destroy, getScore };',
    '{ board, hasMoves, shuffleRemaining }', ({ get }) => {
      const { board, hasMoves, shuffleRemaining } = get();
      board.forEach(row => row.fill(0));
      board[2][2] = board[3][3] = 1;
      board[2][3] = board[3][2] = 2;
      assert.equal(hasMoves(), false);
      shuffleRemaining();
      assert.equal(hasMoves(), true);
    }, () => 0);
});

test('Aurora Circuit: AI laps, no starting-line shuttle lap, resume keeps progress', () => {
  setup('topdown_race', 'return { start, stop, destroy, getScore };',
    '{ state, player, aiCars, totalTime, cx, cy, trackRadius, lapMeter }', ({ get, advance, down, up, rt, awards, frames }) => {
      assert.ok(get().aiCars.every((car, index) => car.progress === 0.8 - index * 0.05));
      advance(2150, 50);
      assert.ok(get().aiCars.every(car => car.lap === 4 && car.finishTime > 0));
      for(let i=0; i<4; i++){
        down('ArrowDown'); for(let j=0; j<140 && get().player.progress<0.8;j++) advance(1); up('ArrowDown');
        assert.equal(get().lapMeter.value.textContent, '0%');
        down('ArrowUp'); for(let j=0; j<140 && get().player.progress>0.8;j++) advance(1); up('ArrowUp');
      }
      assert.equal(rt.getScore(), 0);
      assert.equal(awards.some(([,type]) => type === 'lap'), false);
      const before = get().totalTime;
      rt.stop(); advance(60);
      assert.equal(get().totalTime, before);
      assert.equal(frames.size, 0);
      rt.start(); advance(60);
      assert.ok(get().totalTime > before);

      // Controlled steering: pass the same angular positions as a full clockwise lap.
      const { player, cx, cy, trackRadius } = get();
      player.speed = 0;
      for (let i=0; i<=52; i++){
        const angle = -Math.PI / 2 + i * Math.PI * 2 / 50;
        player.x = cx + Math.cos(angle)*trackRadius;
        player.y = cy + Math.sin(angle)*trackRadius;
        advance(1);
      }
      assert.equal(rt.getScore(), 1);
      assert.equal(awards.filter(([,type]) => type === 'lap').length, 1);
    });
});

test('highway: a real overtake and section award, one terminal award, resume preserves time', () => {
  setup('pseudo3d_race', 'return { start, stop, destroy, getScore };',
    '{ totalDistance, crashes, remainingTime, ended }', ({ get, advance, down, up, rt, awards }) => {
      down('ArrowUp'); advance(541);
      assert.ok(awards.some(([,type]) => type === 'pass'));
      const before = get().remainingTime;
      rt.stop(); advance(50);
      assert.equal(get().remainingTime, before);
      rt.start(); down('ArrowUp'); advance(400);
      assert.ok(awards.some(([,type]) => type === 'section'));
      up('ArrowUp'); advance(2300, 50);
      assert.equal(get().ended, true);
      assert.equal(get().crashes, 0);
      assert.equal(awards.filter(([,type]) => type === 'perfect').length, 1);
      rt.stop(); rt.start(); advance(300);
      assert.equal(awards.filter(([,type]) => type === 'perfect').length, 1);
    }, () => 0.001);
});

test('river: host-equivalent pause blocks movement and award; safe crossing scores', () => {
  setup('river_crossing', 'return { start, stop, destroy, getScore };',
    '{ frog, lives, ended }', ({ rt, advance, get, tap, awards }) => {
      rt.stop();
      for(let i=0;i<9;i++) tap('ArrowUp');
      assert.equal(get().frog.y, 9);
      assert.equal(awards.length, 0);
      rt.start();
      // With this placement, lane 8 has a dry cell two places right of center.
      tap('ArrowRight'); tap('ArrowRight'); tap('ArrowUp');
      assert.equal(get().lives, 2);
      assert.equal(awards.length, 0);
      // Under random=0, x=0 is covered by a log in every lane before the clock advances.
      for (let i=0;i<7;i++) tap('ArrowLeft');
      for(let i=0;i<9;i++) tap('ArrowUp');
      assert.equal(awards.reduce((sum, [n]) => sum+n, 0), 59);
      assert.equal(rt.getScore(), 9);
      advance(2);
    }, () => 0);
});

test('flappy: conflicting gap heights still keep horizontal spacing', () => {
  const random = [0.5, 0.001, 0.3, 0.999];
  setup('flappy_bird', 'return { start, stop, destroy, getScore };',
    '{ pipes, running }', ({ rt, advance, get, tap }) => {
      advance(15); tap('Space'); advance(28); tap('Space'); advance(30);
      assert.equal(get().pipes.length, 2);
      assert.ok(get().pipes[1].x - get().pipes[0].x > 210);
      rt.stop(); tap('Space'); advance(30);
      assert.equal(get().running, false);
    }, () => random.shift() ?? 0.5);
});

test('floor descent: cannot move or earn experience after game-over pause/resume', () => {
  setup('floor_descent', 'return { start, stop, destroy, getScore };',
    '{ state }', ({ rt, advance, get, down, tap, point, awards, frames }) => {
      down('ArrowRight'); advance(175);
      assert.equal(get().state.ended, true);
      const snapshot = [rt.getScore(), awards.length];
      rt.stop(); tap('Space'); point('pointerdown', 100, 100); down('ArrowRight'); advance(125);
      assert.equal(get().state.ended, true);
      assert.deepEqual([rt.getScore(), awards.length], snapshot);
      assert.equal(frames.size, 0);
      rt.start(); tap('Space'); advance(1);
      assert.equal(get().state.ended, false);
    });
});

test('falling shooter hits a block already touching the new shot spawn cell', () => {
  setup('falling_shooter', 'return { start, stop, destroy, getScore };',
    '{ ship, blocks }', ({ advance, get, tap, rt }) => {
      advance(301);
      const { ship, blocks } = get();
      const b = blocks.find(block => block.y === ship.y - 1);
      assert.ok(b);
      while (ship.x !== b.x) tap(ship.x < b.x ? 'ArrowRight' : 'ArrowLeft');
      tap('Space');
      assert.ok(!blocks.includes(b));
      assert.equal(rt.getScore(), 1);
    });
});

test('bubble guide predicts real placement through bounce at variable frame intervals', () => {
  setup('bubble_shooter', 'return {\n      start,\n      stop,\n      destroy,',
    '{ grid, current, gameOver, cellCenter, computeAimPreview }', ({ get, point, tap, advance }) => {
      let confirmed = 0;
      for (let i=0; i<25 && !get().gameOver; i++){
        point('mousemove', i%2===0 ? 20 : 460, 510 - (i*39)%300);
        const { grid, computeAimPreview } = get();
        const before = grid.map(row => row.map(c => c?.color));
        const target = computeAimPreview().target;
        tap('Space');
        for (let j=0; j<160 && get().current; j++) advance(1, j%2 ? 27 : 15);
        assert.equal(get().current, null);
        const changes = [];
        get().grid.forEach((row,r) => row.forEach((c,col) => {
          if (c?.color !== before[r]?.[col]) changes.push(get().cellCenter(r,col));
        }));
        if(changes.length === 1){
          assert.ok(target && changes[0].x === target.x && changes[0].y === target.y);
          confirmed++;
        }
      }
      assert.ok(confirmed > 8, 'Uncleared placed bubbles allow guide-to-placement comparison');
    });
});

test('jewel loop resumes in place with a live projectile and pauses without RAF', () => {
  setup('jewel_loop', 'return {\n      start,\n      stop,\n      destroy',
    '{ running, shotsFired, chain }', ({ advance, get, rt, tap, frames }) => {
      advance(80); tap('KeyQ'); tap('Space'); advance(50);
      rt.stop();
      const before = get().chain[0].dist;
      tap('Space'); advance(60);
      assert.equal(get().chain[0].dist, before);
      assert.equal(frames.size, 0);
      rt.start(); advance(60); tap('Space');
      assert.notEqual(get().chain[0].dist, before);
      assert.equal(get().shotsFired, 2);
    });
});

test('piano: hold starts at leading edge and lasts through its tail', () => {
  setup('piano_tiles', 'return { start, stop, destroy, getRecordScore: () => stats.maxCombo };',
    '{ hitLineY, notes }', ({ advance, down, up, get, rt, frames, awards }) => {
      advance(80);
      const note = get().notes[0];
      const before = note.y;
      rt.stop(); advance(50);
      assert.equal(note.y, before);
      assert.equal(frames.size, 0);
      rt.start();
      while(note.y + note.length < get().hitLineY) advance(1);
      down('KeyD'); advance(1);
      assert.equal(note.state, 'holding');
      assert.equal(awards.length, 0);
      advance(35);
      assert.equal(note.hit, true);
      assert.ok(awards.some(([,type]) => type === 'hit'));
      up('KeyD');
    }, () => 0.001);
});

test('taiko: right edge of visible blue pad registers after balanced pause', () => {
  setup('taiko_drum', 'return {\n      start,\n      stop,\n      getRecordScore:',
    '{ notes, running, startBtn, startTime }', ({ advance, awards, get, rt, point, now }) => {
      get().startBtn.click();
      const note = get().notes.find(n => n.type === 'ka');
      const before = get().startTime;
      rt.stop(); advance(1000);
      point('pointerdown', 331, 160);
      assert.equal(awards.length, 0);
      rt.start();
      assert.equal(get().startTime - before, 20000);
      advance(1, get().startTime + note.time - now());
      point('pointerdown', 331, 160);
      assert.ok(awards.some(([,type]) => type === 'judgement'));
    });
});

test('forced scroll ranks are monotonic and pause key does not restart the run', () => {
  setup('forced_scroll_jump', 'return { start, stop, destroy, getScore };',
    '{ state, determineRank }', ({ advance, tap, get, rt }) => {
      rt.stop();
      tap('KeyP'); tap('ArrowRight'); tap('Space'); advance(200);
      assert.equal(get().state.running, false);
      assert.equal(rt.getScore(), 0);
      const payout = x => get().determineRank(x).bonusXp;
      for (const bound of [2000, 5000, 10000, 20000, 40000, 50000]){
        assert.ok(payout(bound) < payout(bound + 0.1));
        assert.equal(payout(bound + 0.1), payout(bound + 10));
      }
    });
});

test('steady wire: mouse cannot teleport during pause or jump across a bend', () => {
  setup('steady_wire', 'return { start: externalStart, stop, destroy };',
    '{ startPoint, finishPoint, mouseBtn, player, ended }', ({ rt, advance, get, point, awards }) => {
      get().mouseBtn.click();
      const { startPoint: a, finishPoint: b } = get();
      point('pointerdown', a.x, a.y);
      rt.stop();
      point('pointermove', b.x, b.y);
      assert.equal(get().player.x, a.x);
      rt.start();
      point('pointermove', b.x, b.y);
      advance(2);
      assert.equal(get().ended, true);
      assert.equal(awards.some(([,type]) => type === 'clear'), false);
    });
});

test('crane only grabs after its own aim release', () => {
  setup('xp_crane', 'return { start, stop, destroy };',
    '{ cranePhase, craneX }', ({ w, rt, advance, point, get }) => {
      point('mouseup', 0, 0, w.document.body);
      assert.equal(get().cranePhase, 'idle');
      point('mousedown', 155, 120);
      advance(20);
      point('mouseup', 155, 120, w.document.body);
      assert.equal(get().cranePhase, 'descending');
      rt.stop();
      const before = get().craneX;
      point('mousedown', 200, 140); point('mouseup', 200, 140, w.document.body);
      advance(100);
      assert.equal(get().craneX, before);
    });
});

test('mole clicks cannot alter pause or completed round', () => {
  setup('whack_a_mole', 'return { start, stop, destroy, getScore };',
    '{ holes, timeLeft, ended }', ({ rt, advance, point, get, awards }) => {
      advance(20);
      const hole = get().holes.find(h => h.up);
      assert.ok(hole);
      rt.stop(); point('mousedown', hole.x, hole.y);
      assert.equal(awards.length, 0);
      rt.start(); point('mousedown', hole.x, hole.y);
      assert.equal(rt.getScore(), 10);
      assert.equal(awards.length, 1);
      advance(2300);
      assert.equal(get().ended, true);
      const active = get().holes.find(h => h.up) || hole;
      point('mousedown', active.x, active.y);
      rt.start(); advance(25);
      assert.equal(rt.getScore(), 10);
      assert.equal(awards.length, 1);
    }, () => 0.001);
});

test('dodge end remains terminal and movement is held during a pause', () => {
  setup('dodge_race', 'return { start, stop, destroy, getScore };',
    '{ player, ended }', ({ rt, advance, get, tap }) => {
      const lane = get().player.lane;
      rt.stop(); tap('ArrowLeft'); advance(250);
      assert.equal(get().player.lane, lane);
      rt.start(); tap('ArrowLeft'); tap('ArrowLeft'); advance(300);
      assert.equal(get().ended, true);
      const score = rt.getScore();
      rt.stop();rt.start();advance(200);
      assert.equal(get().ended, true);
      assert.equal(rt.getScore(), score);
    }, () => 0.001);
});

test('dino cannot begin a jump while paused or continue a finished run', () => {
  setup('dino_runner', 'return { start, stop, destroy, getScore };',
    '{ running, ended }', ({ rt, advance, get, tap, awards }) => {
      rt.stop(); tap('Space'); advance(90);
      assert.equal(rt.getScore(), 0);
      assert.equal(awards.length, 0);
      rt.start(); advance(300);
      assert.equal(get().ended, true);
      assert.equal(awards.filter(([,type]) => type === 'fail').length, 1);
      rt.stop(); tap('Space'); advance(300);
      assert.equal(get().ended, true);
      assert.equal(get().running, false);
      assert.equal(awards.filter(([,type]) => type === 'fail').length, 1);
      rt.start(); tap('Space');
      assert.equal(get().ended, false);
    });
});

test('flappy and forced-scroll results ignore retry input during host pause', () => {
  for (const file of ['flappy_bird', 'forced_scroll_jump']){
    const probe = file === 'flappy_bird' ? '{ ended }' : '{ ended: state.ended }';
    setup(file, 'return { start, stop, destroy, getScore };', probe, ({ rt, get, advance, tap, point, awards }) => {
      advance(400);
      assert.equal(get().ended, true);
      const n = awards.length;
      rt.stop();
      tap('Space'); tap('Enter'); point('pointerdown', 100, 100);
      advance(100);
      assert.equal(get().ended, true);
      assert.equal(n, awards.length);
      rt.start(); tap('Space');
      assert.equal(get().ended, false);
    });
  }
});
