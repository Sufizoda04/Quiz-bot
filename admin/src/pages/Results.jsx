import { useState } from 'react';
import usePoll from '../usePoll.js';
import ResultModal from '../components/ResultModal.jsx';
import { api, formatDate, hadithLabel } from '../api.js';

export default function Results({ onOpenStudent }) {
  const { data, error } = usePoll(() => api('/results').then((d) => d.results));
  const [resultId, setResultId] = useState(null);
  const [hadith, setHadith] = useState('');

  if (error) return <p className="error-text">{error}</p>;
  if (!data) return <div className="spinner" />;

  const numbers = [...new Set(data.map((r) => r.hadithNumber).filter((n) => n !== null))].sort((a, b) => a - b);
  const list = hadith === '' ? data : data.filter((r) => String(r.hadithNumber) === hadith);

  return (
    <>
      <div className="page-head">
        <div>
          <h2>Natijalar</h2>
          <p className="muted small">Kim, qachon, qaysi testdan qancha yechgani · batafsil ko'rish uchun qatorni bosing</p>
        </div>
        <select value={hadith} onChange={(e) => setHadith(e.target.value)}>
          <option value="">Barcha testlar</option>
          {numbers.map((n) => (
            <option key={n} value={String(n)}>{hadithLabel(n)}</option>
          ))}
        </select>
      </div>

      <section className="panel">
        <table className="table">
          <thead>
            <tr>
              <th>Sana</th>
              <th>O'quvchi</th>
              <th>Test</th>
              <th>✅ To'g'ri</th>
              <th>❌ Xato</th>
              <th>⏭ Pass</th>
              <th>Natija</th>
              <th>🪙 Token</th>
            </tr>
          </thead>
          <tbody>
            {list.map((r) => (
              <tr key={r.id} className="clickable" onClick={() => setResultId(r.id)}>
                <td className="nowrap">{formatDate(r.completedAt)}</td>
                <td>
                  <button
                    className="link-btn"
                    onClick={(e) => {
                      e.stopPropagation();
                      onOpenStudent(r.studentId);
                    }}
                  >
                    {r.studentName}
                  </button>
                  {r.student?.username && <div className="muted small">@{r.student.username}</div>}
                </td>
                <td>{hadithLabel(r.hadithNumber)}: {r.hadithTitle}</td>
                <td>{r.correctCount}</td>
                <td>{r.wrongCount}</td>
                <td>{r.passCount}</td>
                <td><b>{r.score}%</b></td>
                <td>+{r.tokensEarned}{!r.isFirstAttempt && <span className="muted small"> (qayta)</span>}</td>
              </tr>
            ))}
            {!list.length && <tr><td colSpan={8} className="muted center">Natijalar yo'q</td></tr>}
          </tbody>
        </table>
      </section>

      {resultId && <ResultModal id={resultId} onClose={() => setResultId(null)} />}
    </>
  );
}
