/* =====================================================================
 * 内容上架策略（v0.4）
 * - 数据表可继续保留实验/人设条目，但局内获取路径必须经本策略过滤。
 * - PERSONA_IN_DRAFT=false：隐藏全部 persona 专属技能/副武器/主动/觉醒获取。
 * - 未来正式人设选择时改为 true，并在 buildDraftPool 按玩家 persona 过滤。
 * ===================================================================== */

/** 人设专属内容是否进入升级卡池 / 入职大礼包 / 觉醒判定 */
export const PERSONA_IN_DRAFT = false;

/**
 * 是否允许作为局内可获取内容。
 * @param {{ persona?: string } | null | undefined} entry
 * @param {{ persona?: string } | null} [player] 预留：正式人设选择后传入
 */
export function isLiveDraftable(entry, player = null) {
  if (!entry) return false;
  if (!entry.persona) return true;
  if (!PERSONA_IN_DRAFT) return false;
  if (player?.persona) return entry.persona === player.persona;
  return true;
}
