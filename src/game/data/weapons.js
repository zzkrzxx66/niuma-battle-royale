/* =====================================================================
 * 12 把 AI 武器 + 8 条已开放融合配方
 * 加新武器：在 WEAPONS 里加一条，kind 决定弹道逻辑（见 core.js updateWeapon）
 * ===================================================================== */
export const WEAPONS = {
  deepseek: { name: 'DeepSeek', country: 'CN', color: '#3d6bff',
    tagline: '性价比之王，量大管饱，偶尔"服务器繁忙"',
    pat: '高射速机枪：子弹跟 token 一样不要钱',
    kind: 'mg', cd: .12, dmg: 2.2, spd: 300, range: 210, spread: .045 },
  kimi: { name: 'Kimi', country: 'CN', color: '#38d3e8',
    tagline: '两百万字长文档一口吞',
    pat: '超长射程穿透狙击：射程跟上下文窗口一样长',
    kind: 'sniper', cd: .92, dmg: 22, spd: 620, range: 560, pierce: 80 },
  qwen: { name: '通义千问', country: 'CN', color: '#ff9440',
    tagline: '开源全家桶，型号多到你选择困难',
    pat: '5 发扇形霰弹：贴脸即蒸发',
    kind: 'shotgun', cd: .74, dmg: 5.2, spd: 300, range: 155, count: 5, spread: 1.0, coderEvery: 4 },
  wenxin: { name: '文心一言', country: 'CN', color: '#ffcf33',
    tagline: '饼画得又大又圆，落地才知道有多响',
    pat: '抛物线大饼：落点爆炸，可越过办公桌',
    kind: 'lob', cd: 1.45, dmg: 24, spd: 190, range: 190, boomR: 40, bossMul: .75 },
  doubao: { name: '豆包', country: 'CN', color: '#ff9edb',
    tagline: '萌萌的豆子锁定你，甩都甩不掉',
    pat: '追踪豆：自动索敌，走位苦手救星',
    kind: 'homing', cd: .65, dmg: 11, spd: 185, range: 540, homing: 4.2 },
  glm: { name: '智谱GLM', country: 'CN', color: '#7ac8ff',
    tagline: '清华学霸出品，一道闪电电得全部门规规矩矩',
    pat: '链式闪电：弹跳 3 个敌人，打人堆收益爆炸',
    kind: 'chain', cd: 1.05, dmg: 16, range: 190, chains: 3, decay: .8, qingyanLv5: true },
  chatgpt: { name: 'ChatGPT', country: 'US', color: '#4ec9a0',
    tagline: '地表最火，啥都会亿点，偶尔一本正经地胡编',
    pat: '标准单发步枪：六边形战士，闭眼能用',
    kind: 'single', cd: .5, dmg: 10, spd: 320, range: 260 },
  claude: { name: 'Claude', country: 'US', color: '#e8825a',
    tagline: '写代码一绝，就是动不动"用量上限"',
    pat: '蓄力激光：按住蓄力，松开一枪巨额伤害',
    kind: 'charge', cd: .45, dmg: 7, dmgMax: 38, chargeT: 1.25, range: 270, beamW: 8 },
  gemini: { name: 'Gemini', country: 'US', color: '#8f7bff',
    tagline: '双子座人格，上一枪天才下一枪天塌',
    pat: '双联平行弹道：弹幕量双倍，中间留缝',
    kind: 'twin', cd: .52, dmg: 6.5, spd: 320, range: 240, gap: 8 },
  copilot: { name: 'Copilot', country: 'US', color: '#6aa3ff',
    tagline: '回形针成精，专替你打工顺便抢功',
    pat: '环绕僚机：全自动索敌，解放双手专心跑毒',
    kind: 'drone', cd: .68, dmg: 9, spd: 330, range: 175, drones: 2 },
  midjourney: { name: 'Midjourney', country: 'US', color: '#e86ad0',
    tagline: '开火全靠抽卡，美是真美，手是真崩',
    pat: '抽卡弹道：四种弹型随机，伤害 0.5~3 倍浮动',
    kind: 'gacha', cd: .9, dmg: 10, spd: 300, range: 230, minMul: .6 },
  grok: { name: 'Grok', country: 'US', color: '#e8e4d8',
    tagline: '阴阳怪气拉满，说出去的话迟早拐回来',
    pat: '回旋镖：去程回程各判一次，能打身后',
    kind: 'boomerang', cd: 1.0, dmg: 10.5, spd: 300, range: 155 },
  /* ===== v2.0 新增武器 ===== */
  llama: { name: 'Llama', country: 'US', color: '#0866ff',
    tagline: '开源巨兽，人人都能拿走改两行',
    pat: '三连发点射：每轮 3 发短间隔弹，适合中距离稳定输出',
    kind: 'single', cd: .8, dmg: 8, spd: 340, range: 250, burst: 3, burstGap: .08 },
  mistral: { name: 'Mistral', country: 'EU', color: '#ff5200',
    tagline: '欧洲之光，精悍到只给你最关键的那一枪',
    pat: '精准单发：高伤害低射速，每发都是要害打击',
    kind: 'single', cd: .9, dmg: 22, spd: 380, range: 280, crit: .3 },
  perplexity: { name: 'Perplexity', country: 'US', color: '#20b2aa',
    tagline: '搜遍全网给你一个答案——顺便锁定你',
    pat: '追踪弹+命中标记：射出追踪弹，命中后标记目标 3 秒易伤',
    kind: 'homing', cd: .65, dmg: 9, spd: 220, range: 480, homing: 5, markT: 3 },
  qwen_coder: { name: 'Qwen2.5-Coder', country: 'CN', color: '#ff9440',
    tagline: '代码补全快到飞起，弹幕也是一帧不停',
    pat: '高射速微型机枪：比 DeepSeek 更快但更轻',
    kind: 'mg', cd: .08, dmg: 1.8, spd: 340, range: 180, spread: .09 },
  sora: { name: 'Sora', country: 'US', color: '#4ec9a0',
    tagline: '一秒生成一整段画面——你看，导弹飞过来了',
    pat: '抛物线大弹：落点产生持续爆炸区域',
    kind: 'lob', cd: 1.8, dmg: 20, spd: 200, range: 220, boomR: 52, burnR: 35, burnDps: 6, burnT: 3 },
  sd: { name: 'Stable Diffusion', country: 'US', color: '#9b59b6',
    tagline: '开源画图，效果全靠抽种子——种子好就是神作',
    pat: '抽卡弹道：六种弹型随机，伤害 0.2~4 倍极端浮动',
    kind: 'gacha', cd: 1.0, dmg: 12, spd: 300, range: 240 },
  yandex: { name: 'YandexGPT', country: 'RU', color: '#ff3333',
    tagline: '西伯利亚寒风中的闪电，电到你浑身发抖',
    pat: '链式闪电：弹跳 5 个敌人，衰减更慢',
    kind: 'chain', cd: 1.2, dmg: 14, range: 200, chains: 5, decay: .88 },
  runway: { name: 'Runway', country: 'US', color: '#16dbcc',
    tagline: '视频生成第一帧到最后一帧，帧帧追着你打',
    pat: '双联平行弹道：比 Gemini 更密，中间几乎无缝',
    kind: 'twin', cd: .42, dmg: 5, spd: 340, range: 230, gap: 6 },
  qingyan: { name: '智谱清言', country: 'CN', color: '#7ac8ff',
    tagline: '清华附小出品，一道闪电打完全部门就走',
    pat: '蓄力激光：蓄力更快，但单发伤害略低',
    kind: 'charge', cd: .35, dmg: 6, dmgMax: 36, chargeT: .8, range: 280, beamW: 7 },
};

