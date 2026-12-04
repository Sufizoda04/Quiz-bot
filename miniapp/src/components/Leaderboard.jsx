import Icon from './Icon.jsx';
import { initials } from '../api.js';

export default function Leaderboard({ board }) {
  const rows = (board && board.leaderboard) || [];
  const me = board && board.me;
  const podium = rows.slice(0, 3);
  const rest = rows.slice(3);

  return (
    <>
      <div className="page-title">
        <h2>Reyting</h2>
        <p className="muted small">Jami {(board && board.total) || 0} ta o'quvchi · tokenlar bo'yicha</p>
      </div>

      {podium.length > 0 ? (
        <div className="podium">
          {[1, 0, 2].map((i) =>
            podium[i] ? (
              <div key={podium[i].id} className={`pod p${i + 1} ${podium[i].isMe ? 'me' : ''}`}>
                <div className="pod-avatar">
                  {initials(podium[i].name)}
                  {i === 0 && <span className="crown">👑</span>}
                </div>
                <p className="pod-name ellipsis">{podium[i].name}</p>
                <p className="pod-score">
                  <b className="num">{podium[i].totalTokens}</b> <span className="coin sm">★</span>
                </p>
                <div className="pod-base">{i + 1}</div>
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
              <span className="lb-rank num">{r.rank}</span>
              <span className="mb-avatar">{initials(r.name)}</span>
              <span className="grow">
                <span className="lb-name ellipsis">
                  {r.name}
                  {r.isMe && <em> (siz)</em>}
                </span>
                <span className="xs muted">
                  ✅ {r.totalCorrect} · ⏭ {r.totalPass}
                </span>
              </span>
              <b className="num">{r.totalTokens}</b>
              <span className="coin sm">★</span>
            </div>
          ))}
        </div>
      )}

      {me ? (
        <div className="me-bar">
          <span>Sizning o'rningiz</span>
          <b className="num">
            #{me.rank} · {me.totalTokens} token
          </b>
        </div>
      ) : (
        rows.length > 0 && <p className="muted small center">Reytingga kirish uchun birorta test ishlang.</p>
      )}
    </>
  );
}
