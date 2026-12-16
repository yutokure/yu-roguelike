const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { JSDOM } = require('jsdom');

const read = file => fs.readFileSync(path.resolve(__dirname, '..', file), 'utf8');

async function testRunLifecycle() {
    const dom = new JSDOM(read('index.html'), { url: 'https://game.test/', runScripts: 'outside-only' });
    const { window } = dom;
    const el = id => window.document.getElementById(id);
    const key = (value, target = window.document.body) =>
        target.dispatchEvent(new window.KeyboardEvent('keydown', { key: value, cancelable: true, bubbles: true }));
    const timers = new Map(), frames = new Map();
    let time = 0, nextId = 0;
    window.setTimeout = (fn, delay = 0) => {
        timers.set(++nextId, { fn, at: time + delay });
        return nextId;
    };
    window.clearTimeout = id => timers.delete(id);
    window.requestAnimationFrame = fn => { frames.set(++nextId, fn); return nextId; };
    window.cancelAnimationFrame = id => frames.delete(id);
    const loops = () => [...frames.values()].filter(fn => fn.name === 'gameLoop').length;
    function tick(ms) {
        const end = time + ms;
        while (true) {
            const [id, task] = [...timers].sort((a, b) => a[1].at - b[1].at)[0] || [];
            if (!task || task.at > end) break;
            time = task.at;
            timers.delete(id);
            task.fn();
        }
        time = end;
    }
    const rect = { left: 0, top: 0, width: 400, height: 300 };
    const canvas = el('game-canvas');
    canvas.getBoundingClientRect = el('game-stage').getBoundingClientRect = () => rect;
    window.HTMLCanvasElement.prototype.getContext = () => new Proxy({
        measureText: () => ({ width: 20 }),
        createLinearGradient: () => ({ addColorStop() {} })
    }, { get: (ctx, name) => ctx[name] ?? (() => {}) });
    const touch = (type, x, y) => {
        const point = { clientX: x, clientY: y };
        const event = new window.Event(type, { cancelable: true });
        event.touches = type === 'touchstart' ? [point] : [];
        event.changedTouches = [point];
        return canvas.dispatchEvent(event);
    };
    try {
        for (const script of ['js/i18n/locales/ja.json.js', 'js/i18n/index.js', 'blockdata.js']) {
            window.eval(read(script));
        }
        // Execute the real UI and handlers. Expose fixtures only inside this test's copy of the IIFE.
        const source = read('main.js');
        const game = await window.eval(source.slice(0, source.lastIndexOf('})().catch(')) + `
            return {
                player, handlePlayerDeath, addMessage, showSelectionScreen, attemptUseSkill,
                currentGeneratorHazards, activateSkillEffect, initBlockDimUI,
                run: () => engine.currentRunContext, turn: () => playerTurn,
                prepare() {
                    Object.assign(player, { x: 2, y: 2, facing: 'right' });
                    camera.x = camera.y = 0;
                    enemies = [{ x: 10, y: 2, hp: 20, maxHp: 20, attack: 5, defense: 5, level: 1 }];
                    map[2][2] = map[2][3] = 0;
                    tileMeta[2][2] = tileMeta[2][3] = null;
                    hatenaBlocks = [];
                    chests = [];
                    stairs = null;
                }
            };
        })()`);
        const enter = () => { el('start-dungeon-btn').click(); tick(100); };
        const retreat = () => { el('btn-back').click(); el('run-result-primary').click(); };
        const { player } = game;
        player.facing = 'up';
        assert.equal(key('ArrowRight'), true, 'selection should keep native keyboard controls');
        el('start-dungeon-btn').click();
        key('ArrowDown');
        assert.equal(player.facing, 'up', 'no movement against a previous or uninitialized board');
        retreat();
        tick(110);
        assert.equal(loops(), 0, 'retreat cancels delayed startup');

        enter();
        game.prepare();
        assert.equal(loops(), 1);
        assert.equal(key(' ', el('btn-status')), true, 'Space should activate focused buttons');
        el('btn-status').click();
        key('ArrowDown');
        assert.equal(player.facing, 'right', 'modal blocks movement');
        el('status-modal').querySelector('.close-modal').click();
        game.currentGeneratorHazards.darkActive = true;
        const inspect = () => canvas.dispatchEvent(new window.MouseEvent('click', { clientX: 210, clientY: 50 }));
        inspect();
        assert.equal(el('enemy-info-modal').style.display, 'none', 'darkness blocks enemy lookup');
        game.activateSkillEffect('gimmickNullify', 10, { silent: true });
        touch('touchstart', 210, 50);
        touch('touchend', 210, 50);
        assert.equal(el('enemy-info-modal').style.display, 'flex', 'tap inspects a revealed enemy');
        el('enemy-info-modal').querySelector('.close-modal').click();

        const log = el('message-log');
        const lines = log.children.length;
        touch('touchstart', 50, 50);
        touch('touchend', 50, 50);
        assert.equal(log.children.length, lines + 1, 'tapping the player attacks once');
        touch('touchstart', 50, 50);
        assert.equal(touch('touchend', 210, 50), false, 'swipe cancels the synthetic click');
        assert.equal(player.x, 3);
        assert.equal(game.turn(), false);
        el('btn-back').click();
        key('ArrowDown');
        assert.equal(key(' ', el('run-result-primary')), true);
        assert.equal(player.facing, 'right', 'result blocks movement');
        assert.equal(loops(), 0, 'cancel the frame, not just the running flag');
        el('run-result-primary').click();
        key('ArrowDown');
        assert.equal(player.facing, 'right');
        tick(130);
        assert.equal(game.turn(), false, 'old enemy turn did not run');
        enter();
        assert.equal(loops(), 1);
        assert.equal(game.turn(), true, 'new run owns its first turn');
        Object.assign(player, { level: 100, sp: 100 });
        let casts = 0;
        game.attemptUseSkill({ id: 'test', cost: 1, action() { casts++; return true; } });
        assert.equal(game.turn(), false);
        retreat();
        enter();
        tick(500);
        assert.equal(casts, 0, 'stale skill must not affect a new run');

        game.handlePlayerDeath('fatal');
        assert.equal(el('btn-back').disabled, true);
        el('btn-back').click();
        tick(1100);
        assert.equal(el('run-result-overlay').style.display, 'none');
        game.showSelectionScreen(); // import during the final delay
        enter();
        const fresh = game.run();
        tick(400);
        assert.equal(game.run(), fresh, 'old death result must not end the new run');
        assert.equal(loops(), 1);

        game.handlePlayerDeath('fatal');
        game.addMessage('unrelated');
        tick(1350);
        assert.equal(el('run-result-cause').textContent, 'fatal');
        assert.equal(el('run-result-retry').style.display, '');
        el('run-result-retry').click();
        tick(100);
        assert.equal(game.run().meta.mode, 'normal');
        assert.equal(player.hp, player.maxHp);
        assert.equal(loops(), 1);
        retreat();

        await game.initBlockDimUI();
        el('bdim-start-button').click();
        tick(100);
        game.handlePlayerDeath('fatal');
        tick(1350);
        el('run-result-retry').click();
        tick(100);
        assert.equal(game.run().meta.mode, 'blockdim');
        assert.equal(loops(), 1);
        retreat();
    } finally {
        dom.window.close();
    }
}

testRunLifecycle().then(() => console.log('Dungeon lifecycle and board input passed.')).catch(error => {
    console.error(error);
    process.exitCode = 1;
});
