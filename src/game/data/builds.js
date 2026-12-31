// 两张不同的同流派卡激活一次组合。重复升级只提升卡本身。
export const BUILDS = {
  rush: { name: '疯狂加班', effect: '主武器射速 +25%',
    ids: ['juanwang', 'instant_reply', 'skip_report', 'laserpen', 'projector', 'phone', 'layoff', 'quant', 'cot'] },
  guard: { name: '拒绝背锅', effect: '每 4 秒可反击一次，基础伤害为来袭伤害的 80%，补 8 盾',
    ids: ['pua_immunity', 'desk_fengshui', 'paid_toilet', 'monitor', 'whiteboard', 'bing_shield', 'sysprompt'] },
  sprint: { name: '带薪摸鱼', effect: '连续移动 2 秒后提速 15%，额外闪避 15%',
    ids: ['moyu_master', 'invisible_worker', 'blame_master', 'early_leave', 'chair', 'blink', 'attention'] },
  auto: { name: '自动办公', effect: '自动副武器运转速度 +35%',
    ids: ['stapler', 'printer', 'shredder', 'water_cooler', 'ai_replace', 'teambuild', 'rag', 'fewshot'] },
  wealth: { name: '带薪进修', effect: '额外获得 25% 经验，经验和回血拾取半径翻倍',
    ids: ['manage_up', 'weekly_report', 'side_hustle', 'company_wool', 'resume_gilding', 'dept_merge', 'ctxwin', 'finetune'] },
  risk: { name: '离职倒计时', effect: '生命低于一半时，造成的伤害 +50%',
    ids: ['fubao_996', 'quit_threat', 'n_plus_one', 'huabing', 'toxic_aura', 'keyboard', 'mug', 'overtime_burst', 'whisteblow', 'temp', 'kvcache'] },
};
const byId = new Map(Object.entries(BUILDS).flatMap(([key, b]) => b.ids.map(id => [id, key])));
export const buildKey = id => byId.get(id);
export const hasAbility = (pl, id) => !!(pl.skills[id] || pl.subs[id] || pl.active?.id === id || pl.tech[id]);
export const buildProgress = (pl, key) => BUILDS[key].ids.filter(id => hasAbility(pl, id)).length;
export function cardCategory(c) {
  if (c.kind === 'active' || c.kind === 'distill') return '特殊';
  if (['whiteboard', 'monitor', 'huabing', 'quit_threat', 'n_plus_one', 'resume_gilding', 'sysprompt'].includes(c.id)) return '生存';
  if (c.kind === 'sub') return '攻击';
  const key = buildKey(c.id);
  if (key === 'sprint' || key === 'guard') return '生存';
  if (key === 'wealth' || !key) return '特殊';
  return '攻击';
}
export const activeBuilds = pl => Object.keys(pl.builds || {}).map(k => BUILDS[k]);
