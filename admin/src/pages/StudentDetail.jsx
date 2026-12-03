import { useState } from 'react';
import usePoll from '../usePoll.js';
import ResultModal from '../components/ResultModal.jsx';
import { api, formatDate, hadithLabel } from '../api.js';

export default function StudentDetail({ id, onBack }) {
  const { data, error } = usePoll(() => api(`/students/${id}`), 15000, [id]);
  const [resultId, setResultId] = useState(null);

  if (error) return <p className="error-text">{error}</p>;
  if (!data) return <div className="spinner" />;
  const { student: s, results } = data;

  return (
    <>
      <button className="btn back" onClick={onBack}>← O'quvchilar ro'yxati</button>

      <section className="panel profile">
        <div className="avatar">{s.name.charAt(0).toUpperCase()}</div>
        <div className="grow">
          <h2>{s.name}</h2>
          <p className="muted">
            {s.username ? `@${s.username} · ` : ''}Telegram ID: {s.telegramId} · 📱 {s.phone || "telefon yo'q"}
          </p>
          <p className="muted small">Ro'yxatdan o'tgan: {formatDate(s.createdAt)}</p>
        </div>
      </section>

      <div className="stat-cards">
        <div className="stat-card"><span>🏆 O'rin</span><b>{s.rank ?? '—'}</b></div>
        <div className="stat-card"><span>🪙 Token</span><b>{s.totalTokens}</b></div>
        <div className="stat-card"><span>✅ To'g'ri</span><b>{s.totalCorrect}</b></div>
        <div className="stat-card"><span>❌ Xato</span><b>{s.totalWrong}</b></div>
        <div className="stat-card"><span>⏭ Pass</span><b>{s.totalPass}</b></div>
        <div className="stat-card"><span>📝 Urinishlar</span><b>{s.attempts}</b></div>
      </div>

      <section className="panel">
        <h3>Test tarixi</h3>
        <p className="muted small">Qaysi savolga nima javob bergani yoki pass bo'lganini ko'rish uchun natijani bosing</p>
        <table className="table">
          <thead>
            <tr>
              <th>Sana</th>
              <th>Test</th>
              <th>✅ To'g'ri</th>
              <th>❌ Xato</th>
              <th>⏭ Pass</th>
              <th>Natija</th>
              <th>🪙 Token</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {results.map((r) => (
              <tr key={r.id} className="clickable" onClick={() => setResultId(r.id)}>
                <td className="nowrap">{formatDate(r.completedAt)}</td>
                <td>{hadithLabel(r.hadithNumber)}: {r.hadithTitle}</td>
                <td>{r.correctCount}</td>
                <td>{r.wrongCount}</td>
                <td>{r.passCount}</td>
                <td><b>{r.score}%</b> <span className="muted small">({r.correctCount}/{r.totalQuestions})</span></td>
                <td>+{r.tokensEarned}{!r.isFirstAttempt && <span className="muted small"> (qayta)</span>}</td>
                <td className="link">Batafsil ›</td>
              </tr>
            ))}
            {!results.length && <tr><td colSpan={8} className="muted center">Hali test ishlamagan</td></tr>}
          </tbody>
        </table>
      </section>

      {resultId && <ResultModal id={resultId} onClose={() => setResultId(null)} />}
    </>
  );
}
