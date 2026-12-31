import React from 'react';
import { getG, getLevelChoices, pickLevelChoice, rerollLevelup } from '../../game/core.js';
import { BUILDS, buildKey, buildProgress, cardCategory, hasAbility } from '../../game/data/builds.js';
import { touch } from '../../game/input.js';

function Card({ card, pl, index }) {
  const c = card, key = buildKey(c.id), group = BUILDS[key];
  const current = (c.kind === 'tech' ? pl.tech : pl.skills)[c.id] || 0;
  const progress = key ? buildProgress(pl, key) : 0;
  const ready = key && !pl.builds[key] && progress === 1 && !hasAbility(pl, c.id);
  const type = { sub: '自动副武', active: touch.using ? '主动技能' : '主动 · Q', distill: '蒸馏 · 自动', skill: '被动', tech: '被动' }[c.kind];
  return <button type="button" className={'skill-card' + (ready ? ' ready' : c.rare ? ' rare' : '')} onClick={() => pickLevelChoice(index)}>
    <div className="k-no"><b>{cardCategory(c)}</b> · {type}{c.max && <span>　{current} → {current + (c.rare ? 2 : 1)}/{c.max}</span>}</div>
    <div className="k-name">{c.name.replace(/^(新装备|主动技能)：/, '')}</div>
    <div className="k-eff">{c.rare && '精修 ×2 · '}{touch.using ? c.eff.replace('Shift 冲刺', '冲刺按钮') : c.eff}</div>
    <div className="k-tag">{c.tag}</div>
    {group && <div className="combo"><b>{group.name} · {pl.builds[key] ? '已激活' : ready ? '选后激活' : hasAbility(pl, c.id) ? '已有 1/2' : '选后 1/2'}</b><br/>{group.effect}</div>}
    {!touch.using && <div className="k-key">{index + 1}</div>}
  </button>;
}

export default function LevelUpScreen() {
  const game = getG(), pl = game.player;
  const choices = getLevelChoices(), gift = choices[0]?.gift;
  return <div className="overlay"><div className="overlay-body"><div className="paper draft">
    <div className="doc-no">第 {pl.level} 级　 /　自动副武 {Object.keys(pl.subs).length}/{pl.subSlotCount}　 /　主动 {pl.active ? 1 : 0}/1</div>
    <div className="draft-head">
      <h2>{gift ? (game.trial.months ? '转正奖励' : '正赛奖励') : '晋升审批单'} · {choices.length} 选 1</h2>
      {game.rerollCredits > 0 && <button className="btn ghost" onClick={rerollLevelup}>免费重抽 ×{game.rerollCredits}</button>}
    </div>
    <div className="sub">{gift ? '直接装备二级副武器，或蒸馏一项自动能力，不占槽位。' : '同一流派选两张不同的卡即可激活。重复选卡只提升等级。'}</div>
    <div id="levelup-cards">{choices.map((c,i) => <Card key={c.kind + c.id} card={c} index={i} pl={pl}/>)}</div>
  </div></div></div>;
}
