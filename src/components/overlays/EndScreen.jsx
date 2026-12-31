import React from 'react';
import { BUILDS } from '../../game/data/builds.js';
import { TUNE } from '../../game/constants.js';
import { fmtTime } from '../../game/utils.js';
import { getG, wpnName, restartGame, backToMenu } from '../../game/core.js';

export default function EndScreen() {
  const g = getG(), run = g.result, score = g.onlineScore;
  const endless = run.mode === 'endless', daily = run.mode === 'daily';
  const trial = g.trial.active, win = run.outcome === 'win';
  const duel = run.duelTime != null;
  const title = endless ? '加班记录' : trial ? '试用期未通过' : win ? '优秀员工证书' : duel ? '员工第一 · 决战失利' : '离职证明';
  const reason = g.deathInfo;
  const info = endless ? '无尽模式' : daily ? g.dailyChallenge.title + ' · ' + run.challengeDate : '经典大逃杀';
  const exam = Math.max(0, Math.ceil(g.trial.waveT - TUNE.trialExamT(g.trial.wave)));
  const tip = !Object.keys(g.player.subs).length ? '首升选一件自动副武器，留给贴身的琐事。'
    : g.player.weapon.lvl === 1 ? '跟着金色菱形捡同款，先把主武器升到二级。' : '拉开距离，活到月底就能过关。考官可以不打。';
  const money = run.goldEarned + run.achievementGold + run.dailyGold;
  return <div className="overlay"><div className="overlay-body"><div className="paper receipt">
    <div className="doc-no">{info}　 /　 人事部结算回执</div>
    <h2>{title}</h2>
    <div className="stamp">{win ? '已通关' : endless ? '已下班' : '未通关'}</div>
    <div className="sub">{endless ? '到达第 ' + run.endlessWave + ' 波' : trial ? '第 ' + g.trial.wave + ' 月 · ' + (g.trial.bossThisWave ? '已进入月考' : '距月考 ' + exam + ' 秒') + ' · 暂无排名' :
      <>同事排名 #{run.rank} / 20　·　{run.bossKilled ? '亲手击败老板' : g.bossDead ? '老板已被淘汰' : g.bossSpawned ? '老板尚未倒下' : '老板尚未入场'}</>}</div>
    {!endless && !daily && <div className="recap">
      <span>{!g.trial.months ? '免试' : trial ? '试用未过' : '已转正'}</span>
      <span>{trial ? '待内卷' : '内卷 ' + fmtTime(Math.max(0, run.combatTime - (run.duelTime || 0)))}</span>
      <span>{duel ? '决战 ' + fmtTime(run.duelTime) : '未进决战'}</span>
    </div>}
    <hr />
    <div className="result-grid">
      <section><small>存活时间</small><b>{fmtTime(run.surviveTime)}</b></section>
      <section><small>{endless ? '清怪总数' : trial ? '清理琐事' : '淘汰同事'}</small><b>{trial ? run.eliminated.mobs : run.kills}</b></section>
      <section><small>本局收入</small><b>+{money}</b></section>
    </div>
    <table className="stat-table"><tbody>
      <tr><td>最终装备 · LV.{run.level}</td><td>{wpnName(g.player)}</td></tr>
      {!!run.builds.length && <tr><td>激活流派</td><td>{run.builds.map(id => BUILDS[id].name).join(' · ')}</td></tr>}
      <tr><td>琐事 / 精英 / HR</td><td>{run.eliminated.mobs} / {run.eliminated.elites} / {run.eliminated.hr}</td></tr>
      <tr><td>战斗与晋升 / 成就{daily && ' / 每日首胜'}</td><td>+{run.goldEarned} / +{run.achievementGold}{daily && ' / +' + run.dailyGold}</td></tr>
      <tr><td>金币余额</td><td>{run.totalGold}</td></tr>
    </tbody></table>
    <div className="quote">{win ? g.winLine : <>倒在了「{reason?.killer || '未知'}」手里。{reason?.bossPct != null && <>老板剩余 {reason.bossPct}% 生命。</>}
      {trial ? tip : duel ? '下一局，看到裁员章就变向。' : g.deathLine}</>}</div>
    <div className="tip-line">{(g.newBest || g.newEndlessBest) && '打破个人纪录 · '}
      {trial ? '试用期未计入榜单' : score ? <>{score.score} 分 · {score.ok ? score.suspicious ? '成绩待复核' : '已上传' : score.queued ? '联网后重试' : '本地成绩'}</> : '成绩结算中'}</div>
    <div className="btn-row">
      <button className="btn" onClick={restartGame}>{daily ? '再次挑战' : endless ? '继续加班' : win ? '再上一天班' : '重新入职'}</button>
      <button className="btn ghost" onClick={backToMenu}>回到大厅</button>
    </div>
  </div></div></div>;
}
