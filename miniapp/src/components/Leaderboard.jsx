import { useId } from 'react';
import Icon, { PATHS } from './Icon.jsx';
import Avatar from './Avatar.jsx';
import Coin from './Coin.jsx';
import RankMark from './RankMark.jsx';
import { tgPhoto } from '../api.js';

function Crown() {
  const id = `cr${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  return (
    <svg className="crown" width="30" height="30" viewBox="0 0 24 24" aria-hidden="true">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffe9a8" />
          <stop offset="1" stopColor="#c58e14" />
        </linearGradient>
      </defs>
      <g fill={`url(#${id})`} stroke="#9a6a08" strokeWidth="1" strokeLinejoin="round">
        {PATHS.crown}
      </g>
    </svg>
  );
}

const RING = ['ring-gold', 'ring-silver', 'ring-bronze'];

export default function Leaderboard({ board }) {
  const rows = (board && board.leaderboard) || [];
  const me = board && board.me;
  const podium = rows.slice(0, 3);
  const rest = rows.slice(3);
  const srcsOf = (r) => (r.isMe ? [tgPhoto(), r.avatar] : [r.avatar]);

  return (
    <>
      <div className="page-title">
        <h2>Reyting</h2>
        <p className="muted small">
          Jami {(board && board.total) || 0} ta o'quvchi · umumiy tokenlar bo'yicha
        </p>
      </div>

      {podium.length > 0 ? (
        <div className="podium">
          {[1, 0, 2].map((i) =>
            podium[i] ? (
              <div key={podium[i].id} className={`pod p${i + 1} ${podium[i].isMe ? 'me' : ''}`}>
                <div className="pod-avatar">
                  {i === 0 && <Crown />}
                  <Avatar srcs={srcsOf(podium[i])} name={podium[i].name} size={i === 0 ? 78 : 62} className={RING[i]} />
                  <RankMark rank={i + 1} className="pod-rank" />
                </div>
                <p className="pod-name ellipsis">
                  {podium[i].name}
                  {podium[i].isMe && <em> · siz</em>}
                </p>
                <p className="pod-score">
                  <b className="num">{podium[i].totalTokens}</b> <Coin size={16} />
                </p>
                <div className="pod-base">
                  <div className="pattern pattern-brand" />
                </div>
              </div>
            ) : (
              <div key={`empty${i}`} className="pod empty" />
            ),
          )}
        </div>
      ) : (
        <div className="empty-state">
          <Icon name="trophy" size={36} />
          <p>Hali hech kim test ishlamagan. Birinchi bo'ling!</p>
        </div>
      )}

      {rest.length > 0 && (
        <div className="card lb-list">
          {rest.map((r) => (
            <div key={r.id} className={r.isMe ? 'lb-row me' : 'lb-row'}>
              <RankMark rank={r.rank} />
              <Avatar srcs={srcsOf(r)} name={r.name} size={40} />
              <span className="grow">
                <span className="lb-name ellipsis">
                  {r.name}
                  {r.isMe && <em> · siz</em>}
                </span>
                <span className="lb-meta">
                  <span className="ok-text">
                    <Icon name="check" size={12} strokeWidth={2.8} /> {r.totalCorrect}
                  </span>
                  <span className="warn-text">
                    <Icon name="clock" size={12} strokeWidth={2.4} /> {r.totalPass}
                  </span>
                  <span>{r.attempts} ta test</span>
                </span>
              </span>
              <span className="score-pill">
                <b className="num">{r.totalTokens}</b>
                <Coin size={16} />
              </span>
            </div>
          ))}
        </div>
      )}

      {me ? (
        <div className="me-bar">
          <Avatar srcs={[tgPhoto(), me.avatar]} name={me.name} size={36} />
          <span className="grow">Sizning o'rningiz</span>
          <b className="num">#{me.rank}</b>
          <span className="me-tokens">
            <b className="num">{me.totalTokens}</b> <Coin size={16} />
          </span>
        </div>
      ) : (
        rows.length > 0 && <p className="muted small center">Reytingga kirish uchun birorta test ishlang.</p>
      )}
    </>
  );
}
