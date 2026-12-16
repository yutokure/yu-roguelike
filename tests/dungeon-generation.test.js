const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { JSDOM } = require('jsdom');

const read = file => fs.readFileSync(path.resolve(__dirname, '..', file), 'utf8');

// Exercise the actual game closure; the test hooks never ship in the browser.
function testHooks() {
    return {
        player,
        state: () => ({ map, tileMeta, player, stairs, enemies, chests, domainCrystals, hatenaBlocks,
            bossAlive, type: lastGeneratedGenType, hazards: currentGeneratorHazards }),
        block(type, seed, { mixed = false, boss = false, level = 1, floor = 1 } = {}) {
            currentMode = 'blockdim';
            blockDimState = { enabled: true, seed, spec: {
                level, depth: 5, type: mixed ? 'mixed' : type, typePool: [type], bossFloors: boss ? [1] : []
            } };
            dungeonLevel = floor;
            generateLevel();
            return this.state();
        },
        walk(dx, dy) {
            // Test movement itself without combat or random item outcomes.
            enemies = []; chests = []; domainCrystals = []; hatenaBlocks = [];
            for (let i = 0; i < 12 && dungeonLevel === 1; i++) attemptPlayerStep(dx, dy);
            return dungeonLevel;
        },
        runSingleBlockDimDungeonTest,
        generateStage: createMiniGameDungeonApi().generateStage
    };
}

function verifyFloor(state) {
    const { map, player, stairs, enemies, chests, domainCrystals, hatenaBlocks } = state;
    const width = map[0].length;
    const occupied = new Set();
    for (const { x, y } of [player, stairs, ...enemies, ...chests, ...domainCrystals, ...hatenaBlocks]) {
        assert.equal(map[y]?.[x], 0, `not on floor: ${x},${y}`);
        assert.ok(!occupied.has(y * width + x), `overlap: ${x},${y}`);
        occupied.add(y * width + x);
    }
    const floors = [];
    map.forEach((row, y) => {
        assert.equal(row.length, width);
        row.forEach((tile, x) => {
            if (!x || !y || x === width - 1 || y === map.length - 1) assert.equal(tile, 1);
            if (tile === 0) floors.push(y * width + x);
        });
    });
    return floors;
}

function checkSnake(state) {
    const { map, player, stairs } = state;
    assert.equal(state.type, 'snake');
    const width = map[0].length;
    const floors = verifyFloor(state);
    assert.equal(player.y * width + player.x, floors[0]);
    assert.equal(stairs.y * width + stairs.x, floors.at(-1));
    const visited = new Set([floors[0]]);
    for (const pos of visited) {
        for (const next of [pos + width, pos - width, pos + 1, pos - 1]) {
            if (map[Math.floor(next / width)][next % width] === 0) visited.add(next);
        }
    }
    assert.equal(visited.size, floors.length, 'short snake disconnected from the minimum-floor room');
}