/* v4.1 主武器池：旧武器保留为兼容/素材，但开局、芯片、升级抽卡只使用这 12 把 */
export const MAIN_WEAPON_IDS = ['deepseek','kimi','qwen','wenxin','doubao','glm','chatgpt','claude','gemini','copilot','midjourney','grok'];
export const MAIN_WEAPONS = Object.fromEntries(MAIN_WEAPON_IDS.map(id => [id, WEAPONS[id]]));

export const LEGENDS = {
  agi: { name: 'AGI降临', color: '#ffffff',
    tagline: '中美顶级模型合体——第一个被优化的是在场全体牛马',
    pat: '全自动追踪弹幕 + 每 3 秒一道天罚激光柱',
    kind: 'leg_agi', cd: .13, dmg: 4.8, spd: 330, range: 310, homing: 3,
    pillarCd: 3.5, pillarDmg: 48, pillarR: 44 },
  price_war: { name: '百模大战·价格屠夫', color: '#ff9edb',
    tagline: '子弹跟 token 一样卷到零元购，用量淹死对手',
    pat: '每次开火 15 发扇形追踪豆弹幕',
    kind: 'leg_pea', cd: .55, dmg: 2.8, spd: 250, range: 275, count: 14, spread: 1.4, homing: 2.2 },
  tenx: { name: '十倍程序员', color: '#e8825a',
    tagline: '一个人干十个人的活，背十个人的锅',
    pat: '4 台回形针实习生炮台，开火时全体齐射',
    kind: 'leg_drone', cd: 1.3, dmg: 8, spd: 340, range: 165, drones: 4, volleyDmg: 22 },
  pie_feast: { name: '画饼充饥', color: '#ffcf33',
    tagline: '画了三年的饼，今天又大又圆又烫',
    pat: '连抛 3 张巨型大饼，留下燃烧颜料地带',
    kind: 'leg_pie', cd: 1.6, dmg: 31, spd: 210, range: 205, boomR: 52, burnR: 42, burnDps: 8, burnT: 5 },
  infinite_ctx: { name: '无限上下文', color: '#38d3e8',
    tagline: '你的绩效它一秒读完，然后一束光全部带走',
    pat: '按住开火：双联激光横扫（移速减半）',
    kind: 'leg_beam', cd: .14, dmg: 5.2, range: 9999 },
  mouthpiece: { name: '职场嘴替', color: '#7ac8ff',
    tagline: '工位上不敢说的话，它带一万伏替你说，拐弯再补一刀',
    pat: '巨型带电 X 回旋镖，沿途链式放电，回程伤害翻倍',
    kind: 'leg_boom', cd: 1.4, dmg: 26, spd: 280, range: 195, zapCd: .28, zapDmg: 7, chains: 4 },
  /* ===== v2.0 新增传说 ===== */
  open_source: { name: '开源共治', color: '#0866ff',
    tagline: '全球开发者联合起来——代码是公有的，子弹也是',
    pat: '高射速追踪弹幕，每 5 秒对附近目标释放范围光柱',
    kind: 'leg_agi', cd: .08, dmg: 2.8, spd: 350, range: 300, homing: 2,
    pillarCd: 5, pillarDmg: 40, pillarR: 80 },
  multi_modal: { name: '多模态融合', color: '#9b59b6',
    tagline: '文字图片视频音频一起来，你看我还有什么是不会的',
    pat: '每轮 20 发扇形追踪弹，覆盖前方约 92°',
    kind: 'leg_pea', cd: .6, dmg: 2.5, spd: 280, range: 300, count: 20, spread: 1.6, homing: 1.5 },
  video_gen: { name: '视频生成矩阵', color: '#16dbcc',
    tagline: '一帧一帧把你拍成离职vlog',
    pat: '6 台迷你炮台全方向齐射，附带燃烧区域',
    kind: 'leg_drone', cd: 1.0, dmg: 7, spd: 360, range: 180, drones: 6, volleyDmg: 20 },
  deep_fake: { name: '深度伪造', color: '#ff5200',
    tagline: '你以为打的是我？其实打的是你自己',
    pat: '连抛 5 张幻象大饼，落点产生假身吸引敌人',
    kind: 'leg_pie', cd: 1.2, dmg: 30, spd: 220, range: 240, boomR: 50, burnR: 55, burnDps: 12, burnT: 6 },
  turbo_ctx: { name: '涡轮上下文', color: '#20b2aa',
    tagline: '一毫秒读完你全部加班记录，然后一束光清空',
    pat: '按住开火：贯穿全图三联激光横扫（移速减 40%）',
    kind: 'leg_beam', cd: .08, dmg: 8, range: 9999 },
  cold_war: { name: '冷战回旋', color: '#ff3333',
    tagline: '东西方对决——一句话拐三个弯再回来电你',
    pat: '巨型带电 X 回旋镖，弹跳 6 个敌人，回程带冰冻',
    kind: 'leg_boom', cd: 1.5, dmg: 35, spd: 260, range: 220, zapCd: .2, zapDmg: 12, chains: 6 },
};

