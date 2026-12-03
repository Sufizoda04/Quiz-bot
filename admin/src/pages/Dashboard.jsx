import { useState } from 'react';
import usePoll from '../usePoll.js';
import ResultModal from '../components/ResultModal.jsx';
import { api, formatDate, hadithLabel } from '../api.js';

export default function Dashboard({ onOpenStudent, onGo }) {
  const { data, error } = usePoll(async () => {
    const [stats, results, students] = await Promise.all([api('/stats'), api('/results'), api('/students')]);
    return { stats, results: results.results.slice(0, 10), top: students.students.filter((s) => s.rank).slice(0, 5) };
  });
  const [resultId, setResultId] = useState(null);

  if (error) return <p className="error-text">{error}</p>;
  if (!data) return <div className="spinner" />;
  const { stats, results, top } = data;

  return (
    <>
      <div className="page-head">
        <h2>Bosh panel</h2>
        <span className="muted small">Har 15 soniyada avtomatik yangilanadi</span>
      </div>

      <div className="stat-cards">
        <div className="stat-card"><span>👥 O'quvchilar</span><b>{stats.students}</b><small>{stats.activeStudents} tasi test ishlagan</small></div>
        <div className="stat-card"><span>📋 Natijalar</span><b>{stats.results}</b><small>jami urinishlar</small></div>
        <div className="stat-card clickable" onClick={() => onGo('hadiths')}><span>🔓 Ochiq hadislar</span><b>{stats.openHadiths} / {stats.hadiths}</b><small>ochish uchun bosing</small></div>
        <div className="stat-card"><span>❓ Savollar</span><b>{stats.questions}</b><small>bazadagi savollar</small></div>
        <div className="stat-card"><span>🪙 Tokenlar</span><b>{stats.totalTokens}</b><small>jami tarqatilgan</small></div>
      </div>

      <div className="two-cols">
        <section className="panel">
          <h3>So'nggi natijalar</h3>
          <table className="table">
            <thead>
              <tr><th>O'quvchi</th><th>Test</th><th>✅</th><th>❌</th><th>⏭</th><th>🪙</th><th>Sana</th></tr>
            </thead>
            <tbody>
              {results.map((r) => (
                <tr key={r.id} className="clickable" onClick={() => setResultId(r.id)}>
                  <td><b>{r.studentName}</b></td>
                  <td>{hadithLabel(r.hadithNumber)}</td>
                  <td>{r.correctCount}</td>
                  <td>{r.wrongCount}</td>
                  <td>{r.passCount}</td>
                  <td>+{r.tokensEarned}</td>
                  <td className="nowrap muted">{formatDate(r.completedAt)}</td>
                </tr>
              ))}
              {!results.length && <tr><td colSpan={7} className="muted center">Hali natijalar yo'q</td></tr>}
            </tbody>
          </table>
        </section>

        <section className="panel">
          <h3>🏆 Top-5 reyting</h3>
          <table className="table">
            <thead><tr><th>#</th><th>O'quvchi</th><th>🪙</th></tr></thead>
            <tbody>
              {top.map((s) => (
                <tr key={s.id} className="clickable" onClick={() => onOpenStudent(s.id)}>
                  <td>{s.rank}</td>
                  <td>{s.name}</td>
                  <td><b>{s.totalTokens}</b></td>
                </tr>
              ))}
              {!top.length && <tr><td colSpan={3} className="muted center">Bo'sh</td></tr>}
            </tbody>
          </table>
        </section>
      </div>

      {resultId && <ResultModal id={resultId} onClose={() => setResultId(null)} />}
    </>
  );
}
