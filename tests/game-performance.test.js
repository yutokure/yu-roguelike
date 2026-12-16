const assert = require('node:assert/strict');
const test = require('node:test');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const { JSDOM } = require('jsdom');

const read = file => readFileSync(path.join(__dirname, '..', file), 'utf8');

test('hidden achievements, incremental logs, popup expiry and save checkpoints', async () => {
    const dom = new JSDOM(read('index.html'), {
        url: 'http://localhost/', runScripts: 'outside-only', pretendToBeVisual: true
    });
    const { window } = dom;
    const { document } = window;
    const byId = id => document.getElementById(id);
    const frames = [];
    window.requestAnimationFrame = fn => frames.push(fn);
    const draw = () => frames.splice(0).forEach(fn => fn(0));
    window.HTMLCanvasElement.prototype.getContext = () => ({});
    window.MINIEXP_MANIFEST = [];
    window.DUNGEONTYPE_MANIFEST = [];
    window.__BLOCKDATA = JSON.parse(read('blockdata.json'));
    let tick, now = 1000;
    window.Date.now = () => now;
    window.setInterval = fn => { tick = fn; return 1; };

    try {
        window.eval(read('js/achievements.js'));
        const tickClock = tick;
        window.eval(read('js/i18n/locales/ja.json.js'));
        window.eval(read('js/i18n/index.js'));
        // Expose IIFE internals only inside this isolated test document.
        await window.eval(read('main.js').replace('})().catch((error) => {', `
            window.testGame = {
                addMessage, addSeparator, popups, addPopup, drawPopups,
                currentGeneratorHazards, grantExpFromEnemy, recordAchievementEvent,
                onPlayerActionCommitted, enemyTurn, player, sandboxRuntime, handlePlayerDeath,
                miniAward(n) {
                    __miniSession ||= { id: 'test', closing: false };
                    return awardXpFromMini(__miniSession, n);
                }
            };
        })().catch((error) => {`));
        const game = window.testGame;
        assert.ok(game);
        draw();
        let writes = 0;
        const store = window.Storage.prototype.setItem;
        window.Storage.prototype.setItem = function(key, value) {
            if (key === 'roguelike_save_v1') writes++;
            return store.call(this, key, value);
        };
        const saved = () => JSON.parse(window.localStorage.getItem('roguelike_save_v1'));
        const list = byId('achievement-list');
        const stats = byId('statistics-list');
        byId('tab-button-achievements').click();
        assert.ok(list.firstElementChild);
        const firstCategory = list.firstElementChild;
        assert.equal(stats.children.length, 0);
        game.recordAchievementEvent('move', { steps: 1 });
        byId('tab-button-normal').click();
        game.recordAchievementEvent('move', { steps: 999 });
        await Promise.resolve();
        draw();
        assert.equal(list.firstElementChild, firstCategory, 'a pending frame must respect tab switch');
        assert.equal(saved().achievements.achievements.dungeon_step_1000.unlocked, true);
        assert.equal(writes, 1);
        now += 1000;
        tickClock();
        await Promise.resolve();
        assert.equal(stats.children.length, 0);
        assert.equal(writes, 1, 'clock-only tick must not serialize a full save');
        window.dispatchEvent(new window.Event('pagehide'));
        assert.equal(saved().achievements.stats.core.playTimeSeconds, 1);
        assert.equal(writes, 2);
        byId('tab-button-achievements').click();
        assert.notEqual(list.firstElementChild, firstCategory);
        byId('achievements-subtab-button-stats').click();
        assert.match(stats.textContent, /1,?000/);
        byId('tab-button-normal').click();

        const log = byId('message-log');
        let reads = 0;
        Object.defineProperty(log, 'scrollHeight', { get() { reads++; return 240; } });
        for (let i = 0; i < 100; i++) game.addMessage(String(i));
        const retained = log.lastElementChild;
        game.addMessage('<b>plain text</b>');
        game.addSeparator();
        assert.equal(log.children.length, 100);
        assert.equal(log.firstElementChild.textContent, '2');
        assert.equal(log.children[97], retained);
        assert.equal(log.children[98].childElementCount, 0);
        assert.equal(log.lastElementChild.className, 'log-line log-sep');
        assert.equal(log.children[98].textContent, '<b>plain text</b>');
        draw();
        assert.equal(reads, 1);
        assert.equal(log.scrollTop, 240);

        game.currentGeneratorHazards.darkActive = true;
        game.addPopup(200, 200, 'invisible', '#fff');
        for (let i = 0; i < 61; i++) game.drawPopups();
        assert.equal(game.popups.length, 0);

        writes = 0;
        game.grantExpFromEnemy(game.player.level);
        game.recordAchievementEvent('enemy_defeated', { level: game.player.level });
        game.onPlayerActionCommitted({ type: 'attack' });
        assert.equal(writes, 1);
        assert.equal(saved().player.exp, 150);
        await Promise.resolve();
        assert.equal(writes, 1);
        game.player.hp--;
        game.enemyTurn();
        assert.equal(writes, 2);
        assert.equal(saved().player.hp, game.player.hp);
        for (let i = 0; i < 20; i++) assert.equal(game.miniAward(0.5), 0.5);
        await Promise.resolve();
        assert.equal(writes, 2, 'fractional rewards do not write one full save per award');
        window.dispatchEvent(new window.Event('pagehide'));
        assert.equal(writes, 3, 'pagehide persists approved rewards immediately');
        assert.equal(saved().miniExp.records.test.totalExpEarned, 10);
        game.handlePlayerDeath('defeat');
        Object.defineProperty(document, 'hidden', { value: true, configurable: true });
        document.dispatchEvent(new window.Event('visibilitychange'));
        assert.equal(saved().player.hp, 0);
        window.dispatchEvent(new window.Event('pagehide'));
        await Promise.resolve();
        assert.equal(writes, 4, 'a checkpoint supersedes subsequent pagehide and queued flushes');

        game.sandboxRuntime.active = true;
        game.sandboxRuntime.config = {};
        game.recordAchievementEvent('move', { steps: 1 });
        window.dispatchEvent(new window.Event('pagehide'));
        await Promise.resolve();
        assert.equal(writes, 4, 'sandbox changes must not overwrite the main save');
    } finally {
        window.close();
    }
});
