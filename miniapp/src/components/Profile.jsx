import { useEffect, useState } from 'react';
import Sheet from './Sheet.jsx';
import AnswerList from './AnswerList.jsx';
import { api, formatDate, hadithLabel } from '../api.js';

export default function Profile({ me, hadiths, onStart, onTab }) {
  const s = me.student;
  const [history, setHistory] = useState(null);
  const [detail, setDetail] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api('/history')
      .then((d) => setHistory(d.results))
      .catch((e) => setError(e.message));
  }, []);

  const openDetail = async (id) => {
    try {
      const d = await api(`/history/${id}`);
      setDetail(d.result);
    } catch (e) {
      setError(e.message);
    }
  };

  const retryHadith = detail && hadiths.find((h) => h.id === detail.hadithId && h.isOpen);

  return (
    <>
      <div className="profile-head">
        <div className="avatar">{(s.firstName || s.name || '?').charAt(0).toUpperCase()}</div>
        <h2>{s.name}</h2>
        {s.username && <p className="muted small">@{s.username}</p>}
      </div>

      <div className="stats-grid">
        <div className="stat accent"><b>{s.totalTokens}</b><span>🪙 Token</span></div>
        <div className="stat"><b>{s.rank || '—'}</b><span>🏆 O'rin</span></div>
        <div className="stat"><b>{s.attempts}</b><span>📝 Urinish</span></div>
        <div className="stat"><b>{s.totalCorrect}</b><span>✅ To'g'ri</span></div>
        <div className="stat"><b>{s.totalWrong}</b><span>❌ Xato</span></div>
        <div className="stat"><b>{s.totalPass}</b><span>⏭ Pass</span></div>
      </div>

      <button className="btn btn-primary btn-block" onClick={() => onTab('tests')}>🔁 Qayta ishlash</button>

      <h3 className="section-title">Natijalar tarixi</h3>
      {error && <p className="error-text">{error}</p>}
      {!history && !error && <div className="spinner small-spinner" />}
      {history && !history.length && <p className="muted center">Hali test ishlamagansiz</p>}
      <div className="list">
        {history?.map((r) => (
          <button key={r.id} className="list-item" onClick={() => openDetail(r.id)}>
            <span className="grow">
              <span className="item-title">
                {hadithLabel(r.hadithNumber)}: {r.hadithTitle}
              </span>
              <span className="muted small">
                ✅ {r.correctCount} · ❌ {r.wrongCount} · ⏭ {r.passCount} · {formatDate(r.completedAt)}
              </span>
            </span>
            <span className="history-right">
              <b>{r.score}%</b>
              <span className="muted small">+{r.tokensEarned} 🪙</span>
            </span>
          </button>
        ))}
      </div>

      {detail && (
        <Sheet onClose={() => setDetail(null)}>
          <p className="muted small">{formatDate(detail.completedAt)}</p>
          <h3>{hadithLabel(detail.hadithNumber)}: {detail.hadithTitle}</h3>
          <p className="muted">
            ✅ {detail.correctCount} · ❌ {detail.wrongCount} · ⏭ {detail.passCount} · 🪙 +{detail.tokensEarned}
          </p>
          <AnswerList answers={detail.answers} />
          {retryHadith && (
            <button
              className="btn btn-primary btn-block"
              onClick={() => {
                setDetail(null);
                onStart(retryHadith);
              }}
            >
              🔁 Qayta ishlash
            </button>
          )}
        </Sheet>
      )}
    </>
  );
}
