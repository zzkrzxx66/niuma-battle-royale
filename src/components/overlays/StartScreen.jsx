import React, { useEffect, useState } from 'react';
import { touchLocalSave } from '../../online/localSave.js';
import { WEAPONS, MAIN_WEAPON_IDS } from '../../game/data/weapons.js';
import { TUNE } from '../../game/constants.js';
import { COPY } from '../../game/data/copy.js';
import { IS_TOUCH } from '../../game/input.js';
import { startGame, loadBest, loadGold, loadEndlessBest } from '../../game/core.js';
import { loadShopUpgrades, getUpgradeLevel } from '../../game/data/shop.js';
import ShopScreen from './ShopScreen.jsx';
import AchievementScreen from './AchievementScreen.jsx';
import DexScreen from './DexScreen.jsx';
import LeaderboardScreen from './LeaderboardScreen.jsx';
import CloudSaveScreen from './CloudSaveScreen.jsx';
import DailyChallengeScreen from './DailyChallengeScreen.jsx';
import { Settings } from './PauseScreen.jsx';
import { useOnlineState } from '../../online/useOnlineState.js';
import worker from '../../assets/worker_native.png';
import boss from '../../assets/boss_native.png';

function Office() {
  return <svg className="office-window" viewBox="0 0 260 104" aria-hidden="true" shapeRendering="crispEdges">
    <defs>
      <clipPath id="hire"><rect x="51" y="26" width="31" height="70" /></clipPath>
      <clipPath id="chief"><rect x="175" y="6" width="42" height="90" /></clipPath>
    </defs>
    <path fill="#ed9974" d="M0 0h260v91H0z"/><path fill="#ffc385" d="M0 32h260v45H0z"/>
    <circle fill="#ffecac" cx="128" cy="40" r="24"/>
    <path fill="#fce2aa" d="M10 24h28v2H10zm7-3h12v3H17zm119 5h31v2h-31zm-6 4h22v1h-22zm93-13h29v2h-29z"/>
    {[30,55,43,20,41,54,49,28,37,58,27,40,18,42,31].map((top,i) => <g key={i} transform={`translate(${i*18} ${top})`}>
      <rect width="17" height="64" fill={i%3===0?'#575974':'#867187'}/>
      <path stroke="#f7b580" strokeWidth="2" strokeDasharray="3 3" d="M2 5h14M2 11h14M2 17h14M2 23h14"/>
    </g>)}
    <path fill="#283443" d="M0 0h260v4H0zm0 6h260v2H0zm0 5h260v1H0zm0 3h260v1H0zM21 0h4v76h-4zm69 0h5v76h-5zm73 0h5v76h-5zm71 0h4v76h-4zM0 67h260v13H0z"/>
    <path fill="#47616a" d="M0 78h260v26H0z"/><path fill="#7f9892" d="M0 78h260v2H0zm0 10h260v1H0zm0 12h260v1H0z"/>
    <path fill="#1c2835" d="M102 71h58v4h-58zm4 4h49v13h-49zm-2 0h3v16h-3zm50 0h3v16h-3z"/>
    <path fill="#fff3c2" d="M113 67h21v4h-21zm3-4h16v3h-16zm-1-4h15v3h-15zm25 4h6v8h-6z"/>
    <path fill="#19202b" d="M49 94h40v3H49zm117 0h54v3h-54z"/>
    <image href={worker} x="51" y="26" width="155" height="70" clipPath="url(#hire)"/>
    <g transform="translate(392 0) scale(-1 1)"><image href={boss} x="175" y="6" width="84" height="90" clipPath="url(#chief)"/></g>
    <path fill="#fff4d6" stroke="#222633" strokeWidth="1.5" d="M71 7h17v15h-7l-5 5v-5h-5z"/>
    <path fill="#c43526" d="M78 10h3v6h-3zm0 7h3v2h-3z"/>
  </svg>;
}

