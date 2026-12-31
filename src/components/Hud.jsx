import React, { useRef, useEffect, useState } from 'react';
import { TUNE } from '../game/constants.js';
import { fmtTime, clamp } from '../game/utils.js';
import { WEAPONS, LEGENDS, findRecipe, recipePartners, wdef } from '../game/data/weapons.js';
import { activeBuilds } from '../game/data/builds.js';
import { CURSES } from '../game/data/tech.js';
import { ACTIVES } from '../game/data/actives.js';
import { chipSprite } from '../game/sprites.js';
import { touch } from '../game/input.js';
import { getG, maxHp, aliveWorkers, chipTarget, beginEndlessWave, getFireMode, FIRE_MODES } from '../game/core.js';
import { drawMinimap } from '../game/render.js';
import * as bridge from '../game/bridge.js';

/* 武器芯片图标 */
function WeaponIcon({ color }) {
  const ref = useRef(null);
  useEffect(() => {
    const g = ref.current.getContext('2d');
    g.imageSmoothingEnabled = false;
    g.clearRect(0, 0, 12, 12);
    g.drawImage(chipSprite(color), 1, 2);
  }, [color]);
  return <canvas ref={ref} width={12} height={12} />;
}

/* 击杀播报（按游戏时间过期：暂停/升级弹窗期间不消失，卸载零残留计时器） */
function KillFeed() {
  const [items, setItems] = useState([]);
  useEffect(() => {
    let seq = 0;
    const offFeed = bridge.on('feed', ({ text, hl }) => {
      const g = getG();
      setItems(prev => [{ id: ++seq, text, hl, at: g ? g.t : 0 }, ...prev].slice(0, 8));
    });
    const offClear = bridge.on('feed-clear', () => setItems([]));
    return () => { offFeed(); offClear(); };
  }, []);
  const g = getG();
  const now = g ? g.t : 0;
  const visible = items.filter(i => i.hl && now >= i.at && now - i.at < 4).slice(0, 2);
  return (
    <div id="killfeed">
      {visible.map(i => <div key={i.id} className={i.hl ? 'me' : ''}>{i.text}</div>)}
    </div>
  );
}

/* 缩圈通告（游戏时间 5 秒） */
function ZoneWarn() {
  const g = getG(), item = g.notice;
  const show = item && g && g.t >= item.at && g.t - item.at < 3;
  return show ? <div id="zone-warn">{item.text}</div> : null;
}

/* 小地图 */
function Minimap() {
  const ref = useRef(null);
  useEffect(() => {
    const ctx = ref.current.getContext('2d');
    drawMinimap(ctx);
  });
  return <canvas id="minimap" ref={ref} width={54} height={54} />;
}

