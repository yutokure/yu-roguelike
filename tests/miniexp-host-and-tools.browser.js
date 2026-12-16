/* Run: CHROMIUM_PATH=/path/to/chromium node tests/miniexp-host-and-tools.browser.js */
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const http = require('node:http');
const path = require('node:path');
const { chromium } = require('playwright');

const root = path.resolve(__dirname, '..');
const types = { '.html':'text/html', '.css':'text/css', '.js':'text/javascript', '.json':'application/json' };
async function run() {
    const server = http.createServer(async (req, res) => {
        try {
            const pathname = decodeURIComponent(new URL(req.url, 'http://test.invalid').pathname);
            const file = path.resolve(root, '.' + (pathname === '/' ? '/index.html' : pathname));
            if (!file.startsWith(root + path.sep)) return res.writeHead(404).end();
            res.writeHead(200, { 'Content-Type': types[path.extname(file)] || 'application/octet-stream' }).end(await fs.readFile(file));
        } catch { if (!res.headersSent) res.writeHead(404); res.end(); }
    });
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
    let browser;
    try {
        browser = await chromium.launch({
            ...(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}),
            args: ['--disable-dev-shm-usage']
        });
        const base = 'http://127.0.0.1:' + server.address().port;
        const context = await browser.newContext({ locale:'ja-JP', acceptDownloads:true });
        await context.route('**/*', r => r.request().url().startsWith(base + '/') ? r.continue() : r.abort());
        const page = await context.newPage();
        const errors = [];
        page.on('pageerror', e => errors.push(e.message));
        await page.addInitScript(() => {
            window.saveWrites = 0;
            const store = Storage.prototype.setItem;
            Storage.prototype.setItem = function(key, value) {
                if (key === 'roguelike_save_v1') window.saveWrites++;
                return store.call(this, key, value);
            };
        });
        await page.goto(base, { waitUntil:'load' });
        await page.waitForFunction(() => window.getGameStateSnapshot && window.ToolStateRegistry);
        await page.locator('#tab-button-miniexp').click();
        const select = async id => {
            await page.waitForSelector('#miniexp-list > div');
            const index = await page.evaluate(id => MINIEXP_MANIFEST.findIndex(entry => entry.id === id), id);
            assert.ok(index >= 0, id);
            await page.locator('#miniexp-list > div').nth(index).locator('button:not(.miniexp-favorite-btn)').click();
        };
        // Test the real host entry points with a deterministic stand-in game, not timers of a specific game.
        await page.evaluate(() => {
            window.fixture = { count: 0 };
            registerMiniGame({ id:'snake', name:'スネーク', create(root, award, opts) {
                fixture.count++;
                fixture.award = award;
                fixture.close = opts.requestQuit;
                const input = document.createElement('input');
                root.appendChild(input);
                return { getRecordScore: () => 11, getScore: () => ({ details:99 }), destroy() { input.remove(); } };
            } });
        });
        await select('snake');
        await page.locator('#miniexp-start').click();
        await page.locator('#miniexp-container input').fill('abc');
        await page.locator('#miniexp-container input').press('r');
        assert.equal(await page.locator('#miniexp-container input').inputValue(), 'abcr');
        assert.equal(await page.evaluate(() => fixture.count), 1);
        const batch = await page.evaluate(() => {
            const previous = saveWrites;
            const before = getGameStateSnapshot().player.exp;
            for (let i = 0; i < 20; i++) fixture.award(0.5, { gameId:'color_sort' });
            const during = saveWrites - previous;
            const exp = getGameStateSnapshot().player.exp - before;
            window.dispatchEvent(new Event('pagehide'));
            return { during, exp, flushed:saveWrites - previous };
        });
        assert.deepEqual(batch, {during:0, exp:10, flushed:1});
        await page.locator('#miniexp-pause').click();
        assert.equal(await page.evaluate(() => fixture.award(8)), 0);
        await page.locator('#miniexp-pause').click();
        await select('color_sort');
        await page.locator('#miniexp-restart').click();
        await page.locator('#miniexp-container input').waitFor();
        assert.equal(await page.evaluate(() => fixture.count), 2, 'restart uses active game, not list selection');
        const oldRejected = await page.evaluate(() => {
            const award = fixture.award;
            fixture.close();
            return award(20);
        });
        assert.equal(oldRejected, 0);
        assert.equal(await page.locator('#miniexp-start').isEnabled(), true);
        const records = await page.evaluate(() => getGameStateSnapshot().miniExp.records);
        assert.equal(records.snake.totalPlays, 2);
        assert.equal(records.snake.bestScore, 11);
        assert.equal(records.snake.totalExpEarned, 10);
        assert.equal(records.color_sort, undefined);

        await page.locator('#miniexp-start').click();
        await page.locator('#miniexp-container input').waitFor();
        const big = await page.evaluate(() => {
            const snapshot = () => getGameStateSnapshot().player;
            const old = snapshot();
            const award = fixture.award(99999999);
            const gained = snapshot();
            const spend = fixture.award(-99999999);
            const restored = snapshot();
            fixture.close();
            return [award, spend, gained.level - old.level, restored.level, old.level, restored.exp, old.exp,
                restored.attack, old.attack, restored.defense, old.defense, restored.maxHp, old.maxHp];
        });
        assert.deepEqual(big.slice(0,3), [99999999,-99999999,100000]);
        for (let i=3; i<big.length; i+=2) assert.equal(big[i],big[i+1]);

        await page.locator('#tab-button-tools').click();
        await page.locator('#tool-button-modmaker').click();
        await page.locator('#modmaker-addon-id').fill('g20practice');
        await page.locator('#modmaker-addon-name').fill('Backup Room');
        const stateButton = page.locator('[data-tool-target="state-manager"]');
        await stateButton.click();
        const downloadEvent = page.waitForEvent('download');
        await page.locator('#state-manager-export').click();
        const download = await downloadEvent;
        const snapshot = JSON.parse(await fs.readFile(await download.path(), 'utf8'));
        assert.equal(snapshot.tools.modMaker.metadata.id, 'g20practice');
        assert.equal(snapshot.tools.modMaker.metadata.name, 'Backup Room');
        // Use the same registry path as the full-state importer, and check it repaints the live editor.
        await page.evaluate(value => ToolStateRegistry.get('modMaker').setState(value), snapshot.tools.modMaker);
        await page.locator('#tool-button-modmaker').click();
        assert.equal(await page.locator('#modmaker-addon-name').inputValue(), 'Backup Room');

        await page.locator('#tab-button-achievements').click();
        await page.locator('#custom-achievement-title-input').fill('Persist this');
        await page.locator('#custom-achievement-form button[type=submit]').click();
        await page.waitForFunction(() => Object.values(JSON.parse(localStorage.getItem('roguelike_save_v1'))?.achievements?.custom || {}).some(row => row.title === 'Persist this'));
        await page.reload({ waitUntil:'load' });
        await page.locator('#tab-button-achievements').click();
        await page.locator('#custom-achievement-list').getByText('Persist this').waitFor();
        await page.locator('#tab-button-tools').click();
        await page.locator('[data-tool-target="sandbox-editor"]').click();
        const fixtureMap = {
            id:'test-sandbox', width:5, height:5,
            grid:[[1,1,1,1,1],[1,0,1,1,1],[1,0,0,0,1],[1,1,1,1,1],[1,1,1,1,1]],
            playerStart:{x:1,y:2}, hatenaMode:'none',
            enemies:[{id:'e', name:'QA', x:3, y:2, level:3, hp:12, attack:4, defense:2}],
            gimmicks:[
                {id:'s', type:'floorSwitch', name:'スイッチ', tile:{x:1,y:1}, config:{mode:'momentary'}},
                {id:'d', type:'door', name:'扉 2', tile:{x:2,y:2}, config:{initialState:'closed',autoClose:false}}
            ],
            wires:[{id:'w',source:{gimmickId:'s',portId:'activated'},target:{gimmickId:'d',portId:'open'},signal:'binary'}]
        };
        const restored = await page.evaluate(map => {
            const current = SandboxEditor.getState();
            SandboxEditor.setState({ ...current, maps:[map] });
            const exported = SandboxEditor.getState();
            SandboxEditor.setState(exported);
            const next = SandboxEditor.getState();
            return next.maps[0].enemies[0];
        }, fixtureMap);
        assert.deepEqual([restored.level,restored.hp,restored.attack,restored.defense,restored.x,restored.y],[3,12,4,2,3,2]);
        const result = await page.evaluate(map => {
            window.doorLabels = [];
            const fill = CanvasRenderingContext2D.prototype.fillText;
            CanvasRenderingContext2D.prototype.fillText = function(label,...args) {
                if (String(label).includes('扉 2')) doorLabels.push(label);
                return fill.call(this,label,...args);
            };
            return SandboxBridge.start({maps:[{...map,enemies:[]}]});
        }, fixtureMap);
        assert.ok(result.ok, JSON.stringify(result));
        await page.waitForFunction(() => doorLabels.some(s => s.includes('閉')));
        await page.keyboard.press('ArrowUp');
        await page.waitForFunction(() => doorLabels.some(s => s.includes('開')), undefined, {timeout:4000});
        const stepTo = async (key, x, y) => {
            for (let attempt = 0; attempt < 10; attempt++) {
                await page.waitForTimeout(120);
                await page.keyboard.press(key);
                const pos = await page.evaluate(() => getGameStateSnapshot().player);
                if (pos.x === x && pos.y === y) return;
            }
            assert.fail(`Sandbox movement did not reach ${x},${y}`);
        };
        await stepTo('ArrowDown', 1, 2);
        await stepTo('ArrowRight', 2, 2);
        assert.deepEqual(errors, []);
        console.log('MiniExp session and save, tool snapshot, and achievement browser regressions passed');
    } finally {
        if (browser) await browser.close();
        await new Promise(resolve => server.close(resolve));
    }
}
run().catch(error => { console.error(error); process.exitCode = 1; });
