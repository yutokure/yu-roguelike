const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { JSDOM, VirtualConsole } = require('jsdom');

const KEY = 'roguelike_save_v1';
const read = name => fs.readFileSync(path.resolve(__dirname, '..', name), 'utf8');
const legacy = {
    dungeonLevel: 4, selectedWorld: 'B', selectedDungeonBase: 1, difficulty: 'Normal',
    player: { level: 8, exp: 42, maxHp: 100, hp: 108, inventory: { passiveOrbs: { maxHpBoost: 1 } } }
};

// Boot the shipped page/scripts. No external assets, timers for input, or real user storage.
async function withGame(raw, run, denyStorage = false) {
    const dom = new JSDOM(read('index.html'), {
        url: 'http://localhost/', runScripts: 'outside-only', pretendToBeVisual: true,
        virtualConsole: new VirtualConsole()
    });
    const w = dom.window;
    const alerts = [];
    const el = id => w.document.getElementById(id);
    const input = async (id, data) => {
        const file = { name: 'backup.json', text: async () => typeof data === 'string' ? data : JSON.stringify(data) };
        Object.defineProperty(el(id), 'files', { configurable: true, value: [file] });
        el(id).dispatchEvent(new w.Event('change'));
        await new Promise(resolve => setImmediate(resolve));
    };
    const changeDifficulty = value => {
        el('difficulty-select').value = value;
        el('difficulty-select').dispatchEvent(new w.Event('change'));
    };
    try {
        w.alert = message => alerts.push(message);
        w.confirm = () => false;
        if (raw !== null) w.localStorage.setItem(KEY, raw);
        if (denyStorage) Object.defineProperty(w, 'localStorage', {
            get() { throw new w.DOMException('Disabled', 'SecurityError'); }
        });
        w.DUNGEONTYPE_MANIFEST = [];
        w.MINIEXP_MANIFEST = [];
        w.fetch = async () => ({ ok: true, json: async () => JSON.parse(read('blockdata.json')) });
        w.HTMLCanvasElement.prototype.getContext = () => new Proxy({}, {
            get: () => () => ({ addColorStop() {}, width: 0 })
        });
        for (const script of w.document.querySelectorAll('script[src]')) {
            await w.eval(read(script.getAttribute('src')));
        }
        assert.equal(typeof w.getGameStateSnapshot, 'function');
        await run({ w, alerts, el, input, changeDifficulty });
    } finally {
        w.close();
    }
}

