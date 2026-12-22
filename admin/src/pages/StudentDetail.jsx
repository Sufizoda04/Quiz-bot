import { useState } from 'react';
import usePoll from '../usePoll.js';
import Icon from '../components/Icon.jsx';
import Toggle from '../components/Toggle.jsx';
import ResultModal from '../components/ResultModal.jsx';
import { api, formatDate, go, resultLabel, scoreClass, STATUS } from '../api.js';
import Avatar from '../components/Avatar.jsx';

export default function StudentDetail({ id }) {
  const { data, error, reload } = usePoll(() => api(`/students/${id}`), 20000, [id]);
  const [courseId, setCourseId] = useState(null);
  const [notify, setNotify] = useState(true);
  const [busy, setBusy] = useState(null);
  const [notice, setNotice] = useState('');
  const [resultId, setResultId] = useState(null);

  // Bildirishnoma: { text, bad } — xato bo'lsa qizil ko'rinadi
  const flash = (text, bad = false) => {
    setNotice({ text, bad });
    setTimeout(() => setNotice(''), 5000);
  };

  const patch = async (body) => {
    setBusy('status');
    try {
      await api(`/students/${id}`, { method: 'PATCH', body });
      await reload();
    } finally {
      setBusy(null);
    }
  };

  const remove = async () => {
    if (!window.confirm(`${data.student.name} va uning barcha natijalari butunlay o'chirilsinmi? Bu amalni qaytarib bo'lmaydi.`)) return;
    await api(`/students/${id}`, { method: 'DELETE' });
    go('students');
  };

  const setAccess = async (topic, open) => {
    setBusy(topic.id);
    try {
      const r = await api(`/students/${id}/access`, { method: 'PUT', body: { topicId: topic.id, open, notify } });
      if (open && r.changed) flash(`«${topic.label}» ochildi${r.notified ? ' va o\'quvchiga xabar yuborildi' : ''}`);
      await reload();
    } finally {
      setBusy(null);
    }
  };

  const openNext = async (course) => {
    setBusy('next');
    try {
      const r = await api(`/students/${id}/open-next`, { method: 'POST', body: { courseId: course.id, notify } });
      flash(`«${r.topic.label}: ${r.topic.title}» ochildi${r.notified ? ' va xabar yuborildi' : ''}`);
      await reload();
    } catch (e) {
      flash(e.message, true);
    } finally {
      setBusy(null);
    }
  };

  if (error) return <p className="error-text">{error}</p>;
  if (!data) return <div className="spinner" />;
  const { student: s, results, courses, passPercent } = data;
  const course = courses.find((c) => c.id === courseId) || courses.find((c) => c.isActive) || courses[0];
  const openCount = course ? course.topics.filter((t) => t.openForAll || t.granted).length : 0;

  return (
    <>
      <button className="back-link" onClick={() => go('students')}>
        <Icon name="left" size={16} /> O'quvchilar
      </button>

      <section className="panel profile">
        <Avatar src={s.avatar} name={s.name} size="lg" />
        <div className="grow">
          <div className="profile-name">
            <h1>{s.name}</h1>
            <span className={STATUS[s.status].cls}>{STATUS[s.status].label}</span>
          </div>
          <p className="muted">
            {s.username ? `@${s.username} · ` : ''}Telegram ID: {s.telegramId} · {s.phone ? `Tel: ${s.phone}` : "telefon yo'q"}
          </p>
          <p className="muted small">Qo'shilgan: {formatDate(s.createdAt)}</p>
        </div>
        <div className="head-actions">
          {s.status === 'pending' && (
            <button className="btn btn-primary" disabled={busy === 'status'} onClick={() => patch({ isApproved: true })}>
              <Icon name="check" /> Tasdiqlash
            </button>
          )}
          {s.status === 'blocked' ? (
            <button className="btn" disabled={busy === 'status'} onClick={() => patch({ isBlocked: false })}>
              Blokdan chiqarish
            </button>
          ) : (
            <button className="btn btn-danger-ghost" disabled={busy === 'status'} onClick={() => patch({ isBlocked: true })}>
              <Icon name="shield" /> Bloklash
            </button>
          )}
          <button className="icon-btn danger" title="O'chirish" onClick={remove}>
            <Icon name="trash" />
          </button>
        </div>
      </section>

      <div className="stat-cards compact">
        <div className="stat-card">
          <div>
            <b>{s.rank ?? '—'}</b>
            <span>O'rin</span>
          </div>
        </div>
        <div className="stat-card">
          <div>
            <b className="gold-text">{s.totalTokens}</b>
            <span>Token</span>
          </div>
        </div>
        <div className="stat-card">
          <div>
            <b>{s.totalCorrect}</b>
            <span>To'g'ri</span>
          </div>
        </div>
        <div className="stat-card">
          <div>
            <b>{s.totalWrong}</b>
            <span>Xato</span>
          </div>
        </div>
        <div className="stat-card">
          <div>
            <b>{s.totalPass}</b>
            <span>Pass</span>
          </div>
        </div>
        <div className="stat-card">
          <div>
            <b>{s.attempts}</b>
            <span>Testlar</span>
          </div>
        </div>
      </div>

      {notice && <div className={notice.bad ? 'notice bad' : 'notice'}>{notice.text}</div>}

      {course && (
        <section className="panel">
          <div className="panel-head row wrap">
            <div>
              <h3>Mavzularga ruxsat</h3>
              <p className="muted small">
                {openCount} / {course.topics.length} mavzu ochiq. Testdan {passPercent}% va undan yuqori olsa, keyingi mavzu avtomatik
                ochiladi.
              </p>
            </div>
            <div className="head-actions">
              <Toggle checked={notify} onChange={setNotify} label="Botda xabar yuborish" />
              <button className="btn btn-primary" disabled={busy === 'next' || s.status !== 'active'} onClick={() => openNext(course)}>
                <Icon name="unlock" /> Keyingi mavzuni ochish
              </button>
            </div>
          </div>
          {courses.length > 1 && (
            <div className="tabs">
              {courses.map((c) => (
                <button key={c.id} className={c.id === course.id ? 'tab on' : 'tab'} onClick={() => setCourseId(c.id)}>
                  {c.emoji} {c.title} {!c.isActive && <span className="tab-count">yashirin</span>}
                </button>
              ))}
            </div>
          )}
          {s.status !== 'active' && <p className="warn-text small">O'quvchi faol emas — ruxsat berish uchun avval tasdiqlang yoki blokdan chiqaring.</p>}
          <div className="access-list">
            {course.topics.map((t) => {
              const open = t.openForAll || t.granted;
              return (
                <div key={t.id} className={open ? 'access-row on' : 'access-row'}>
                  <Toggle
                    checked={open}
                    disabled={t.openForAll || busy === t.id || !t.questionCount}
                    onChange={(v) => setAccess(t, v)}
                    title={t.openForAll ? "Bu mavzu hammaga ochiq (darslik sahifasidan o'zgartiriladi)" : ''}
                  />
                  <span className="grow">
                    <b>{t.label}</b> <span className="t2">{t.title}</span>
                  </span>
                  {t.openForAll && <span className="tag ok">Hammaga ochiq</span>}
                  {!t.questionCount && <span className="tag">Savol yo'q</span>}
                  {t.progress && <span className={scoreClass(t.progress.bestScore, passPercent)}>{t.progress.bestScore}%</span>}
                </div>
              );
            })}
          </div>
        </section>
      )}

      <section className="panel">
        <div className="panel-head">
          <h3>Test tarixi</h3>
          <p className="muted small">Qaysi savolga nima javob bergani yoki pass bo'lganini ko'rish uchun natijani bosing</p>
        </div>
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Sana</th>
                <th>Mavzu</th>
                <th className="th-icon ok" title="To'g'ri"><Icon name="check" size={15} strokeWidth={2.4} /></th>
                <th className="th-icon bad" title="Xato"><Icon name="x" size={15} strokeWidth={2.4} /></th>
                <th>⏭</th>
                <th>Natija</th>
                <th>Token</th>
              </tr>
            </thead>
            <tbody>
              {results.map((r) => (
                <tr key={r.id} className="clickable" onClick={() => setResultId(r.id)}>
                  <td className="nowrap">{formatDate(r.completedAt)}</td>
                  <td>
                    <span className="ellipsis-cell">
                      {resultLabel(r)}: {r.topicTitle}
                    </span>
                    <span className="muted xs">{r.courseTitle}</span>
                  </td>
                  <td>{r.correctCount}</td>
                  <td>{r.wrongCount}</td>
                  <td>{r.passCount}</td>
                  <td>
                    <span className={scoreClass(r.score, passPercent)}>{r.score}%</span>
                  </td>
                  <td className="gold-text">
                    +{r.tokensEarned}
                    {!r.isFirstAttempt && <span className="muted xs"> (qayta)</span>}
                  </td>
                </tr>
              ))}
              {!results.length && (
                <tr>
                  <td colSpan={7} className="muted center">
                    Hali test ishlamagan
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {resultId && <ResultModal id={resultId} onClose={() => setResultId(null)} />}
    </>
  );
}
