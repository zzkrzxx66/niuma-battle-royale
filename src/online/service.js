import { ONLINE_ENABLED, supabase, defaultDailyChallenge, todayKey } from './client.js';
import { loadLocalSaveBundle, applyLocalSaveBundle, queuePendingScore, loadPendingScores, savePendingScores } from './localSave.js';

const SCORE_VERSION = '0.6.0';
let onlineState = {
  conflict: false,
  ready: false,
  configured: ONLINE_ENABLED,
  online: false,
  profile: null,
  cloudSave: null,
  dailyChallenge: defaultDailyChallenge(),
  lastError: ONLINE_ENABLED ? '' : '未配置 Supabase，当前为本地离线模式',
  setupHints: ONLINE_ENABLED ? [] : ['填写 VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY 后重新构建'],
};
const listeners = new Set();
const emit = () => listeners.forEach(fn => fn(onlineState));
const setState = patch => { onlineState = { ...onlineState, ...patch }; emit(); };

function friendlyError(err) {
  const msg = String(err?.message || err || '');
  const code = String(err?.code || err?.error_code || '');
  const lower = msg.toLowerCase();
  if (code === 'anonymous_provider_disabled' || lower.includes('anonymous sign-ins are disabled') || lower.includes('anonymous_provider_disabled')) {
    return {
      message: '匿名登录未开启：请到 Supabase → Authentication → Providers → Anonymous 打开',
      hints: [
        '打开 Supabase 项目后台',
        'Authentication → Providers → Anonymous → Enable',
        '保存后回到游戏点“重新连接”',
      ],
    };
  }
  if (code === 'PGRST205' || lower.includes('could not find the table') || lower.includes('schema cache')) {
    return {
      message: '数据表未创建：请在 SQL Editor 执行 supabase-light-online.sql',
      hints: [
        '打开 Supabase → SQL Editor',
        '粘贴并运行 supabase-light-online.sql',
        '确认 profiles / cloud_saves / leaderboard_scores / daily_challenges 已创建',
      ],
    };
  }
  if (lower.includes('could not find a relationship') || lower.includes('relationship between')) {
    return {
      message: '排行榜关联查询失败，请更新到最新版客户端',
      hints: ['安装最新 APK 后重开排行榜', '旧版依赖表关系嵌入，新版已改为分步查询'],
    };
  }
  if (lower.includes('failed to fetch') || lower.includes('network') || lower.includes('load failed')) {
    return {
      message: '网络连接失败，暂时使用本地模式',
      hints: ['检查手机网络', '确认 Supabase 项目未暂停', '稍后点“重新连接”'],
    };
  }
  if (lower.includes('jwt') || lower.includes('invalid api key') || lower.includes('apikey')) {
    return {
      message: 'Supabase Key 无效，请检查 VITE_SUPABASE_ANON_KEY',
      hints: ['到 Project Settings → API 复制 anon public key', '更新 .env.local 与 GitHub Secrets 后重新构建'],
    };
  }
  return { message: msg || '未知联机错误', hints: [] };
}

export function subscribeOnline(fn) { listeners.add(fn); return () => listeners.delete(fn); }
export function getOnlineState() { return onlineState; }

export async function initOnline() {
  if (!ONLINE_ENABLED) {
    setState({
      ready: true,
      online: false,
      lastError: '未配置 Supabase，当前为本地离线模式',
      setupHints: ['填写 VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY 后重新构建'],
    });
    return onlineState;
  }
  try {
    let { data: { session } } = await supabase.auth.getSession();
    if (!session) {
      const r = await supabase.auth.signInAnonymously();
      if (r.error) throw r.error;
      session = r.data.session;
    }
    const user = session?.user;
    if (!user) throw new Error('匿名登录失败');
    await ensureProfile(user.id);
    const [profile, cloudSave, dailyChallenge] = await Promise.all([
      fetchProfile(user.id), fetchCloudSave(user.id), fetchDailyChallenge(),
    ]);
    const conflict = hasConflict(cloudSave);
    setState({ ready: true, online: true, profile, cloudSave, dailyChallenge, conflict, lastError: '', setupHints: [] });
    // 在云端已有另一份进度时，等玩家主动选择，避免加载过程中替换正在使用的本地数据。
    if (!conflict) await uploadCloudSave();
    await flushPendingScores();
    return onlineState;
  } catch (e) {
    const f = friendlyError(e);
    setState({ ready: true, online: false, lastError: f.message, setupHints: f.hints });
    return onlineState;
  }
}