async function run(w) {
    w.HTMLCanvasElement.prototype.getContext = function () {
        const gradient = () => ({ addColorStop() {} });
        return new Proxy({
            canvas: this, measureText: () => ({ width: 12 }),
            createLinearGradient: gradient, createRadialGradient: gradient
        }, { get: (target, key) => target[key] || (() => {}) });
    };
    w.requestAnimationFrame = () => 1;
    w.Math.random = () => 0.25;
    w.DUNGEONTYPE_MANIFEST = [];
    for (const file of ['js/i18n/locales/ja.json.js', 'js/i18n/index.js', 'blockdata.js']) w.eval(read(file));
    const marker = 'const __addonLoadPromise =';
    await w.eval(read('main.js').replace(marker, `window.test = (${testHooks})();\n${marker}`));
    const game = w.test;

    // Re-entering a smaller A51 after a larger dungeon used to read map[40][...].
    game.player.y = 40;
    w.document.querySelectorAll('#dungeon-buttons button')[5].click();
    const callbacks = [];
    const originalTimer = w.setTimeout;
    w.setTimeout = (callback, delay, ...args) => delay === 100
        ? callbacks.push(callback) : originalTimer(callback, delay, ...args);
    w.document.getElementById('start-dungeon-btn').click();
    w.setTimeout = originalTimer;
    callbacks.forEach(callback => callback());
    checkSnake(game.state());

    // Repro seeds: stairs overlap an enemy/chest at 52; 187, 688 and 804 end early.
    for (const seed of [52, 187, 688, 804]) {
        checkSnake(game.block('snake', seed));
        checkSnake(game.block('snake', seed, { mixed: true, level: 2000 }));
    }

    // #752: the add-on's actual fixed second floor has disconnected floor areas.
    w.eval(read('dungeontypes/geometric_structures.js'));
    for (let seed = 1; seed <= 16; seed++) {
        const sample = game.block('geo-fixed-labyrinth', seed, { floor: 2, level: 46 });
        assert.equal(sample.type, 'geo-fixed-labyrinth');
        const reach = [sample.player];
        const seen = new Set([`${sample.player.x},${sample.player.y}`]);
        for (let i = 0; i < reach.length; i++) {
            const { x, y } = reach[i];
            for (const [dx, dy] of [[1,0],[-1,0],[0,1],[0,-1]]) {
                const key = `${x + dx},${y + dy}`;
                if (sample.map[y+dy]?.[x+dx] === 0 && !seen.has(key)) {
                    seen.add(key);
                    reach.push({x:x+dx,y:y+dy});
                }
            }
        }
        assert.ok(seen.has(`${sample.stairs.x},${sample.stairs.y}`), `unreachable fixed floor 2 at seed ${seed}`);
    }

    const errors = [];
    w.console.warn = (...args) => {
        if (String(args[0]).includes('Dungeon addon failed')) errors.push(args);
    };
    w.console.log = () => {};
    const register = (...generators) => w.registerDungeonAddon({ id: 'test-pack', generators });
    for (const type of ['horizontal', 'vertical', 'one-way', 'entry', 'ice', 'conveyor']) {
        // The tempting branch off this T is not a legal turn on the special tile.
        const vertical = type === 'vertical';
        const id = 'turn-' + type;
        register({ id, algorithm(ctx) {
            for (let i = 10; i <= 17; i++) ctx.set(vertical ? 10 : i, vertical ? i : 10, 0);
            for (let i = 4; i < 10; i++) ctx.set(vertical ? i : 11, vertical ? 11 : i, 0);
            if (type === 'entry') ctx.setFloorType(11, 9, 'one-way', { direction: 'down' });
            else ctx.setFloorType(vertical ? 10 : 11, vertical ? 11 : 10, type, { direction: 'right' });
        } });
        for (const seed of [1, 5, 8, 11]) {
            const state = game.block(id, seed);
            verifyFloor(state);
            assert.equal(state.type, id);
            assert.equal(vertical ? state.stairs.x : state.stairs.y, 10);
            assert.equal(game.walk(vertical ? 0 : 1, vertical ? 1 : 0), 2, type);
        }
    }

    for (const [width, height] of [[5, 5], [6, 7], [11, 5], [12, 12]]) {
        register({ id: 'small', floors: { maps: [{ layout: Array(height).fill('.'.repeat(width)) }] } });
        const state = game.block('small', 7, { boss: true, level: 2000 });
        assert.equal(state.map.length, height);
        assert.equal(state.map[0].length, width);
        verifyFloor(state);
        assert.ok(state.bossAlive && state.enemies[0].boss);
        assert.equal(state.chests.length, 4);
        assert.equal(state.domainCrystals.length, 0);
    }

    register({ id: 'scarce', floors: { maps: [{ layout: Array(5).fill('#'.repeat(75)) }] }, algorithm(ctx) {
        // Only 10 available cells even though the requested number of entities is larger.
        for (let x = 1; x <= 10; x++) ctx.set(x, 1, 0);
    } });
    const scarce = game.block('scarce', 2, { level: 2000 });
    assert.equal(verifyFloor(scarce).length, 10);
    assert.equal(scarce.enemies.length, 8);
    register({ id: 'isolated', algorithm(ctx) {
        for (let y = 2; y < 18; y += 3) for (let x = 2; x < 18; x += 3) ctx.set(x, y, 0);
    } });
    const isolated = game.block('isolated', 3);
    verifyFloor(isolated);
    assert.equal(Math.abs(isolated.player.x - isolated.stairs.x) + Math.abs(isolated.player.y - isolated.stairs.y), 1);
    register({ id: 'empty', algorithm() {} });
    assert.ok(verifyFloor(game.block('empty', 3)).length >= 10);
    register({ id: 'frozen', algorithm(ctx) {
        ctx.setFloorColor(1, 1, '#abcdef');
        return Array(ctx.height).fill(Object.freeze(Array(ctx.width).fill(0)));
    } });
    const valid = game.block('frozen', 4);
    assert.equal(verifyFloor(valid).length, 18 * 18);
    assert.equal(valid.tileMeta[1][1].floorColor, '#abcdef');
    assert.equal(valid.type, 'frozen');
    assert.equal(errors.length, 0);

    for (const corrupt of [
        () => [[0]],
        ctx => { delete ctx.map[1][1]; },
        ctx => { ctx.map[2][2] = 7; },
        ctx => { ctx.map[1] = null; throw new Error('broken test generator'); }
    ]) {
        register({ id: 'broken', dark: true, poisonFog: true, noise: true,
            floors: { maps: [{ layout: Array(5).fill('.....') }, { layout: Array(7).fill('......') }] },
            algorithm(ctx) {
                ctx.fixedMaps.apply(2);
                ctx.setFloorType(1, 1, 'ice');
                ctx.setFloorColor(2, 2, '#fedcba');
                ctx.setWallColor(0, 0, '#123456');
                return corrupt(ctx);
            }
        });
        for (const mixed of [false, true]) {
            const state = game.block('broken', 8, { mixed });
            verifyFloor(state);
            assert.equal(state.map.length, 20);
            assert.equal(state.map[0].length, 20);
            assert.equal(state.type, 'field');
            assert.equal(state.hazards.generatorId, 'field');
            assert.ok(!state.hazards.baseDark && !state.hazards.basePoisonFog && !state.hazards.baseNoise);
            assert.ok(state.tileMeta.flat().every(cell => !cell || cell.floorType === 'hatena' && !cell.floorColor));
        }
        assert.throws(() => game.runSingleBlockDimDungeonTest('broken', 8, []));
    }
    const before = game.state();
    const stage = await game.generateStage({ type: 'broken', width: 14, height: 13 });
    assert.equal(stage.type, 'field');
    assert.ok(stage.error && stage.tileMeta.flat().every(cell => cell === null));
    assert.equal(stage.tiles[0].length, 14);
    assert.equal(stage.tiles.length, 13);
    const fixed = await game.generateStage({ type: 'small', width: 21, height: 20 });
    assert.equal(fixed.width, 12);
    assert.equal(fixed.height, 12);
    assert.equal(game.state().map, before.map);
    assert.equal(game.state().tileMeta, before.tileMeta);
    assert.equal(errors.length, 13);
    console.log('Dungeon generation regression tests passed');
}

const dom = new JSDOM(read('index.html'), { url: 'http://localhost/', runScripts: 'outside-only', pretendToBeVisual: true });
run(dom.window).catch(error => {
    console.error(error);
    process.exitCode = 1;
}).finally(() => dom.window.close());
