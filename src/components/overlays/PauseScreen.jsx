import React from 'react';
import { activeBuilds } from '../../game/data/builds.js';
import { SKILLS } from '../../game/data/skills.js';
import { TECH, DISTILLS } from '../../game/data/tech.js';
import { SUBS } from '../../game/data/subweapons.js';
import { ACTIVES } from '../../game/data/actives.js';
import { getG, wpnName, restartGame, backToMenu, togglePause } from '../../game/core.js';
import { preferences, setPreference } from '../../game/preferences.js';
import { touch } from '../../game/input.js';
import * as bridge from '../../game/bridge.js';

export default function PauseScreen() {
  const game = getG();
  const pl = game.player, groups = activeBuilds(pl);
  const items = [
    ...Object.entries(pl.subs).map(([id, item]) => SUBS[id].name + ' Lv.' + item.lv),
    ...(pl.active ? [ACTIVES[pl.active.id].name + ' Lv.' + pl.active.lv] : []),
    ...SKILLS.filter(s => pl.skills[s.id]).map(s => s.name + ' ×' + pl.skills[s.id]),
    ...Object.keys(pl.tech).map(id => TECH[id].name + ' ×' + pl.tech[id]),
    ...Object.keys(pl.distills || {}).map(id => DISTILLS[id].name),
  ];
  const title = game.mode === 'daily' ? game.dailyChallenge.title : game.mode === 'endless' ? '无尽模式' : '经典大逃杀';
  return (
    <div className="overlay"><div className="overlay-body"><div className="paper pause-sheet">
      <div className="doc-no">{title}　 /　 休息申请已批准</div>
      <h2>带薪休息中</h2>
      <details className="my-build"><summary>{wpnName(pl)} · 已获 {items.length} 项能力 · 激活 {groups.length} 个流派</summary>
        {groups.map(g => <p key={g.name}><b>{g.name}</b>　{g.effect}</p>)}
        <p>{items.join(' · ') || '升级选卡，同一流派的两种能力可激活组合。'}</p>
      </details>
      <div className="quote">{game.duelAt != null ? '红章锁定后变向，离开红章范围。避开大饼，集中攻击老板。' : touch.using ? '左侧拖动移动，自动瞄准开火。靠近芯片后点右侧换枪或融合。' : 'WASD 移动 · T 切换托管 · E 换枪 · F 融合 · Q 技能 · Shift 冲刺'}</div>
      <Settings/>
      <p>重开或回大厅会放弃本局战绩和未结算的 {game.goldEarned} 金币。已解锁的成就保留。</p>
      <div className="btn-row">
        <button className="btn" onClick={togglePause}>回去搬砖</button>
        <button className="btn ghost" onClick={restartGame}>重开一局</button>
        <button className="btn ghost" onClick={backToMenu}>回到大厅</button>
      </div>
    </div></div></div>
  );
}

export function Settings() {
  return <>
      <div className="settings">
        {Object.entries({ music: '音乐', effects: '音效' }).map(([key, name]) => <label key={key}>
          {name}<input type="range" min="0" max="100" value={Math.round(preferences[key] * 100)}
            onChange={e => setPreference(key, Number(e.target.value) / 100)} />
        </label>)}
      </div>
      <div className="settings checks">
        {Object.entries({ shake: '屏震', flash: '受击闪光', numbers: '伤害数字', large: '大字' }).map(([key, name]) =>
          <label key={key}><input type="checkbox" checked={preferences[key]} onChange={e => setPreference(key, e.target.checked)} />{name}</label>)}
        <button className="btn ghost" onClick={() => bridge.emit('mute-toggle')}>{preferences.muted ? '开声音' : '静音'}</button>
      </div>
  </>;
}
