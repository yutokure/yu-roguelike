const assert = require('node:assert/strict');
const test = require('node:test');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const { JSDOM } = require('jsdom');

const read = file => readFileSync(path.join(__dirname, '..', file), 'utf8');

test('dungeon combat, rewards, status effects and recovery use the same UI and run statistics', async () => {
    const { window } = new JSDOM(read('index.html'), {
        url: 'http://localhost/', runScripts: 'outside-only', pretendToBeVisual: true
    });
    try {
        window.requestAnimationFrame = () => 1;
        window.HTMLCanvasElement.prototype.getContext = () => ({});
        window.MINIEXP_MANIFEST = [];
        window.DUNGEONTYPE_MANIFEST = [];
        window.__BLOCKDATA = JSON.parse(read('blockdata.json'));
        window.eval(read('js/achievements.js'));
        window.eval(read('js/i18n/locales/ja.json.js'));
        window.eval(read('js/i18n/index.js'));
        // Exercise private state in the game's closure, without adding production test hooks.
        const main = read('main.js');
        const end = main.lastIndexOf('})().catch((error) => {');
        assert.ok(end >= 0);
        window.assert = assert;
        await window.eval(main.slice(0, end) + '\n(' + checkCombat + ')(window.assert);\n})();');
    } finally {
        window.close();
    }
});

