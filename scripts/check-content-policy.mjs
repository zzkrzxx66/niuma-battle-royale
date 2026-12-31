import assert from 'node:assert/strict';
import { TECH } from '../src/game/data/tech.js';
import { BUILDS } from '../src/game/data/builds.js';
import { SKILLS } from '../src/game/data/skills.js';
import { SUBS } from '../src/game/data/subweapons.js';
import { ACTIVES } from '../src/game/data/actives.js';
import { EVOLUTIONS } from '../src/game/data/evolutions.js';
import { isLiveDraftable, PERSONA_IN_DRAFT } from '../src/game/data/contentPolicy.js';

console.log('PERSONA_IN_DRAFT', PERSONA_IN_DRAFT);
console.log('skills total/live/persona', SKILLS.length, SKILLS.filter(s => isLiveDraftable(s)).length, SKILLS.filter(s => s.persona).length);
console.log('subs total/live/persona', Object.keys(SUBS).length, Object.values(SUBS).filter(isLiveDraftable).length, Object.values(SUBS).filter(d => d.persona).length);
console.log('actives total/live/persona', Object.keys(ACTIVES).length, Object.values(ACTIVES).filter(isLiveDraftable).length, Object.values(ACTIVES).filter(d => d.persona).length);
console.log('evo total/live', EVOLUTIONS.length, EVOLUTIONS.filter(isLiveDraftable).length);

const fail =
  PERSONA_IN_DRAFT !== false ||
  SKILLS.some(s => s.persona && isLiveDraftable(s)) ||
  Object.values(SUBS).some(d => d.persona && isLiveDraftable(d)) ||
  Object.values(ACTIVES).some(d => d.persona && isLiveDraftable(d)) ||
  EVOLUTIONS.some(e => isLiveDraftable(e));

if (fail) {
  console.error('content policy check FAILED');
  process.exit(1);
}
console.log('content policy check OK');

const liveCards = [
  ...SKILLS.filter(s => isLiveDraftable(s)).map(s => s.id),
  ...[SUBS, ACTIVES, TECH].flatMap(list => Object.keys(list).filter(id => !list[id].instant && isLiveDraftable(list[id]))),
];
for (const sub of Object.values(SUBS)) if (isLiveDraftable(sub)) assert(sub.gift, sub.name + '缺少二级奖励描述');
const grouped = Object.values(BUILDS).flatMap(b => b.ids);
assert.equal(Object.keys(BUILDS).length, 6);
assert.equal(new Set(grouped).size, grouped.length);
assert.deepEqual(grouped.sort(), liveCards.sort(), '每张常规能力卡应只出现在一个流派中');
console.log('流派映射检查通过', grouped.length);
