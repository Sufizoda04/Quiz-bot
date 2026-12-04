import { useEffect, useState } from 'react';
import Icon from './Icon.jsx';
import Sheet from './Sheet.jsx';
import AnswerList from './AnswerList.jsx';
import { api, formatDate, initials, resultLabel } from '../api.js';
import { levelOf } from '../levels.js';

export default function Profile({ me, courses, onOpenCourse, onStartTopic }) {
  const s = me.student;
  const { level, next, progress } = levelOf(s.totalTokens);
  const [history, setHistory] = useState(null);
  const [detail, setDetail] = useState(null);
  const [error, setError] = useState('');
  const answered = s.totalCorrect + s.totalWrong + s.totalPass;
  const accuracy = answered ? Math.round((s.totalCorrect / answered) * 100) : 0;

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

  return (
    <>
      <header className="profile-hero">
        <div className="pattern" />
        <div className="avatar-lg">{initials(s.name)}</div>
        <h2>{s.name}</h2>
        {s.username && <p className="ph-user">@{s.username}</p>}
        <div className="level-row compact">
          <span className="level-chip">
            {level.emoji} {level.name}
          </span>
          <div className="level-bar">
            <i style={{ width: `${progress * 100}%` }} />
          </div>
          <span className="level-next num">{next ? `${next.min - s.totalTokens} gacha` : 'MAX'}</span>
        </div>
      </header>

      <div className="stats-grid">
        <div className="stat gold">
          <b className="num">{s.totalTokens}</b>
          <span>Token</span>
        </div>
        <div className="stat">
          <b className="num">{s.rank ? `#${s.rank}` : '—'}</b>
          <span>O'rin</span>
        </div>
        <div className="stat">
          <b className="num">{s.streak || 0} 🔥</b>
          <span>Kun ketma-ket</span>
        </div>
        <div className="stat">
          <b className="num">{s.attempts}</b>
          <span>Testlar</span>
        </div>
        <div className="stat ok">
          <b className="num">{s.totalCorrect}</b>
          <span>To'g'ri</span>
        </div>
        <div className="stat">
          <b className="num">{accuracy}%</b>
          <span>Aniqlik</span>
        </div>
      </div>

      {courses.length > 0 && (
        <>
          <div className="section-head">
            <h3>Darsliklar bo'yicha</h3>
          </div>
          <div className="card course-progress">
            {courses.map((c) => (
              <button key={c.id} className="cp-row" onClick={() => onOpenCourse(c.id)}>
                <span className="course-emoji sm">{c.emoji}</span>
                <span className="grow">
                  <span className="cp-title ellipsis">{c.title}</span>
                  <span className="bar">
                    <i style={{ width: `${c.topicCount ? (c.doneCount / c.topicCount) * 100 : 0}%` }} />
                  </span>
                </span>
                <span className="xs muted num">
                  {c.doneCount}/{c.topicCount}
                </span>
              </button>
            ))}
          </div>
        </>
      )}

      <div className="section-head">
        <h3>Natijalar tarixi</h3>
      </div>
      {error && <p className="error-text">{error}</p>}
      {!history && !error && <div className="spinner small-spinner" />}
      {history && !history.length && (
        <div className="empty-state">
          <Icon name="list" size={32} />
          <p>Hali test ishlamagansiz</p>
        </div>
      )}
      <div className="history">
        {history &&
          history.map((r) => (
            <button key={r.id} className="history-row" onClick={() => openDetail(r.id)}>
              <span className={`score-dot ${r.score >= 70 ? 'ok' : r.score >= 40 ? 'mid' : 'bad'}`}>{r.score}%</span>
              <span className="grow">
                <span className="hr-title ellipsis">
                  {resultLabel(r)}: {r.topicTitle}
                </span>
                <span className="xs muted">
                  ✅ {r.correctCount} · ❌ {r.wrongCount} · ⏭ {r.passCount} · {formatDate(r.completedAt)}
                </span>
              </span>
              <span className="hr-tokens">
                +{r.tokensEarned} <span className="coin sm">★</span>
              </span>
            </button>
          ))}
      </div>

      {detail && (
        <Sheet onClose={() => setDetail(null)}>
          <p className="xs muted">
            {detail.courseTitle} · {formatDate(detail.completedAt)}
          </p>
          <h2>
            {resultLabel(detail)}: {detail.topicTitle}
          </h2>
          <div className="sheet-chips">
            <span className="chip ok">✅ {detail.correctCount}</span>
            <span className="chip bad">❌ {detail.wrongCount}</span>
            <span className="chip pass">⏭ {detail.passCount}</span>
            <span className="chip gold">+{detail.tokensEarned} token</span>
          </div>
          <AnswerList answers={detail.answers} />
          {detail.topicId && (
            <button
              className="btn btn-primary btn-block"
              onClick={() => {
                const id = detail.topicId;
                setDetail(null);
                onStartTopic(id);
              }}
            >
              <Icon name="refresh" size={18} /> Qayta ishlash
            </button>
          )}
        </Sheet>
      )}
    </>
  );
}
