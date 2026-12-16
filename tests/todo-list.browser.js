/* Run: CHROMIUM_PATH=/path/to/chromium node tests/todo-list.browser.js */
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const http = require('node:http');
const path = require('node:path');
const { chromium } = require('playwright');

const root = path.resolve(__dirname, '..');
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json' };

async function run(){
  const server = http.createServer(async (req, res) => {
    try {
      const pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
      const file = path.resolve(root, '.' + pathname);
      if (!file.startsWith(root + path.sep) || req.method !== 'GET') return res.writeHead(404).end();
      const data = await fs.readFile(file);
      res.writeHead(200, { 'content-type': mime[path.extname(file)] || 'application/octet-stream' }).end(data);
    } catch {
      res.writeHead(404).end();
    }
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  let browser;
  try {
    browser = await chromium.launch({
      executablePath: process.env.CHROMIUM_PATH || undefined,
      args: ['--disable-dev-shm-usage', '--mute-audio']
    });
    const base = `http://127.0.0.1:${server.address().port}`;
    for (const [width, height] of [[360, 800], [390, 844], [800, 360], [1366, 768]]){
      const mobile = width < 500;
      const context = await browser.newContext({ viewport: { width, height }, locale: 'ja-JP', hasTouch: mobile, serviceWorkers: 'block' });
      await context.route(/^https?:\/\//, route => new URL(route.request().url()).origin === base ? route.continue() : route.abort());
      const page = await context.newPage();
      page.setDefaultTimeout(6500);
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      page.on('dialog', dialog => dialog.accept());
      const host = page.locator('#miniexp-container');
      const form = host.locator('form.todo-form');
      const name = form.locator('input[type=text]').first();
      const memo = form.locator('textarea');
      const submit = form.locator('button[type=submit]');
      const pending = host.locator('#todo_pending_list');
      const closed = host.locator('#todo_completed_list');
      const dialog = host.getByRole('dialog');
      const ok = dialog.getByRole('button', { name: 'OK', exact: true });
      const taskState = () => page.evaluate(() => JSON.parse(localStorage.getItem('mini_todo_tasks_v1') || '[]'));
      const snapshot = () => page.evaluate(() => getGameStateSnapshot().player);
      const finish = async () => {
        await page.keyboard.press('Escape');
        await dialog.waitFor({ state: 'hidden' });
      };
      const place = async () => {
        await page.locator('#tab-button-miniexp').click();
        await page.locator('#miniexp-search').fill('ToDoリスト');
        await page.locator('#miniexp-list .miniexp-entry, #miniexp-list .miniexp-card > button').first().click();
        await page.locator('#miniexp-start').click();
        await page.locator('#miniexp-quit:enabled').waitFor();
      };
      const control = (inList, text) => inList.getByRole('button', { name: text, exact: true });
      const toggle = label => form.getByRole('checkbox', { name: label, exact: true }).check();
      const fillActiveAmounts = amounts => form.locator('input[type=number]:enabled').evaluateAll((inputs, amounts) => {
        if (inputs.length !== amounts.length) throw new Error('Unexpected reward controls');
        inputs.forEach((el, i) => { el.value = String(amounts[i]); });
      }, amounts);

      try {
        await page.goto(base + '/index.html');
        await place();
        await submit.click();
        assert.equal((await taskState()).length, 0, 'blank name must not be recorded');
        await name.fill('   ');
        await submit.click();
        assert.equal((await taskState()).length, 0, 'whitespace name must not be recorded');
        await name.fill('Untitled');
        await memo.fill('W'.repeat(256));
        await form.locator('select').first().selectOption('repeatable');
        await toggle('SP');
        await toggle('パッシブオーブ');
        await toggle('アイテム');
        await form.getByRole('combobox', { name: 'パッシブオーブを選択' }).selectOption('critDamageBoost');
        await form.getByRole('combobox', { name: 'アイテムを選択' }).selectOption('potion30');
        await fillActiveAmounts([5, 1, 1, 10]);
        await submit.click();

        const update = control(pending, '編集');
        await update.scrollIntoViewIfNeeded();
        const bounds = await pending.locator('[data-todo-task-id]').boundingBox();
        const button = await update.boundingBox();
        assert.ok(bounds.x >= 0 && bounds.x + bounds.width <= width + 1, `card overflow at ${width}`);
        assert.ok(button.x >= 0 && button.x + button.width <= width + 1, `edit clipped at ${width}`);

        await control(pending, '達成').click();
        await dialog.waitFor();
        assert.match(await dialog.innerText(), /経験値の変化 \+5/);
        assert.match(await dialog.innerText(), /反映されませんでした/);
        assert.doesNotMatch(await dialog.innerText(), /SP：\+10/);
        await page.keyboard.press('Tab');
        assert.equal(await ok.evaluate(el => document.activeElement === el), true);
        await page.keyboard.press('Shift+Tab');
        assert.equal(await ok.evaluate(el => document.activeElement === el), true);
        await finish();
        assert.equal(await control(pending, '達成').evaluate(el => document.activeElement === el), true);
        const granted = await snapshot();
        assert.equal(granted.inventory.potion30, 1);
        assert.equal(granted.inventory.passiveOrbs.critDamageBoost, 1);
        assert.equal(granted.sp, 0);

        await update.click();
        assert.equal(await form.getByRole('combobox', { name: 'アイテムを選択' }).inputValue(), 'potion30');
        await fillActiveAmounts([5, -30, -30, -30]);
        await submit.click();
        await control(pending, '達成').click();
        await dialog.waitFor();
        assert.match(await dialog.innerText(), /没収アイテム：[^\n]+x1\b/);
        assert.match(await dialog.innerText(), /没収オーブ：[^\n]+x1\b/);
        assert.doesNotMatch(await dialog.innerText(), /x30\b|SP：/);
        assert.match(await dialog.innerText(), /反映されませんでした/);
        await ok.click();
        await dialog.waitFor({ state: 'hidden' });
        const depleted = await snapshot();
        assert.equal(depleted.inventory.potion30, 0);
        assert.equal(depleted.inventory.passiveOrbs.critDamageBoost, 0);
        assert.equal(depleted.sp, 0);
        assert.equal((await taskState())[0].achievedCount, 2);

        // An explicit title must not be converted into a locale-generated title.
        await page.locator('#language-select').selectOption('en');
        await control(pending, 'Edit').waitFor();
        assert.equal((await taskState())[0].autoName, false);
        assert.equal((await taskState())[0].name, 'Untitled');
        await control(pending, 'Edit').click();
        assert.equal(await name.inputValue(), 'Untitled');
        await page.locator('#language-select').selectOption('ja');
        await control(pending, '編集').waitFor();
        await form.getByRole('button', { name: 'キャンセル', exact: true }).click();

        // A long-title completion with several configured results must still leave OK in view.
        await name.fill('W'.repeat(32));
        await memo.fill('A'.repeat(256));
        await toggle('SP');
        await toggle('パッシブオーブ');
        await toggle('アイテム');
        await toggle('ルートテーブル');
        await form.getByRole('combobox', { name: 'パッシブオーブを選択' }).selectOption('attackBoost');
        await form.getByRole('combobox', { name: 'アイテムを選択' }).first().selectOption('atkBoost');
        await form.locator('select').last().selectOption('potion30');
        await submit.click();
        await control(pending, '完了').last().click();
        await dialog.waitFor();
        const panel = await dialog.boundingBox();
        const footer = await ok.boundingBox();
        assert.ok(panel.x >= 0 && panel.y >= 0 && panel.x + panel.width <= width && panel.y + panel.height <= height, `dialog clipped at ${width}x${height}`);
        assert.ok(footer.x >= 0 && footer.y >= 0 && footer.x + footer.width <= width && footer.y + footer.height <= height, 'OK clipped');
        assert.match(await dialog.innerText(), /抽選成功/);
        await finish();
        assert.equal(await control(closed, '編集').evaluate(el => document.activeElement === el), true);

        const before = await snapshot();
        await control(pending, '失敗').click();
        assert.equal(await dialog.isVisible(), false, 'failure does not award or deduct');
        assert.equal((await snapshot()).exp, before.exp);
        assert.equal((await snapshot()).inventory.potion30, before.inventory.potion30);
        assert.match(await host.innerText(), /終了: 2件/);
        await page.reload();
        await place();
        assert.deepEqual((await taskState()).map(task => [task.status, task.achievedCount]), [['failed', 2], ['completed', 0]]);
        assert.ok((await closed.innerText()).includes('Untitled'));
        assert.deepEqual(errors, []);
        console.log(`PASS ToDo ${width}x${height}`);
      } finally {
        await context.close();
      }
    }
  } finally {
    await browser?.close();
    await new Promise(resolve => server.close(resolve));
  }
}
run().catch(error => { console.error(error); process.exitCode = 1; });