async function ensureProfile(userId) {
  const nickname = localStorage.getItem('niuma_nickname') || `匿名牛马${userId.slice(0, 4)}`;
  const { error } = await supabase.from('profiles').upsert({ id: userId, nickname, updated_at: new Date().toISOString() }, { onConflict: 'id', ignoreDuplicates: true });
  if (error) throw error;
}
async function fetchProfile(userId) {
  const { data, error } = await supabase.from('profiles').select('*').eq('id', userId).single();
  if (error) throw error;
  if (data?.nickname) localStorage.setItem('niuma_nickname', data.nickname);
  return data;
}
async function fetchCloudSave(userId) {
  const { data, error } = await supabase.from('cloud_saves').select('*').eq('player_id', userId).maybeSingle();
  if (error) throw error;
  return data;
}
function hasConflict(cloud) {
  if (!cloud) return false;
  if (cloud.server_updated_at !== localStorage.getItem('niuma_cloud_revision')) return true;
  // 设备丢失本地进度但还保留上次同步标记时，先让玩家核对两份进度。
  const localTime = localStorage.getItem('niuma_local_updated_at');
  const cloudTime = cloud.data?.localUpdatedAt;
  if (cloudTime && (!localTime || Date.parse(localTime) < Date.parse(cloudTime))) return true;
  return !localTime && cloud.data?.gold > 0 && !localStorage.getItem('niuma_gold');
}
let sync = Promise.resolve();
function serialize(fn) {
  const next = sync.then(fn, fn);
  sync = next.catch(() => {});
  return next;
}
function conflictResult(cloudSave) {
  setState({ conflict: true, cloudSave });
  return { ok: false, conflict: true, message: '云端进度已变化，请核对余额和更新时间后再选择。' };
}
async function syncSave(direction, confirmedRevision) {
  if (!ONLINE_ENABLED) return { ok: false, offline: true, message: '本地模式，未配置云存档' };
  try {
    const before = localStorage.getItem('niuma_local_updated_at');
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('未登录');
    const cloud = await fetchCloudSave(user.id);
    if (confirmedRevision && confirmedRevision !== cloud?.server_updated_at) return conflictResult(cloud);
    if (hasConflict(cloud) && !confirmedRevision) return conflictResult(cloud);
    let saved = cloud;
    if (direction === 'download') {
      if (!cloud?.data) return { ok: false, message: '云端暂无存档' };
      if (before !== localStorage.getItem('niuma_local_updated_at')) return conflictResult(cloud);
      applyLocalSaveBundle(cloud.data);
    } else {
      const bundle = loadLocalSaveBundle();
      if (cloud && !confirmedRevision && bundle.localUpdatedAt === cloud.data?.localUpdatedAt &&
          bundle.gold === cloud.data?.gold && bundle.version === cloud.data?.version) return { ok: true, cloudSave: cloud };
      if (cloud && confirmedRevision) localStorage.setItem('niuma_cloud_backup', JSON.stringify(cloud.data));
      const stamp = new Date(Math.max(Date.now(), (Date.parse(cloud?.server_updated_at) || 0) + 1)).toISOString();
      const row = { player_id: user.id, save_version: bundle.version, data: bundle,
        client_updated_at: bundle.localUpdatedAt || stamp, server_updated_at: stamp };
      const table = supabase.from('cloud_saves');
      const write = cloud ? table.update(row).eq('player_id', user.id).eq('server_updated_at', cloud.server_updated_at) : table.insert(row);
      const { data, error } = await write.select('*').maybeSingle();
      if (error && error.code !== '23505') throw error;
      if (!data) return conflictResult(await fetchCloudSave(user.id));
      saved = data;
    }
    localStorage.setItem('niuma_cloud_revision', saved.server_updated_at);
    setState({ cloudSave: saved, conflict: false, online: true, lastError: '', setupHints: [] });
    return { ok: true, cloudSave: saved };
  } catch (error) {
    const f = friendlyError(error);
    setState({ online: false, lastError: f.message, setupHints: f.hints });
    return { ok: false, error, message: f.message };
  }
}
export const uploadCloudSave = revision => serialize(() => syncSave('upload', revision));
export const downloadCloudSave = revision => serialize(() => syncSave('download', revision));
export async function updateNickname(nickname) {
  const safe = String(nickname || '').trim().slice(0, 12) || '匿名牛马';
  localStorage.setItem('niuma_nickname', safe);
  if (!ONLINE_ENABLED) { setState({ profile: { ...(onlineState.profile || {}), nickname: safe } }); return { ok: true }; }
  try {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('未登录');
    const { data, error } = await supabase.from('profiles').update({ nickname: safe, updated_at: new Date().toISOString() }).eq('id', user.id).select('*').single();
    if (error) throw error;
    setState({ profile: data, online: true, lastError: '', setupHints: [] });
    return { ok: true, profile: data };
  } catch (e) {
    const f = friendlyError(e);
    setState({ lastError: f.message, setupHints: f.hints });
    return { ok: false, error: e, message: f.message };
  }
}
export async function fetchDailyChallenge(date = todayKey()) {
  if (!ONLINE_ENABLED) return defaultDailyChallenge(date);
  const { data, error } = await supabase.from('daily_challenges').select('*').eq('challenge_date', date).maybeSingle();
  if (error) throw error;
  return data || defaultDailyChallenge(date);
}
export async function getLeaderboard(mode = 'classic', challengeDate = null, limit = 50) {
  if (!ONLINE_ENABLED) return { items: [], offline: true };
  try {
    // 不依赖 PostgREST 表关系嵌入：先取成绩，再按 player_id 批量补昵称
    let q = supabase
      .from('leaderboard_scores')
      .select('id, player_id, mode, challenge_date, score, survive_time, kills, level, boss_killed, created_at, run_result')
      .eq('mode', mode)
      .eq('client_version', SCORE_VERSION)
      .eq('suspicious', false)
      .order('score', { ascending: false })
      .order('id', { ascending: true })
      .limit(limit);
    if (challengeDate) q = q.eq('challenge_date', challengeDate);
    else q = q.is('challenge_date', null);
    const { data, error } = await q;
    if (error) throw error;
    const rows = data || [];
    const ids = [...new Set(rows.map(x => x.player_id).filter(Boolean))];
    let profileMap = {};
    if (ids.length) {
      const { data: profiles, error: pErr } = await supabase
        .from('profiles')
        .select('id, nickname, avatar_key, title')
        .in('id', ids);
      if (pErr) throw pErr;
      profileMap = Object.fromEntries((profiles || []).map(p => [p.id, p]));
    }
    return {
      items: rows.map((x, i) => ({
        rank: i + 1,
        ...x,
        profiles: profileMap[x.player_id] || { nickname: '匿名牛马' },
      })),
      offline: false,
    };
  } catch (e) {
    const f = friendlyError(e);
    setState({ lastError: f.message, setupHints: f.hints });
    return { items: [], error: e, message: f.message };
  }
}
export function calcScore(run) {
  if (run.mode === 'endless') return (run.endlessWave || 0) * 10000 + Math.min(9999, run.kills || 0);
  if (!run.rank) return 0;
  const place = Math.max(0, 20 - run.rank) * 10000;
  const bonus = (run.kills || 0) * 250 + (run.bossKilled ? 2000 : 0);
  return (run.outcome === 'win' ? 250000 : 0) + place + Math.min(9999, bonus);
}
export function isSuspicious(run) {
  if ((run.surviveTime || 0) < 0 || (run.surviveTime || 0) > 5400) return true;
  if ((run.kills || 0) > Math.max(200, (run.surviveTime || 1) * 12)) return true;
  if ((run.level || 0) > 80) return true;
  if ((run.goldEarned || 0) > 5000) return true;
  if ((run.legendaryIds || []).length > 6) return true;
  return false;
}
export async function submitScore(run) {
  const payload = { ...run, score: calcScore(run), suspicious: isSuspicious(run), client_version: SCORE_VERSION };
  if (!ONLINE_ENABLED || (run.mode === 'classic' && !run.rank))
    return { ok: false, offline: !ONLINE_ENABLED, unranked: !run.rank && run.mode === 'classic', score: payload.score };
  // 旧版本队列保留原分值和版本，不会混入本版榜单。
  if (run.queuedAt && run.client_version !== SCORE_VERSION) {
    payload.client_version = run.client_version || 'legacy'; payload.score = run.score || 0;
  }
  try {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('未登录');
    const row = {
      run_result: {
        outcome: payload.outcome, rank: payload.rank, wave: payload.endlessWave, eliminated: payload.eliminated,
        trialMonths: payload.trialMonths, combatTime: payload.combatTime,
        dailyGold: payload.dailyGold, achievementGold: payload.achievementGold,
      },
      player_id: user.id, mode: payload.mode || 'classic', challenge_date: payload.challengeDate || null,
      score: payload.score, survive_time: payload.surviveTime || 0, kills: payload.kills || 0, level: payload.level || 1,
      boss_killed: !!payload.bossKilled, boss_kill_time: payload.bossKillTime || null, gold_earned: payload.goldEarned || 0,
      character_id: payload.characterId || null, difficulty: payload.difficulty || 'normal', weapon_ids: payload.weaponIds || [],
      legendary_ids: payload.legendaryIds || [], client_version: payload.client_version, run_hash: payload.runHash || null, suspicious: payload.suspicious,
    };
    const { error } = await supabase.from('leaderboard_scores').insert(row);
    if (error && error.code !== '23505') throw error;
    return { ok: true, score: payload.score, suspicious: payload.suspicious };
  } catch (e) {
    const f = friendlyError(e);
    if (!run.queuedAt) queuePendingScore(payload);
    setState({ online: false, lastError: f.message, setupHints: f.hints });
    return { ok: false, queued: true, error: e, score: payload.score, message: f.message };
  }
}
let flushing;
export function flushPendingScores() {
  if (!ONLINE_ENABLED) return;
  if (!flushing) flushing = (async () => {
    for (const score of loadPendingScores()) {
      const result = await submitScore(score);
      if (result.ok || result.unranked) {
        savePendingScores(loadPendingScores().filter(s => score.runHash ? s.runHash !== score.runHash : s.queuedAt !== score.queuedAt));
      }
    }
  })().finally(() => { flushing = null; });
  return flushing;
}