export default function Hud() {
  const G = getG();
  if (!G) return null;
  const pl = G.player;
  const mh = maxHp(pl);
  const w = pl.weapon;
  const def = wdef(pl);
  const z = G.zone;

  /* 武器提示 */
  let hint;
  const duel = G.duelAt != null;
  if (duel) hint = '躲大饼 · 变向避开红章';
  else if (w.leg) hint = def.pat;
  else {
    const target = chipTarget(G);
    const partners = recipePartners(w.id);
    const goal = target ? WEAPONS[target.id].name : partners.map(r => WEAPONS[r.partner].name).join(' / ');
    const distance = target ? Math.round(Math.hypot(target.x - pl.x, target.y - pl.y) / 10) : null;
    hint = <>{def.kind === 'charge' && (touch.using || getFireMode() ? '自动蓄力 · ' : '松开发射 · ')}
      {w.lvl < 5 ? <>同款升级 {w.lvl}/5</> : <>找 {goal} {touch.using ? '点融合' : '按 F 融合'}</>}
      {target ? <b>　◇ {distance} 米</b> : G.zone.phase < 3 ? ' · 等待补货' : ' · 圈内暂无'}</>;
  }

  /* 拾取提示 */
  const hc = G.hoverChip;
  const canFuse = hc && !w.leg && w.lvl >= 5 && findRecipe(w.id, hc.id);
  const groups = activeBuilds(pl);
  const curses = Object.entries(pl.curses).filter(([, v]) => v > 0);

  const phases = G.zonePhases || TUNE.zonePhases;
  const tr = G.trial;
  const left = Math.max(0, Math.ceil(tr.waveT));
  const boss = G.boss?.alive && G.boss.bossAI;
  const outside = !tr.active && G.mode !== 'endless' && Math.hypot(pl.x - z.cx, pl.y - z.cy) > z.r;
  const objective = G.mode === 'endless' ? '无尽加班 · 琐事 ' + G.endlessMobsAlive
    : G.mode === 'daily' ? '每日 · 存活 ' + aliveWorkers() + '/' + (TUNE.botCount + 1)
    : tr.active ? '1/3 试用期 · 活到月底 ' + left + 's'
    : duel ? '3/3 老板决战 · 击败老板'
    : '2/3 活到最后 · 员工 ' + aliveWorkers() + '/' + (TUNE.botCount + 1);
  const nextZone = G.mode === 'endless'
    ? <span style={{ color: '#ff9440' }}>{G.endlessWave ? '第 ' + G.endlessWave + ' 波 · 下一波' : '首波准备'} {Math.max(0, Math.ceil(G.endlessWaveT))}s</span>
    : tr.active
    ? <span style={{color: '#7ee08a'}}>{tr.bossThisWave && G.units.some(u => u.alive && u.trialDeadline) ? '月考可选 · 击败考官 +4 金币' : (tr.months > 1 ? '第 ' + tr.wave + '/' + tr.months + ' 月 · ' : '') + (tr.revivedThisWave ? '救济已用' : '救济 ×1')}</span>
    : duel ? (outside ? <b>红线外 · 快回场内</b> : null)
    : outside ? <b>红线外 · 跟红箭头入圈</b> : z.shrinking ? <b>红线收缩中！</b>
    : z.phase < phases.length
      ? <>缩圈倒计时 <b>{fmtTime(Math.max(0, phases[z.phase].at - (G.t - G.trialOffset)))}</b></>
      : '最终红线';

  return (
    <div id="hud">
      <div className="hud-tl">
        <div className="bar hp">
          <i style={{ width: clamp(pl.hp / mh * 100, 0, 100) + '%' }} />
          <b>{Math.max(0, Math.ceil(pl.hp))}/{mh}{pl.shield > 0 ? ` +盾${Math.ceil(pl.shield)}` : ''}</b>
        </div>
        <div className="bar xp">
          <i style={{ width: clamp(pl.xp / TUNE.levelNeed(pl.level) * 100, 0, 100) + '%' }} />
        </div>
        <div className="tag">LV.<b>{pl.level}</b></div>
        {groups.length > 0 && <div className="tag" id="tech-tag" title={groups.map(g => g.name).join(' · ')}>{groups[0].name}{groups.length > 1 && ' +' + (groups.length - 1)}</div>}
        <div id="curse-row">
          {pl.reportedT > 0 && (
            <span className="curse-tag" style={{ background: '#40101a', borderColor: '#ff4f4f', color: '#ffc9c9' }}>
              已被举报 {Math.ceil(pl.reportedT)}s · 全场正在赶来集火
            </span>
          )}
          {curses.map(([id, v]) => (
            <span className="curse-tag" key={id}>{CURSES[id].name} {Math.ceil(v)}s · {CURSES[id].desc}</span>
          ))}
        </div>
      </div>

      <div className="hud-tc">
        <div className="tag" id="objective">{objective}</div>
        {nextZone && <div className="tag" id="next-tag" style={{ marginTop: 4 }}>{nextZone}</div>}
        {G.activeEvent && <div className="tag" style={{ color: '#ff9440', marginTop: 4 }}>事件 · {G.activeEvent.name} {Math.ceil(G.activeEventT)}s</div>}
        {!duel && !tr.months && G.mode !== 'endless' && pl.level === 1 && !outside && !boss &&
          <div className="tag goal">首升 · 对同事造成伤害 {Math.floor(G.directDamage)}/{TUNE.firstDamageGoal}</div>}
        {G.mode === 'endless' && !G.endlessWave
          ? <button className="next-wave" onClick={beginEndlessWave}>立即开波{!touch.using && ' ↵'}</button>
          : !boss && <ZoneWarn />}

      {boss && (
        <div id="boss-bar-wrap">
          <span>{boss.enraged ? '狂暴老板' : '老板'} · {Math.ceil(G.boss.hp / maxHp(G.boss) * 100)}%　{boss.stamp ? '变向躲开裁员章！' : G.boss.stunT > 0 ? '眩晕中' : boss.pieT <= .75 * boss.buff.rate ? '大饼弹幕即将发射' : boss.distillCount < boss.distillCap && '下次蒸馏 ' + Math.ceil(boss.distillT) + 's'}</span>
          <div className="bar">
            <i style={{ width: clamp(G.boss.hp / maxHp(G.boss) * 100, 0, 100) + '%' }} />
          </div>
          {boss.lastCopy && <div className="boss-copy">{G.t - boss.lastCopy.at < 6 ? '偷学' + boss.lastCopy.label + ' · ' + boss.lastCopy.effect : '已蒸馏 ' + boss.distilled.length + ' 项'}</div>}
        </div>
      )}

      </div>
      {G.duelIntro > 0 && <div className="duel-intro"><section>
        <b>全公司只剩你了</b><p>「另外 19 个人的工作，就都交给你了。」</p>
        <strong>生命已补满 · 击败老板才能下班</strong>
      </section></div>}
      <div className="hud-tr">
        <Minimap />
        <div className="tag">{fmtTime(G.t)}</div>
        {!tr.active && !duel && <div className="tag">{G.mode === 'endless' ? '清怪' : '淘汰同事'} <b>{G.kills}</b></div>}
        {G.goldEarned > 0 && <div className="tag" style={{ color: '#ffcf33' }}>💰 {G.goldEarned}</div>}
        {!touch.using && (
          <div className="tag" style={{ opacity: .85 }}>开火 <b>{FIRE_MODES[getFireMode()]}</b> · T</div>
        )}
      </div>

      {!duel && !touch.using && <KillFeed />}

      {hc && pl.alive && !touch.using && (
        <div id="prompt-e" className={canFuse ? 'fuse' : w.leg ? 'warn' : ''}>
          {canFuse
            ? <><kbd>F</kbd> 融合 →「{LEGENDS[findRecipe(w.id, hc.id)].name}」 · <kbd>E</kbd> 换枪</>
            : w.leg
              ? <><kbd>E</kbd> 换成 {WEAPONS[hc.id].name} Lv.{hc.lvl}（将永久丢弃传说「{LEGENDS[w.leg].name}」！）</>
              : <><kbd>E</kbd> 换成 {WEAPONS[hc.id].name} Lv.{hc.lvl}</>}
        </div>
      )}

      {hc && touch.using && <div className="touch-loot">{canFuse ? LEGENDS[canFuse].name : WEAPONS[hc.id].name + ' Lv.' + hc.lvl}</div>}
      <div className="hud-bc">
        {pl.active && (
          <div id="active-chip" className={pl.activeCd > 0 ? 'cd' : ''}>
            <b>{touch.using ? '⚡' : 'Q'}</b>
            <span>{ACTIVES[pl.active.id].name} Lv{pl.active.lv}</span>
            <i>{pl.activeCd > 0 ? Math.ceil(pl.activeCd) + 's' : '就绪'}</i>
          </div>
        )}
        <div id="wpn-card">
          <WeaponIcon color={def.color} />
          <div>
            <div id="wpn-name">
              {w.leg
                ? <><span className="leg-name">「{def.name}」</span><small>传说</small></>
                : <>{def.name}<small>{def.country === 'CN' ? '国产' : def.country === 'US' ? '硅谷' : '国际'}</small></>}
            </div>
            <div id="wpn-pips">
              {[0, 1, 2, 3, 4].map(i => (
                <i key={i} className={w.leg ? 'leg' : i < w.lvl ? 'on' : ''} />
              ))}
            </div>
            <div id="wpn-hint">{hint}</div>
          </div>
        </div>
      </div>
    </div>
  );
}
