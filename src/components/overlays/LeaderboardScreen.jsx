import React, { useEffect, useState } from 'react';
import { getLeaderboard } from '../../online/service.js';
import { todayKey } from '../../online/client.js';
import { fmtTime } from '../../game/utils.js';

export default function LeaderboardScreen({ onClose, initialMode = 'classic' }) {
  const [mode, setMode] = useState(initialMode);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState('');
  useEffect(() => {
    let alive = true;
    setLoading(true); setMsg('');
    const date = mode === 'daily' ? todayKey() : null;
    getLeaderboard(mode === 'daily' ? 'daily' : mode, date).then(r => {
      if (!alive) return;
      setItems(r.items || []);
      if (r.offline) setMsg('本地模式 · 暂无在线榜单，离线对局不上传。');
      if (r.error) setMsg('暂时无法读取榜单，请稍后再试。');
    }).finally(() => alive && setLoading(false));
    return () => { alive = false; };
  }, [mode]);
  return <div className="modal-back"><div className="modal paper small-modal">
    <button className="close" onClick={onClose}>×</button>
    <h2>全服排行榜</h2>
    <p>0.6.0 赛季 · {mode === 'endless' ? '先看波数，再看清怪数' : '通关优先，再看同事排名、淘汰和老板归属'}</p>
    <div className="btn-row board-tabs" style={{ marginBottom: 8 }}>
      <button className={'trial-btn' + (mode === 'classic' ? ' on' : '')} onClick={() => setMode('classic')}>经典总榜</button>
      <button className={'trial-btn' + (mode === 'daily' ? ' on' : '')} onClick={() => setMode('daily')}>今日挑战</button>
      <button className={'trial-btn' + (mode === 'endless' ? ' on' : '')} onClick={() => setMode('endless')}>无尽总榜</button>
    </div>
    {loading && <div className="tip-line">正在拉取榜单……</div>}
    {msg && <div className="tip-line" style={{ color: '#c45' }}>{msg}</div>}
    <table className="stat-table"><tbody>
      <tr><td>#</td><td>昵称</td><td>分数</td><td>成绩</td><td>{mode === 'endless' ? '时间 / 清怪' : '时间 / 淘汰'}</td></tr>
      {items.map(x => <tr key={x.id}>
        <td>{x.rank}</td>
        <td>{x.profiles?.nickname || '匿名牛马'}</td>
        <td>{x.score}</td>
        <td>{!x.run_result ? '—' : mode === 'endless' ? '第 ' + x.run_result.wave + ' 波'
          : x.run_result.outcome === 'win' ? '通关' : '同事 #' + x.run_result.rank}</td>
        <td>{fmtTime(x.survive_time || 0)} / {x.kills}</td>
      </tr>)}
    </tbody></table>
    {!loading && !msg && items.length === 0 && <div className="quote">本榜还没有成绩。</div>}
  </div></div>;
}