function getSetting(key, fallback) {
  try { return localStorage.getItem(key) ?? fallback; } catch { return fallback; }
}
function Options({ onClose, onStart, canChoose }) {
  const [months, setMonths] = useState(() => Math.min(6, Math.max(0, parseInt(getSetting('niuma_trial', '1'), 10) || 0)));
  const [weapon, setWeapon] = useState(() => {
    const saved = getSetting('niuma_chosen_weapon', '');
    return MAIN_WEAPON_IDS.includes(saved) ? saved : '';
  });
  const duration = Array.from({ length: months }, (_, i) => TUNE.trialWaveT(i + 1)).reduce((a,b) => a+b, 0);
  const save = (key, value) => {
    try { localStorage.setItem(key, String(value)); touchLocalSave(); } catch {}
  };
  return <Sheet title="自定义入职" onClose={onClose}>
    <p>试用期决定准备时间。大厅「开始上班」固定为 1 个月。</p>
    <div className="month-grid">{[0,1,2,3,4,5,6].map(n => <button key={n} className={n === months ? 'btn' : 'btn ghost'}
      aria-pressed={n === months} onClick={() => { setMonths(n); save('niuma_trial', n); }}>{n ? n+' 月' : '免试'}</button>)}</div>
    <div className="quote">{months ? `预计 ${duration} 秒转正 · 每月一次救济。活到月底即可，击败考官另奖金币。` : '高压开局 · 直接与 19 名同事竞争。造成 30 点同事伤害即可首次升级。'}</div>
    {canChoose ? <label className="choose-weapon">内推信 · 经典与无尽开局
      <select value={weapon} onChange={e => { setWeapon(e.target.value); save('niuma_chosen_weapon', e.target.value); }}><option value="">随机武器</option>
        {MAIN_WEAPON_IDS.map(id => <option key={id} value={id}>{WEAPONS[id].name}</option>)}
      </select></label> : <p>商城解锁「内推信」后可在这里选择开局武器。</p>}
    <div className="btn-row"><button className="btn" onClick={() => onStart(months)}>按此配置上班</button></div>
  </Sheet>;
}
function Sheet({ title, children, onClose }) {
  return <div className="overlay"><div className="overlay-body"><div className="paper file-sheet">
    <div className="doc-no">人事部　 /　 员工服务</div><h2>{title}</h2><hr/>{children}
    <div className="btn-row"><button className="btn ghost" onClick={onClose}>返回大厅</button></div>
  </div></div></div>;
}
export default function StartScreen() {
  const [view, setView] = useState('');
  const online = useOnlineState();
  const canChoose = getUpgradeLevel(loadShopUpgrades(), 'start_weapon') > 0;
  const best = loadBest(), record = loadEndlessBest();
  const close = () => setView('');
  useEffect(() => {
    const escape = e => { if (e.key === 'Escape' && view !== 'cloud') close(); };
    window.addEventListener('keydown', escape);
    return () => window.removeEventListener('keydown', escape);
  }, [view]);
  const action = (label, key) => <button className="btn ghost" onClick={() => setView(key)}>{label}</button>;
  const classic = months => startGame('battle', { months });
  return <div className="overlay lobby-screen"><div className="overlay-body">
    <main className="paper punch" inert={!!view}>
      <header><span>人事部　/　入职登记　<b>V0.6.0</b></span><span className="balance">金币　{loadGold()}</span></header>
      <div className="cover"><div><h1>{COPY.title}</h1><p>{COPY.subtitle}</p></div><Office/></div>
      <div className="steps">{[['试用期','生存约 60 秒'],['职场内卷','胜过 19 名同事'],['老板决战','击败会偷学的老板']].map(([title, caption],i) =>
        <div key={title}><b>0{i+1}</b><span><strong>{title}</strong><small>{caption}</small></span></div>)}</div>
      <div className="clock-in"><button className="btn" onClick={() => classic(1)}>开始上班 <small>经典大逃杀</small></button>{action('自定义','options')}</div>
      <div className="side-jobs">{action('每日挑战','daily')}<button className="btn ghost" onClick={() => startGame('endless')}>无尽模式</button></div>
      <footer>{action('商城','shop')}{action('图鉴','dex')}{action('成就','ach')}{action('设置','settings')}{action(online.conflict?'更多 · 待同步':'更多','more')}</footer>
      <div className="instructions">{IS_TOUCH ? '左侧拖动移动 · 自动射击 · 靠近芯片后可换枪或融合' : 'WASD 移动　鼠标射击　T 托管　ESC 暂停'}</div>
    </main>
    {view === 'options' && <Options onClose={close} onStart={classic} canChoose={canChoose}/>}
    {view === 'settings' && <Sheet title="声音与显示" onClose={close}><Settings/></Sheet>}
    {view === 'more' && <Sheet title="个人档案" onClose={close}>
      <p>{online.online ? online.profile?.nickname : '本地模式'}　·　{online.conflict ? '云存档待核对' : '进度自动保存'}</p>
      <div className="quote">经典最佳　{best ? (best.win ? '已通关' : '同事排名 #'+best.rank) : '暂无记录'}　 /　无尽最高　{record} 波</div>
      <div className="btn-row">{action('排行榜','leader')}{action('云存档','cloud')}</div></Sheet>}
    {view === 'shop' && <ShopScreen onClose={close}/>}
    {view === 'ach' && <AchievementScreen onClose={close}/>}
    {view === 'dex' && <DexScreen onClose={close}/>}
    {['leader','today'].includes(view) && <LeaderboardScreen initialMode={view === 'today' ? 'daily' : 'classic'} onClose={close}/>}
    {view === 'cloud' && <CloudSaveScreen onClose={close}/>}
    {view === 'daily' && <DailyChallengeScreen onClose={close} onLeaderboard={() => setView('today')}/>}
  </div></div>;
}
