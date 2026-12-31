// 仅加载本机 Vite 项目。每次运行都使用临时浏览器上下文，联机测试使用内存中的存档。
import { chromium } from 'playwright-core';
import { createServer } from 'vite';
import assert from 'node:assert/strict';
import { existsSync, globSync } from 'node:fs';
import { homedir } from 'node:os';

const executablePath = process.env.CHROMIUM_PATH || [
  chromium.executablePath(), '/usr/bin/google-chrome',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  ...globSync(homedir() + '/.cache/ms-playwright/chromium_headless_shell-*/chrome-linux/headless_shell').sort().reverse(),
  '/usr/bin/chromium', '/usr/bin/chromium-browser',
].find(p => existsSync(p));
const server = await createServer({
  server: { host: '127.0.0.1', port: 0, hmr: false, open: false },
  define: { 'import.meta.env.VITE_SUPABASE_URL': '""', 'import.meta.env.VITE_SUPABASE_ANON_KEY': '""' },
  logLevel: 'error',
});
let browser;
try {
  await server.listen();
  const url = server.resolvedUrls.local[0];
  browser = await chromium.launch({ executablePath });
  const errors = [];
  async function gamePage(touch = false) {
    const page = await browser.newPage({ viewport: { width: 844, height: 390 }, isMobile: touch, hasTouch: touch });
    page.on('pageerror', error => errors.push(error.message));
    await page.route('**/*', route => new URL(route.request().url()).origin === new URL(url).origin
      ? route.continue() : route.abort());
    await page.addInitScript(manual => {
      if (manual) window.requestAnimationFrame = () => 0;
      window.AudioContext = window.webkitAudioContext = undefined;
    }, !touch);
    await page.goto(url);
    await page.waitForFunction(() => window.__niuma, null, { polling: 50 });
    return page;
  }
  const page = await gamePage();
  await page.evaluate(async () => {
    const game = await import('/src/game/core.js');
    const save = await import('/src/online/localSave.js');
    const { calcScore } = await import('/src/online/service.js');
    const { touch } = await import('/src/game/input.js');
    const { loadStats, loadAchievements } = await import('/src/game/data/achievements.js');
    const check = (ok, message) => { if (!ok) throw new Error(message); };
    const tick = (n = 1) => { for (let i = 0; i < n; i++) game.update(1 / 60); };
    touch.using = true;
    let seed = 99;
    Math.random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
    function targetPractice() {
      game.startGame('battle', { months: 1 });
      tick();
      const g = game.getG(), player = g.player, target = g.units.find(u => u.mobType === 'email');
      g.units = [player, target];
      g.obstacles = []; g.pickups = []; g.projs = [];
      Object.assign(g.trial, { waveT: 99999, burstLeft: 0, trickleT: 99999, bossThisWave: true });
      Object.assign(target, { x: player.x + 110, y: player.y, hp: 1e6, hpBase: 1e6, spdBase: 0 });
      Object.assign(player.weapon, { id: 'kimi', cd: 9999 });
      return { g, player, target };
    }
    for (const lv of [1, 2, 3]) {
      const { g, player, target } = targetPractice();
      player.subs.whiteboard = { lv, t: 0 };
      tick();
      const shields = g.projs.filter(p => p.block);
      check(shields.length === (lv === 3 ? 2 : 1), '白板数量错误');
      const s = shields[0];
      const incoming = { ...s, x: s.x + 16, vx: -960, vy: 0, spd: 960, owner: target,
        shape: 'dot', r: 2, block: false, hit: new Set(), dmg: 10 };
      g.projs.push(incoming);
      tick(3);
      check(incoming.dead && player.hp === 100 && !s.dead, '白板未拦截来弹');
      tick(50);
      check(target.hp < 1e6 && s.hit.has(target), '白板没有撞击伤害');
      tick(40);
      check(!g.projs.some(p => p.block), '白板没有到期');
    }
    for (const id of ['kimi', 'gemini', 'chatgpt', 'claude']) {
      for (const dt of [1 / 120, 1 / 60, 0.033]) for (const vertical of [true, false]) {
        const { player, target } = targetPractice();
        player.weapon.id = id; player.weapon.cd = 0;
        target.x = player.x + (vertical ? 0 : 137); target.y = player.y + (vertical ? 137 : 0);
        game.update(dt);
        if (id !== 'claude') player.weapon.cd = 9999;
        for (let i = 0; i < 1.65 / dt; i++) game.update(dt);
        check(target.hp < 1e6, id + ' 静止靶未命中，步长 ' + dt + ' 纵向 ' + vertical);
      }
    }
    // 用固定靶分开验证六个组合，再检查选卡去重和激活。
    {
      const { player, target } = targetPractice();
      player.builds.rush = true; player.weapon.cd = 1;
      player.builds.auto = true; player.subs.keyboard = { lv: 1, t: 1 };
      tick();
      check(Math.abs(player.weapon.cd - 1 + 1.25 / 60) < 1e-6, '疯狂加班射速');
      check(Math.abs(player.subs.keyboard.t - 1 + 1.35 / 60) < 1e-6, '自动办公冷却');
      player.moveT = 2; const speed = game.speedOf(player); player.builds.sprint = true;
      check(Math.abs(game.speedOf(player) - 1.15 * speed) < .001, '带薪摸鱼移速');
      player.builds.sprint = false; player.builds.wealth = true;
      game.gainXp(player, 8); check(player.xp === 5, '带薪进修经验');
      player.builds.guard = true;
      game.applyDamage(player, 5, target);
      check(player.shield === 3 && target.hp === 1e6 - 4 && player.hp === 100, '拒绝背锅反弹和护盾');
      game.applyDamage(player, 5, target); check(player.hp === 98, '拒绝背锅冷却');
      player.builds.risk = true; player.hp = 40;
      game.applyDamage(target, 10, player); check(target.hp === 1e6 - 19, '离职倒计时残血增伤');
    }
    {
      const { player, g } = targetPractice();
      const { SKILLS } = await import('/src/game/data/skills.js');
      const { buildProgress } = await import('/src/game/data/builds.js');
      for (const id of ['paid_toilet', 'paid_toilet', 'sysprompt']) {
        g.pendingLevels = 1; tick();
        const ref = SKILLS.find(s => s.id === id);
        game.getLevelChoices()[0] = { kind: ref ? 'skill' : 'tech', id, ref };
        game.pickLevelChoice(0);
        check(buildProgress(player, 'guard') === (ref ? 1 : 2) && !!player.builds.guard === !ref, '重复选卡或技术卡激活异常');
      }
      check(player.shield === 30 && player.tech.sysprompt === 1, '技术卡效果未生效');
      g.trial.waveT = 0; tick();
      const pos = game.getLevelChoices().findIndex(c => c.kind === 'distill');
      const selected = game.getLevelChoices()[pos].id;
      game.pickLevelChoice(pos);
      check(player.distills[selected] && !player.active && !Object.keys(player.subs).length, '蒸馏预览与实际不符或占用槽位');
    }
    // 入职礼包和自然升级可以在同一帧发生。重抽保留两件二级副武器与一项蒸馏。
    const { g: promoted, player: newHire } = targetPractice();
    promoted.extraCard = true;
    game.gainXp(newHire, 28);
    promoted.trial.waveT = 0; promoted.rerollCredits = 32; tick();
    check(promoted.pendingLevels === 2 && newHire.subSlotCount === 4, '转正覆盖已有升级');
    for (let i = 0; i < 32; i++) {
      game.rerollLevelup();
      const cards = game.getLevelChoices();
      check(cards.length === 3 && cards.every(c => c.gift) && cards.filter(c => c.kind === 'sub').length === 2 &&
        cards.filter(c => c.kind === 'distill').length === 1, '转正礼物被普通升级覆盖');
      if (game.getLevelChoices().some(c => c.id === 'whiteboard')) break;
    }
    game.pickLevelChoice(game.getLevelChoices().findIndex(c => c.id === 'whiteboard'));
    check(newHire.subs.whiteboard?.lv === 2 && game.getState() === 'levelup' && promoted.pendingLevels === 1, '礼包与自然升级叠加');
    check(game.getLevelChoices().length === 4, '领取转正奖励后应恢复常规四选一');
    game.pickLevelChoice(0); tick();
    check(promoted.projs.some(p => p.block) && game.getState() === 'playing', '礼包白板未发射');
    localStorage.clear();
    game.startGame('battle', { months: 3 }); tick();
    const temp = game.getG(), trainee = temp.player;
    check(game.chipTarget().id === trainee.weapon.id, '开局没有同款芯片');
    game.gainXp(trainee, 10);
    game.applyDamage(trainee, 10000, null);
    check(trainee.alive && trainee.xp === 5 && temp.trial.revivedThisWave, '首升前救济');
    game.gainXp(trainee, 20); tick();
    check(game.getState() === 'levelup' && game.getLevelChoices().some(s => s.kind === 'sub'), '首升缺副武器');
    game.pickLevelChoice(0);
    check(!loadAchievements().first_game && temp.goldEarned === 3, '首局奖励时机');
    trainee.invulnT = 0; game.applyDamage(trainee, 1e5, null); tick(70);
    check(temp.result?.rank === null && !game.loadBest() && !!loadAchievements().first_game, '试用期结算');
    const { player: worker, g: trial, target: email } = targetPractice();
    game.applyDamage(email, 2e6, worker);
    check(trial.eliminated.mobs === 1 && !trial.kills && save.loadLocalSaveBundle().dex.mobs.email, '琐事击败与图鉴');
    game.startGame('endless'); tick(305);
    check(game.getG().endlessWave === 1 && !game.getG().latentBots && game.getG().units.length > 1, '无尽首波');
    game.restartGame(); check(game.getG().mode === 'endless', '无尽重开');
    localStorage.clear(); localStorage.niuma_trial = '0';
    const bundle = save.loadLocalSaveBundle();
    localStorage.niuma_trial = '5'; save.applyLocalSaveBundle(bundle);
    check(save.loadLocalSaveBundle().settings.trial === 0 && JSON.parse(localStorage.niuma_save_backup).settings.trial === 5, '免试存档及备份');
    game.startGame(); check(game.aliveWorkers() === 20 && !game.getG().trial.active, '免试应直接开赛');
    const direct = game.getG(), rival = direct.units.find(u => u.bot);
    Object.assign(rival, { invulnT: 0, shield: 0 });
    game.applyDamage(rival, 29, direct.player);
    check(direct.directDamage === 29 && direct.player.level === 1, '免试首升提前触发');
    game.applyDamage(rival, 1, direct.player);
    check(direct.player.level === 2 && direct.goldEarned === 3, '免试首升阈值');
    game.startGame('battle', { months: 0 });
    const late = game.getG();
    late.units = late.units.slice(0, 2); late.t = 430; tick();
    check(!late.bossSpawned && late.duelAt == null, '仍有两名员工时提前进入决战');
    game.restartGame();
    const finalist = game.getG();
    finalist.units = [finalist.player]; finalist.player.hp = 5; tick();
    check(finalist.duelIntro > 0 && !finalist.boss && !finalist.projs.length && !finalist.pickups.length &&
      finalist.player.hp === 100 && !finalist.zone.shrinking, '独胜后未清场或回血');
    const at = finalist.t;
    game.togglePause(); tick(180); game.togglePause(); tick(120);
    check(finalist.t === at && !finalist.bossSpawned, '过场未暂停或消耗战斗时间');
    tick(40);
    check(finalist.boss?.alive && finalist.zone.r === 275, '决战未启动');
    game.applyDamage(finalist.player, 1e6, finalist.boss); tick(90);
    check(finalist.result?.outcome === 'dead' && finalist.result.rank === 1 && game.loadBest()?.win === false,
      '最后员工倒下不能算作通关');
    game.restartGame();
    const duel = game.getG(); duel.units = [duel.player]; tick(162);
    const ai = duel.boss.bossAI;
    ai.stampT = ai.summonT = ai.distillT = .01;
    duel.player.subs.monitor = { lv:1, ang:0 }; tick();
    check(ai.stamp && ai.lastCopy?.label && duel.boss.shield > 0, '盖章预警或偷学副武器');
    const hr = duel.units.find(u => u.isHR);
    check(hr && !game.isFoe(hr, duel.boss) && game.isFoe(hr, duel.player), '决战 HR 阵营');
    duel.player.y += 100; tick(58);
    check(!ai.stamp && duel.player.hp === 100, '离开裁员章后依然扣血');
    game.applyDamage(duel.boss, 1e6, duel.player); tick(90);
    check(duel.result?.outcome === 'win' && duel.result.duelTime >= 1 && game.loadBest()?.win, '经典通关或记录未更新');
    localStorage.niuma_shop = JSON.stringify({ hp_boost: 2 });
    const challenge = { title: '测试日', challenge_date: '2026-01-01', seed: 'abc', reward_gold: 120,
      rules: { weaponPool: ['kimi'], modifiers: { enemySpeedMul: 1.25, enemyHpMul: 1.2, bossTime: 2, goldMul: 1.5 } } };
    const layout = g => JSON.stringify([g.pickups, g.units.map(u => [u.x, u.y, u.hp, u.weapon.id])]);
    game.startGame('daily', { challenge });
    const first = layout(game.getG());
    for (const reward of [120, 0]) {
      game.restartGame();
      const g = game.getG(), pl = g.player, ai = g.units.find(u => u.bot);
      check(g.mode === 'daily' && first === layout(g) && !g.trial.active && pl.weapon.id === 'kimi', '每日重开或种子');
      check(pl.hp === 100 && ai.hpBase === 96 && Math.abs(game.speedOf(ai) - ai.spdBase * 1.25) < .01, '每日属性');
      const initial = game.loadGold();
      tick(110); check(!g.bossSpawned, '老板提前出场'); tick(15);
      const b = g.boss;
      check(b?.alive, '老板计时不生效');
      b.stunT = 1; b.bossAI.summonT = b.bossAI.pieT = 0;
      const pos = [b.x, b.y]; tick(12);
      check(!g.units.some(u => u.isHR) && !g.projs.some(p => p.owner === b) && pos[0] === b.x && pos[1] === b.y, '眩晕期间仍在行动');
      const prior = loadStats().bossKills || 0;
      b.stunT = 0; tick();
      const hr = g.units.find(u => u.isHR);
      check(hr && !hr.isBoss, '解除眩晕后没有独立的 HR');
      game.applyDamage(hr, 10000, pl);
      check(g.kills === 0 && g.eliminated.hr === 1 && !g.bossDead && (loadStats().bossKills || 0) === prior, 'HR 误算为同事或老板');
      game.applyDamage(ai, 1e5, pl);
      check(g.kills === 1 && g.eliminated.workers === 1, '同事统计');
      g.units = [pl, b]; game.applyDamage(b, 1e5, pl); tick(100);
      const run = g.result;
      check(run?.outcome === 'win' && run.bossKilled && run.dailyGold === reward && run.rank === 1, '首胜发奖或老板归属');
      check(run.goldEarned === Math.round((3 + 3 + 15) * 1.5), '每日金币倍率');
      tick(90);
      check(game.loadGold() === initial + run.goldEarned + run.achievementGold + reward, '结算重复或账目不符');
      check(calcScore(run) > calcScore({ ...run, outcome: 'dead', kills: 19 }), '通关优先');
    }
    check(calcScore({ mode: 'endless', endlessWave: 2 }) > calcScore({ mode: 'endless', endlessWave: 1, kills: 10000 }), '无尽波数排序');
  });
  console.log('战斗、成长、结算、每日重开与存档通过');
  // 用相同的客户端逻辑模拟另一台设备更新、写入竞态和成绩重试。禁止连接外部服务。
  const cloud = await browser.newPage();
  await cloud.route('**/*', route => {
    const u = new URL(route.request().url());
    if (u.origin !== new URL(url).origin) return route.abort();
    if (u.pathname === '/') return route.fulfill({ contentType: 'text/html', body: '<!doctype html><title>Save test</title>' });
    if (u.pathname === '/src/online/client.js') return route.fulfill({ contentType: 'application/javascript',
      body: 'export const ONLINE_ENABLED=true, supabase=window.mock, defaultDailyChallenge=()=>({}), todayKey=()=>"";' });
    return route.continue();
  });
  await cloud.goto(url);
  await cloud.evaluate(async () => {
    const check = (ok, message) => { if (!ok) throw new Error(message); };
    let row = null, race = false, offline = false;
    const scores = new Map();
    function otherDevice(gold) {
      row = { ...row, data: { ...row.data, gold }, server_updated_at: new Date(Date.parse(row.server_updated_at) + 1000).toISOString() };
    }
    window.mock = {
      auth: { getUser: async () => ({ data: { user: { id: 'p' } } }) },
      from(table) {
        const where = {};
        let change;
        return {
          select() { return this; },
          eq(key, value) { where[key] = value; return this; },
          update(value) { change = value; return this; },
          insert(value) {
            if (table === 'cloud_saves') { change = value; return this; }
            if (offline) return { error: new Error('network') };
            if (scores.has(value.run_hash)) return { error: { code: '23505' } };
            scores.set(value.run_hash, value);
            return {};
          },
          async maybeSingle() {
            if (change && race) { otherDevice(94); race = false; }
            if (change && where.server_updated_at && where.server_updated_at !== row.server_updated_at) return { data: null };
            if (change) row = change;
            return { data: row };
          },
        };
      },
    };
    const svc = await import('/src/online/service.js');
    const save = await import('/src/online/localSave.js');
    localStorage.niuma_gold = '20'; save.touchLocalSave();
    check((await svc.uploadCloudSave()).ok && row.data.gold === 20, '首次同步');
    const initial = row.server_updated_at;
    localStorage.removeItem('niuma_local_updated_at'); localStorage.removeItem('niuma_gold');
    check((await svc.uploadCloudSave()).conflict && row.data.gold === 20, '本地进度丢失后自动覆盖云端');
    localStorage.niuma_gold = '31'; save.touchLocalSave();
    otherDevice(83);
    check((await svc.uploadCloudSave()).conflict && row.data.gold === 83, '自动上传覆盖另一台设备');
    check((await svc.downloadCloudSave(initial)).conflict && localStorage.niuma_gold === '31', '过期确认未阻止下载');
    check((await svc.downloadCloudSave(row.server_updated_at)).ok && localStorage.niuma_gold === '83' &&
      JSON.parse(localStorage.niuma_save_backup).gold === 31, '下载和本地备份');
    localStorage.niuma_gold = '90'; save.touchLocalSave(); race = true;
    check((await svc.uploadCloudSave()).conflict && row.data.gold === 94, '读取和写入期间的云端更新丢失');
    check((await svc.uploadCloudSave(row.server_updated_at)).ok && row.data.gold === 90 &&
      JSON.parse(localStorage.niuma_cloud_backup).gold === 94, '确认上传和云端备份');
    const run = { mode: 'classic', rank: 3, runHash: 'x', eliminated: { workers: 2 }, kills: 2 };
    offline = true;
    await svc.submitScore(run); await svc.submitScore(run); await svc.flushPendingScores();
    check(save.loadPendingScores().length === 1 && !scores.size, '断网后成绩队列重复或丢失');
    offline = false;
    await Promise.all([svc.flushPendingScores(), svc.flushPendingScores()]);
    check(!save.loadPendingScores().length && scores.get('x')?.run_result.eliminated.workers === 2, '恢复连接后重试');
    check((await svc.submitScore(run)).ok && scores.size === 1 && !save.loadPendingScores().length, '重复成绩处理');
  });
  console.log('云存档冲突、备份、写入竞态、断网重试与成绩去重通过（本地模拟）');
  const mobile = await gamePage(true);
  const tap = name => mobile.getByRole('button', { name, exact: true }).tap({ timeout: 5000 });
  const playing = () => mobile.waitForFunction(() => __niuma.getState() === 'playing' &&
    __niuma.touch.using && document.querySelector('#btn-pause-m'), null, { timeout: 3000 });
  await mobile.evaluate(() => { localStorage.niuma_trial = '3'; });
  await tap('自定义');
  assert.equal(await mobile.locator('.month-grid [aria-pressed=true]').innerText(), '3 月');
  await tap('返回大厅'); await tap('图鉴'); await tap('流派');
  assert.equal(await mobile.locator('.entries article').count(), 6);
  await tap('返回大厅'); await tap('开始上班 经典大逃杀'); await playing();
  assert.deepEqual(await mobile.evaluate(() => [__niuma.getG().trial.months, localStorage.niuma_trial]), [1, '3']);
  await mobile.evaluate(() => {
    const g = __niuma.getG();
    Object.assign(g.player.weapon, { id: 'kimi', cd: 0 });
    const m = g.units.find(u => u.mobType === 'email');
    Object.assign(m, { x: g.player.x + 100, y: g.player.y, hp: 1000, hpBase: 1000, spdBase: 0 });
    g.units = [g.player, m]; g.trial.burstLeft = 0; g.trial.trickleT = 60;
  });
  const fire = async () => {
    const before = await mobile.evaluate(() => __niuma.getG().units[1].hp);
    await mobile.waitForFunction(hp => __niuma.getG().units[1].hp < hp, before, { timeout: 4000 });
  };
  await fire();
  await tap('暂停');
  await mobile.getByText('大字', { exact: true }).click();
  await tap('回去搬砖'); await playing(); await fire();
  await mobile.evaluate(() => __niuma.gainXp(__niuma.getG().player, 30));
  await mobile.locator('.skill-card').first().tap({ timeout: 4000 });
  await playing(); await fire();
  await mobile.evaluate(() => window.dispatchEvent(new Event('blur')));
  assert.equal(await mobile.evaluate(() => __niuma.getState()), 'paused');
  await mobile.reload();
  assert(await mobile.evaluate(() => document.documentElement.classList.contains('large-type')));
  console.log('触屏开火、暂停恢复、选卡、失焦与设置持久化通过');
  await mobile.evaluate(() => { localStorage.niuma_shop = JSON.stringify({ start_weapon: 1, extra_card: 1 }); });
  await mobile.setViewportSize({ width: 640, height: 360 });
  await mobile.reload();
  await tap('自定义');
  await mobile.locator('.choose-weapon select').selectOption('kimi');
  await tap('返回大厅'); await tap('开始上班 经典大逃杀'); await playing();
  assert.deepEqual(await mobile.evaluate(() => {
    const g = __niuma.getG();
    __niuma.gainXp(g.player, 30);
    return [g.trial.months, g.player.weapon.id, localStorage.niuma_trial];
  }), [1, 'kimi', '3']);
  await mobile.locator('.skill-card').nth(3).tap({ timeout: 4000 });
  await playing();
  await tap('暂停'); await tap('回到大厅'); await tap('无尽模式');
  await playing();
  assert.equal(await mobile.evaluate(() => __niuma.getG().player.weapon.id), 'kimi');
  console.log('小屏大字模式下内推信、面试加试和无尽自选武器通过');
  assert.deepEqual(errors, []);
} finally {
  await browser?.close();
  await server.close();
}
