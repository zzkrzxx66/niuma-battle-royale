import { touchLocalSave } from './timestamp.js';
import { loadShopUpgrades, saveShopUpgrades } from '../game/data/shop.js';
import { loadAchievements, saveAchievements, loadStats, saveStats } from '../game/data/achievements.js';
import { loadDex, saveDex } from '../game/data/dex.js';

const getJson = (key, fallback = null) => {
  try { return JSON.parse(localStorage.getItem(key) || JSON.stringify(fallback)); } catch (e) { return fallback; }
};
const setJson = (key, value) => {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) {}
};
const getInt = (key, fallback = 0) => {
  try {
    const v = Number.parseInt(localStorage.getItem(key), 10);
    return Number.isFinite(v) ? v : fallback;
  } catch { return fallback; }
};
const setInt = (key, v) => {
  try { localStorage.setItem(key, String(Math.max(0, Math.floor(v || 0)))); } catch (e) {}
};

export function loadLocalSaveBundle() {
  return {
    version: 2,
    dailyClaims: getJson('niuma_daily_claims', {}),
    gold: getInt('niuma_gold'),
    shopUpgrades: loadShopUpgrades(),
    achievements: loadAchievements(),
    stats: loadStats(),
    dex: loadDex(),
    best: {
      classic: getJson('niuma_best', null),
      endlessWave: getInt('niuma_endless_best'),
    },
    settings: {
      trial: getInt('niuma_trial', 1),
      chosenWeapon: localStorage.getItem('niuma_chosen_weapon') || '',
      fireMode: getInt('niuma_firemode'),
    },
    localUpdatedAt: localStorage.getItem('niuma_local_updated_at') || null,
  };
}

export function applyLocalSaveBundle(data = {}) {
  if (!data || ![1, 2].includes(data.version) || !Number.isFinite(data.gold)) throw new Error('存档版本或余额无效');
  const before = loadLocalSaveBundle();
  localStorage.setItem('niuma_save_backup', JSON.stringify(before));
  const merged = { ...data.dailyClaims, ...before.dailyClaims };
  setJson('niuma_daily_claims', merged);
  if (Number.isFinite(data.gold)) setInt('niuma_gold', data.gold);
  if (data.shopUpgrades) saveShopUpgrades(data.shopUpgrades);
  if (data.achievements) saveAchievements(data.achievements);
  if (data.stats) saveStats(data.stats);
  if (data.dex) saveDex(data.dex);
  if (data.best?.classic === null) localStorage.removeItem('niuma_best');
  if (data.best?.classic) setJson('niuma_best', data.best.classic);
  if (Number.isFinite(data.best?.endlessWave)) setInt('niuma_endless_best', data.best.endlessWave);
  if (data.settings) {
    if (Number.isFinite(data.settings.trial)) setInt('niuma_trial', data.settings.trial);
    if (typeof data.settings.chosenWeapon === 'string') localStorage.setItem('niuma_chosen_weapon', data.settings.chosenWeapon);
    if (Number.isFinite(data.settings.fireMode)) setInt('niuma_firemode', data.settings.fireMode);
  }
  if (data.localUpdatedAt && Object.keys(merged).every(date => data.dailyClaims?.[date])) localStorage.setItem('niuma_local_updated_at', data.localUpdatedAt);
  else touchLocalSave();
  window.dispatchEvent(new Event('niuma-save-restored'));
}

export function hasClaimed(date) { return !!getJson('niuma_daily_claims', {})[date]; }
export function claimDailyReward(challenge) {
  const date = challenge?.challenge_date;
  if (!date || hasClaimed(date)) return 0;
  const amount = Math.max(0, Math.floor(challenge.reward_gold ?? 80));
  const claims = getJson('niuma_daily_claims', {});
  setJson('niuma_daily_claims', { ...claims, [date]: true });
  touchLocalSave();
  return amount;
}

export { touchLocalSave } from './timestamp.js';
export function loadPendingScores() { return getJson('niuma_pending_scores', []); }
export function savePendingScores(v) { setJson('niuma_pending_scores', Array.isArray(v) ? v.slice(-20) : []); }
export function queuePendingScore(score) {
  const q = loadPendingScores();
  if (score.runHash && q.some(s => s.runHash === score.runHash)) return;
  q.push({ ...score, queuedAt: new Date().toISOString() });
  savePendingScores(q);
}
