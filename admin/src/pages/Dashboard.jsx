import { useState } from 'react';
import usePoll from '../usePoll.js';
import Icon from '../components/Icon.jsx';
import ResultModal from '../components/ResultModal.jsx';
import Avatar from '../components/Avatar.jsx';
import { api, formatDate, go, resultLabel } from '../api.js';

export default function Dashboard() {
  const { data, error, reload } = usePoll(async () => {
    const [stats, results, students] = await Promise.all([api('/stats'), api('/results'), api('/students')]);
    return {
      stats,
      results: results.results.slice(0, 8),
      top: students.students.filter((s) => s.rank).slice(0, 5),
      pending: students.students.filter((s) => s.status === 'pending').slice(0, 6),
    };
  });
  const [resultId, setResultId] = useState(null);
  const [busy, setBusy] = useState(null);

  const approve = async (id) => {
    setBusy(id);
    try {
      await api(`/students/${id}`, { method: 'PATCH', body: { isApproved: true } });
      await reload();
    } finally {
      setBusy(null);
    }
  };

  if (error) return <p className="error-text">{error}</p>;
  if (!data) return <div className="spinner" />;
  const { stats, results, top, pending } = data;

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Assalomu alaykum, ustoz 👋</h1>
          <p className="muted">Ma'lumotlar har 15 soniyada avtomatik yangilanadi</p>
        </div>
      </div>

      <div className="stat-cards">
        <div className="stat-card clickable" onClick={() => go('students')}>
          <span className="stat-icon brand">
            <Icon name="users" />
          </span>
          <div>
            <b>{stats.active}</b>
            <span>Faol o'quvchi</span>
            {stats.pending > 0 && <small className="warn-text">{stats.pending} ta parol kiritmagan</small>}
          </div>
        </div>
        <div className="stat-card clickable" onClick={() => go('results')}>
          <span className="stat-icon blue">
            <Icon name="chart" />
          </span>
          <div>
            <b>{stats.results}</b>
            <span>Test natijasi</span>
          </div>
        </div>
        <div className="stat-card clickable" onClick={() => go('courses')}>
          <span className="stat-icon gold">
            <Icon name="book" />
          </span>
          <div>
            <b>{stats.courses}</b>
            <span>Darslik · {stats.topics} mavzu</span>
          </div>
        </div>
        <div className="stat-card">
          <span className="stat-icon violet">
            <Icon name="list" />
          </span>
          <div>
            <b>{stats.questions}</b>
            <span>Savol</span>
          </div>
        </div>
        <div className="stat-card">
          <span className="stat-icon gold">
            <Icon name="star" />
          </span>
          <div>
            <b>{stats.totalTokens}</b>
            <span>Tarqatilgan token</span>
          </div>
        </div>
      </div>

      {pending.length > 0 && (
        <section className="panel">
          <div className="panel-head">
            <h3>Parol kiritmagan o'quvchilar</h3>
            <p className="muted small">Botga kirgan, lekin parolni kiritmagan. Tanisangiz, qo'lda tasdiqlashingiz mumkin.</p>
          </div>
          <div className="pending-list">
            {pending.map((s) => (
              <div key={s.id} className="pending-row">
                <Avatar src={s.avatar} name={s.name} />
                <div className="grow">
                  <b>{s.name}</b>
                  <p className="muted xs">{s.username ? `@${s.username}` : `ID: ${s.telegramId}`}</p>
                </div>
                <button className="btn btn-sm btn-primary" disabled={busy === s.id} onClick={() => approve(s.id)}>
                  <Icon name="check" size={15} /> Tasdiqlash
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      <div className="two-cols">
        <section className="panel">
          <div className="panel-head row">
            <h3>So'nggi natijalar</h3>
            <button className="link" onClick={() => go('results')}>
              Barchasi →
            </button>
          </div>
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>O'quvchi</th>
                  <th>Mavzu</th>
                  <th>Natija</th>
                  <th>Token</th>
                  <th>Sana</th>
                </tr>
              </thead>
              <tbody>
                {results.map((r) => (
                  <tr key={r.id} className="clickable" onClick={() => setResultId(r.id)}>
                    <td>
                      <div className="person">
                        <Avatar src={r.studentAvatar} name={r.studentName} size="sm" />
                        <b className="ellipsis">{r.studentName}</b>
                      </div>
                    </td>
                    <td>
                      <span className="ellipsis-cell">
                        {resultLabel(r)}: {r.topicTitle}
                      </span>
                      <span className="muted xs">{r.courseTitle}</span>
                    </td>
                    <td>
                      <span className={`score ${r.score >= 70 ? 'ok' : r.score >= 40 ? 'mid' : 'bad'}`}>{r.score}%</span>
                    </td>
                    <td className="gold-text">+{r.tokensEarned}</td>
                    <td className="nowrap muted">{formatDate(r.completedAt)}</td>
                  </tr>
                ))}
                {!results.length && (
                  <tr>
                    <td colSpan={5} className="muted center">
                      Hali natijalar yo'q
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        <section className="panel">
          <div className="panel-head row">
            <h3>🏆 Top-5</h3>
            <button className="link" onClick={() => go('students')}>
              Barchasi →
            </button>
          </div>
          <div className="top-list">
            {top.map((s) => (
              <button key={s.id} className="top-row" onClick={() => go('students', s.id)}>
                <span className={`medal m${s.rank}`}>{s.rank}</span>
                <Avatar src={s.avatar} name={s.name} size="sm" />
                <span className="grow ellipsis">{s.name}</span>
                <b className="gold-text">{s.totalTokens}</b>
              </button>
            ))}
            {!top.length && <p className="muted small">Hali hech kim test ishlamagan</p>}
          </div>
        </section>
      </div>

      {resultId && <ResultModal id={resultId} onClose={() => setResultId(null)} />}
    </>
  );
}