(async () => {
    await withGame(null, async ({ w, el, alerts, input, changeDifficulty }) => {
        el('tab-button-tools').click();
        el('tool-button-state-manager').click();
        await new Promise(resolve => setImmediate(resolve));
        const status = el('state-manager-status');
        const gameImport = data => input('import-file', data);
        const fullImport = data => input('state-manager-import-file', data);
        const game = w.getGameStateSnapshot();
        game.player.level = 25;
        game.skillState = { effects: { sureHit: 5 }, pendingTickSkip: { sureHit: true } };
        const full = { version: 1, game, tools: { test: { value: 3 } } };
        let toolCalls = 0;
        w.ToolStateRegistry.register('test', { setState: () => { toolCalls++; return true; } });
        const initialSave = w.localStorage.getItem(KEY);
        let applied = 0;
        const restore = w.AchievementSystem.importState;
        w.AchievementSystem.importState = value => { applied++; restore(value); };

        for (const data of [full, '{', [], {}, { player: {} }, { ...game, version: 2 }, { ...game, player: [] }]) {
            await gameImport(data);
            assert.match(alerts.pop(), /全体インポート/);
        }
        for (const data of [game, { version: 1, tools: full.tools }, { ...full, game: {} },
            { ...full, version: 2 }, { ...full, tools: [] }]) {
            await fullImport(data);
            assert.ok(status.classList.contains('error'));
            assert.match(status.textContent, /save\.json/);
        }
        assert.equal(applied, 0, 'wrong imports must not even reset achievements');
        assert.equal(toolCalls, 0);
        assert.equal(w.localStorage.getItem(KEY), initialSave);
        assert.equal(w.getGameStateSnapshot().player.level, 1);

        await fullImport(full);
        assert.ok(status.classList.contains('success'));
        assert.equal(toolCalls, 1);
        assert.equal(JSON.parse(w.localStorage.getItem(KEY)).player.level, 25);
        assert.equal(w.getGameStateSnapshot().skillState.pendingTickSkip.sureHit, true);
        await gameImport(legacy);
        const loaded = w.getGameStateSnapshot();
        assert.equal(loaded.player.hp, 108, 'restore inventory before applying effective HP cap');
        assert.equal(loaded.skillState.effects.sureHit, 0);
        assert.equal(Object.keys(loaded.skillState.pendingTickSkip).length, 0);

        const baseline = w.localStorage.getItem(KEY);
        const setItem = w.Storage.prototype.setItem;
        w.Storage.prototype.setItem = function (key, value) {
            if (key === KEY) throw new w.DOMException('Storage full', 'QuotaExceededError');
            return setItem.call(this, key, value);
        };
        await fullImport(full);
        assert.ok(status.classList.contains('error'));
        assert.match(status.textContent, /空き容量/);
        assert.equal(toolCalls, 1, 'do not apply tools if the game could not be persisted');
        assert.equal(w.getGameStateSnapshot().player.level, 8, 'failed import rolled back');
        changeDifficulty('Hard');
        changeDifficulty('Easy');
        assert.equal(alerts.length, 1, 'do not repeat a warning every turn');
        assert.match(alerts.pop(), /空き容量/);
        assert.equal(w.localStorage.getItem(KEY), baseline);
        w.Storage.prototype.setItem = setItem;
        changeDifficulty('Hard');
        assert.equal(JSON.parse(w.localStorage.getItem(KEY)).difficulty, 'Hard');

        // Another tab has written to storage, but this tab has not received a storage event.
        const newer = JSON.stringify(game);
        w.localStorage.setItem(KEY, newer);
        changeDifficulty('Easy');
        assert.match(alerts.pop(), /別のタブ/);
        await gameImport(legacy);
        assert.match(alerts.pop(), /別のタブ/);
        assert.equal(w.localStorage.getItem(KEY), newer);
        w.localStorage.removeItem(KEY);
        changeDifficulty('Hard');
        assert.equal(w.localStorage.getItem(KEY), null, 'never resurrect an externally removed save');
    });

    for (const raw of ['{', JSON.stringify({ version: 1, game: legacy })]) {
        await withGame(raw, async ({ w, alerts, input, changeDifficulty }) => {
            assert.match(alerts.pop(), /自動保存を停止/);
            changeDifficulty('Hard');
            await input('import-file', legacy);
            assert.equal(w.localStorage.getItem(KEY), raw, 'preserve original on load error and cancelled recovery');
            w.confirm = () => true;
            await input('import-file', legacy);
            changeDifficulty('Easy');
            assert.equal(JSON.parse(w.localStorage.getItem(KEY)).difficulty, 'Easy');
        });
    }
    await withGame(null, async ({ alerts }) => assert.match(alerts.pop(), /保存領域/), true);
    const dead = { ...legacy, mode: 'blockdim',
        player: { ...legacy.player, hp: 0, satiety: 0, statusEffects: { abilityDown: { remaining: 5 } } } };
    await withGame(JSON.stringify(dead), async ({ w, changeDifficulty }) => {
        const recovered = w.getGameStateSnapshot();
        assert.equal(recovered.player.hp, 110);
        assert.equal(recovered.player.satiety, 100);
        assert.equal(recovered.player.statusEffects.abilityDown.remaining, 0);
        assert.equal(recovered.dungeonLevel, 1);
        assert.equal(recovered.mode, 'normal');
        changeDifficulty('Hard');
        assert.equal(JSON.parse(w.localStorage.getItem(KEY)).player.hp, 110);
    });
    console.log('Save and restore regression tests passed.');
})().catch(error => {
    console.error(error);
    process.exitCode = 1;
});
