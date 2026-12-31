import React, { useMemo, useState } from 'react';
import { DEX_SECTIONS, loadDex } from '../../game/data/dex.js';
import { WEAPONS, LEGENDS, RECIPES, recipePartners } from '../../game/data/weapons.js';
import { BUILDS } from '../../game/data/builds.js';
import { SKILLS } from '../../game/data/skills.js';
import { SUBS } from '../../game/data/subweapons.js';
import { ACTIVES } from '../../game/data/actives.js';
import { TECH } from '../../game/data/tech.js';

const abilities = { ...Object.fromEntries(SKILLS.map(s => [s.id, s])), ...SUBS, ...ACTIVES, ...TECH };
const sections = [...DEX_SECTIONS, { id: 'builds', name: '流派', source: BUILDS }];
function Entry({ type, id, data, found }) {
  if (type === 'builds') return <article><b>{data.name}</b><p>{data.effect}</p>
    <small>{data.ids.map(k => abilities[k].name).join(' · ')}</small></article>;
  const show = found || type === 'weapons' || type === 'legends';
  return <article className={found ? '' : 'unknown'}>
    <b>{show ? data.name : '???'}</b><small>{found ? '　已点亮' : '　未发现'}</small>
    {show && <p>{data.pat || data.desc || data.tagline || 'HP ' + data.hp + ' / XP ' + data.xp}</p>}
    {type === 'weapons' && recipePartners(id).map(({ partner, leg }) => <p key={leg}>+ {WEAPONS[partner].name} → {LEGENDS[leg].name}</p>)}
    {type === 'legends' && RECIPES.filter(([, , leg]) => leg === id).map(([a, b]) => <p key={a+b}>{WEAPONS[a].name} + {WEAPONS[b].name}</p>)}
  </article>;
}
export default function DexScreen({ onClose }) {
  const [sec, setSec] = useState(sections[0]);
  const dex = useMemo(() => loadDex(), []);
  return <div className="overlay"><div className="overlay-body"><div className="paper archive">
    <div className="doc-no">公司资产盘点　 /　 使用、遇见或融合后点亮</div><h2>图鉴</h2>
    <nav>{sections.map(s => {
      const ids = Object.keys(s.source), count = ids.filter(id => dex[s.id]?.[id]).length;
      return <button key={s.id} className={s === sec ? 'btn' : 'btn ghost'} aria-pressed={s === sec} onClick={() => setSec(s)}>
        {s.name}{s.id === 'builds' ? '' : ' ' + count + '/' + ids.length}</button>;
    })}</nav>
    <p>{sec.id === 'builds' ? '同流派任选两种能力激活效果，可混搭多个流派。' : ['weapons', 'legends'].includes(sec.id) ? '捡同款芯片升到 5 级，再靠近配方中的另一枚芯片融合。两种顺序都可以。' : sec.name + '记录'}</p>
    <div key={sec.id} className="entries">{Object.entries(sec.source).map(([id, data]) =>
      <Entry key={id} type={sec.id} id={id} data={data} found={dex[sec.id]?.[id]} />)}</div>
    <div className="btn-row"><button className="btn ghost" onClick={onClose}>返回大厅</button></div>
  </div></div></div>;
}