function checkCombat(assert) {
    const stats = () => window.AchievementSystem.exportState().stats.core;
    const orbCount = () => Object.values(player.inventory.passiveOrbs).reduce((a, b) => a + b, 0);
    const makeEnemy = (props = {}) => ({
        x: 3, y: 2, hp: 1, maxHp: 100, level: 100, attack: 12, defense: 4,
        type: 'normal', ...props
    });
    const crystal = (...effects) => ({ x: 2, y: 2, radius: 3, effects });
    gameScreen.style.display = 'block';
    engine.selectedDungeonBase = 100;
    engine.difficulty = 'Normal';
    Object.assign(player, { level: 100, x: 2, y: 2, facing: 'right', attack: 20, defense: 8 });
    Math.random = () => 0;

    // A guaranteed orb roll must use the level before the kill, even when EXP raises it.
    for (const method of ['normal', 'skill', 'throw']) {
        Object.assign(player, { level: 100, attack: 20, exp: 800, sp: 5, inventory: new Inventory({ potion30: 2 }) });
        domainCrystals = method === 'throw' ? [crystal('damageReverse')] : [];
        const boss = makeEnemy({ boss: true });
        const survivor = makeEnemy({ x: 6 });
        enemies = [boss, survivor];
        bossAlive = true;
        const before = stats();
        if (method === 'normal') performAttack(boss);
        if (method === 'skill') useSkillStrongStrike();
        if (method === 'throw') {
            updateUI();
            assert.equal(throwPotion30Btn.style.display, '');
            throwPotion30Btn.click();
            assert.equal(player.inventory.potion30, 1);
        }
        const after = stats();
        assert.equal(after.enemiesDefeated - before.enemiesDefeated, 1, method);
        assert.equal(after.bossesDefeated - before.bossesDefeated, 1, method);
        assert.equal(after.totalExpEarned - before.totalExpEarned, 300, method);
        assert.equal(after.damageDealt - before.damageDealt, { normal: 31, skill: 92, throw: 30 }[method]);
        assert.equal(player.level, 101);
        assert.equal(player.exp, 100);
        assert.equal(player.sp, 6);
        assert.equal(orbCount(), 1, method);
        assert.equal(bossAlive, false);
        assert.deepEqual(enemies, [survivor]);
        applyDamageToEnemyFromSkill(boss, 1); // stale target: no second credit or splice(-1)
        assert.deepEqual(enemies, [survivor]);
        assert.equal(stats().damageDealt, after.damageDealt);
        assert.equal(stats().enemiesDefeated, after.enemiesDefeated);
        assert.equal(orbCount(), 1);
    }
    domainCrystals = [];
    enemies = [makeEnemy({ boss: true })];
    useSkillStrongStrike();
    assert.equal(orbCount(), 1, 'overleveled before the kill: no extra orb');

    Object.assign(player, { level: 100, attack: 20, defense: 8, exp: 0, maxHp: 100, hp: 100, inventory: new Inventory() });
    const target = makeEnemy({ hp: 100 });
    enemies = [target];
    for (const [gap, percent] of [[-7, 0], [-5, 50], [-4, 100], [-3, 100], [-2, 80], [0, 80], [3, 100]]) {
        target.level = player.level - gap;
        showEnemyInfo(target);
        assert.equal(hitRate.textContent, percent + '%');
        Math.random = () => 0.9;
        assert.equal(hitCheck(player.level, target.level), percent === 100);
    }
    activateSkillEffect('sureHit', 5);
    target.level = 107;
    showEnemyInfo(target);
    assert.equal(hitRate.textContent, '100%');
    target.level++;
    showEnemyInfo(target);
    assert.equal(hitRate.textContent, '0%');
    clearSkillEffect('sureHit');

    target.level = 100;
    Object.assign(player.inventory.passiveOrbs, {
        accuracyBoost: 1, evasionBoost: 1, damageDealtBoost: 1, critDamageBoost: 1, damageTakenGuard: 1
    });
    domainCrystals = [crystal('attackUp', 'defenseUp')];
    let rolls = [0.8, 0.5, 0, 0.8, 0, 0.5, 0]; // player min hit, enemy miss, enemy min hit
    Math.random = () => rolls.shift();
    showEnemyInfo(target);
    assert.equal(rolls.length, 7);
    assert.equal(hitRate.textContent, '80.8%');
    assert.equal(enemyHitRate.textContent, '79.21%');
    assert.equal(damageDealRange.textContent, '29-50 (クリ: 48-81)');
    assert.equal(damageTakeRange.textContent, '4-6 (クリ: 6-9)');
    performAttack(target);
    assert.equal(target.hp, 71);
    executeEnemyAttack(target, -1, 0);
    assert.equal(player.hp, 100);
    executeEnemyAttack(target, -1, 0);
    assert.equal(player.hp, 96);
    domainCrystals = [crystal('allInvincible')];
    showEnemyInfo(target);
    assert.equal(damageDealRange.textContent, '0 (領域無敵)');
    closeModal(enemyInfoModal);
    Math.random = () => 0;

    domainCrystals = [];
    player.level = 99;
    player.inventory = new Inventory({ potion30: 2 });
    updateUI();
    assert.equal(offerPotion30Btn.style.display, 'none');
    player.level = 100;
    updateUI();
    assert.equal(offerPotion30Btn.style.display, '');
    offerPotion30Btn.click();
    assert.equal(player.sp, 2.5);
    assert.equal(player.inventory.potion30, 1);
    player.sp = player.maxSp;
    updateUI();
    assert.equal(offerPotion30Btn.disabled, true);
    offerPotion30Btn.click();
    assert.equal(player.inventory.potion30, 1);

    activateSkillEffect('statusGuard', 5);
    assert.ok(applyPlayerStatusEffect('abilityUp'));
    for (const id of NEGATIVE_STATUS_EFFECT_IDS) assert.equal(applyPlayerStatusEffect(id), false);
    clearSkillEffect('statusGuard');
    player.inventory.passiveOrbs.maxHpBoost = 1;
    grantExp(1000);
    assert.equal(player.hp, Math.floor(105 * 1.2 * 1.1));
    adjustPlayerLevel(1);
    assert.equal(player.hp, Math.floor(110 * 1.2 * 1.1));
    domainCrystals = [crystal('abilityDown')];
    player.hp = 1;
    showSelectionScreen();
    assert.equal(player.hp, 121);
    assert.equal(JSON.parse(localStorage.getItem('roguelike_save_v1')).player.hp, 121);
    player.hp = 60;
    captureSandboxSnapshot();
    sandboxRuntime.active = true;
    sandboxRuntime.config = { playerLevel: 1 };
    setSandboxInteractiveEnabled(true);
    player.hp = 10;
    applySandboxGodMode(true);
    showSelectionScreen();
    assert.equal(player.hp, 60, 'leaving sandbox restores original HP, not God mode or a free heal');

    Object.assign(player, { level: 100, maxHp: 100, hp: 100, inventory: new Inventory() });
    gameScreen.style.display = 'block';
    mapState.setSize(6, 6);
    map = mapState.setMap(Array.from({ length: 6 }, () => Array(6).fill(0)));
    resetTileMetadata();
    stairs = null;
    enemies = [];
    engine.beginDungeonRunContext();
    const damageBefore = stats().damageTaken;
    activateSkillEffect('gimmickNullify', 1);
    for (const floorType of ['poison', 'bomb', 'ice', 'conveyor']) {
        tileMeta[2][2] = { floorType, floorDir: 'right' };
        assert.equal(applyPostMoveEffects().continueSliding, false);
        assert.equal(player.hp, 100);
        assert.equal(player.x, 2);
        assert.equal(getTileFloorType(2, 2), floorType);
    }
    advanceSkillEffects();
    advanceSkillEffects();
    tileMeta[2][2] = { floorType: 'poison' };
    applyPostMoveEffects();
    assert.equal(player.hp, 90);
    applyPlayerStatusEffect('poison', { duration: 1 });
    processPlayerStatusTurnStart();
    hatenaApplyBombDamage(0.2);
    assert.equal(player.hp, 60);
    assert.equal(stats().damageTaken - damageBefore, 40);
    assert.equal(engine.currentRunContext.metrics.damageTaken, 40);

    // Knockback onto a lethal bomb immediately in front of a wall. No second collision.
    tileMeta[2][3] = { floorType: 'bomb' };
    map[2][4] = 1;
    applyKnockbackFromEnemy(makeEnemy({ x: 1 }), 1, 0);
    assert.equal(isGameOver, true);
    assert.equal(stats().deaths, 1);
    assert.equal(stats().damageTaken - damageBefore, 140);
    assert.equal(engine.currentRunContext.metrics.damageTaken, 140);
}