/* 融合配方：满级武器 + 另一品牌芯片 -> 传说 */
export const RECIPES = [
  ['deepseek', 'chatgpt', 'agi'],
  ['qwen', 'doubao', 'price_war'],
  ['claude', 'copilot', 'tenx'],
  ['wenxin', 'midjourney', 'pie_feast'],
  ['kimi', 'gemini', 'infinite_ctx'],
  ['glm', 'grok', 'mouthpiece'],
  ['deepseek', 'qwen', 'open_source'],
  ['chatgpt', 'midjourney', 'multi_modal'],
];

export function findRecipe(a, b) {
  for (const [x, y, leg] of RECIPES) if ((a === x && b === y) || (a === y && b === x)) return leg;
  return null;
}
export function recipePartners(id) {
  return RECIPES.flatMap(([x, y, leg]) => id === x || id === y ? [{ partner: id === x ? y : x, leg }] : []);
}
export function recipePartner(id) {
  for (const [x, y, leg] of RECIPES) {
    if (id === x) return { partner: y, leg };
    if (id === y) return { partner: x, leg };
  }
  return null;
}
/* 当前武器定义（普通或传说） */
export const wdef = u => (u.weapon.leg ? LEGENDS[u.weapon.leg] : WEAPONS[u.weapon.id]);
