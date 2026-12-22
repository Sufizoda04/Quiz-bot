import { useEffect, useState } from 'react';
import Icon from './Icon.jsx';
import Sheet from './Sheet.jsx';
import Ring from './Ring.jsx';
import Avatar from './Avatar.jsx';
import Coin from './Coin.jsx';
import LevelBadge from './LevelBadge.jsx';
import CourseCover from './CourseCover.jsx';
import HeroArt from './HeroArt.jsx';
import AnswerList from './AnswerList.jsx';
import { LevelCard } from './Home.jsx';
import { api, avatarLg, formatDate, resultLabel, tgPhoto } from '../api.js';
import { levelOf } from '../levels.js';

function scoreColor(score, passPercent) {
  if (score >= passPercent) return 'var(--ok)';
  if (score >= 40) return 'var(--gold)';
  return 'var(--bad)';
}

function StatTile({ icon, coin, value, label, tone = '' }) {
  return (
    <div className={`stat ${tone}`}>
      <span className="stat-icon">{coin ? <Coin size={18} /> : <Icon name={icon} size={17} strokeWidth={2.1} />}</span>
      <b className="num">{value}</b>
      <span className="stat-label">{label}</span>
    </div>
  );
}

export default function Profile({ me, courses, onOpenCourse, onStartTopic }) {
  const s = me.student;
  const { index } = levelOf(s.totalTokens);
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
        <HeroArt />
        <div className="ph-avatar">
          <Avatar srcs={[tgPhoto(), avatarLg(s.avatar)]} name={s.name} size={96} className="ring-gold" />
          <LevelBadge index={index} size={38} className="ph-badge" />
        </div>
        <h2 className="ph-name">{s.name}</h2>
        {s.username && <p className="ph-user">@{s.username}</p>}
        <LevelCard tokens={s.totalTokens} compact />
      </header>

      <div className="stats-grid">
        <StatTile coin value={s.totalTokens} label="Token" tone="gold" />
        <StatTile icon="trophy" value={s.rank ? `#${s.rank}` : '—'} label="O'rin" />
        <StatTile icon="flame" value={s.streak || 0} label="Kun ketma-ket" tone="warm" />
        <StatTile icon="layers" value={s.attempts} label="Testlar" />
        <StatTile icon="checkCircle" value={s.totalCorrect} label="To'g'ri javob" tone="ok" />
        <StatTile icon="target" value={`${accuracy}%`} label="Aniqlik" />
      </div>

      {courses.length > 0 && (
        <>
          <div className="section-head">
            <h3>Darsliklar bo'yicha</h3>
          </div>
          <div className="card course-progress">
            {courses.map((c) => {
              const pct = c.topicCount ? Math.round((c.doneCount / c.topicCount) * 100) : 0;
              return (
                <button key={c.id} className="cp-row" onClick={() => onOpenCourse(c.id)}>
                  <CourseCover course={c} size={42} />
                  <span className="grow">
                    <span className="cp-title ellipsis">{c.title}</span>
                    <span className="progress-line">
                      <span className="bar">
                        <i style={{ width: `${pct}%` }} />
                      </span>
                      <b className="num">
                        {c.doneCount}/{c.topicCount}
                      </b>
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        </>
      )}

      <div className="section-head">
        <h3>Natijalar tarixi</h3>
        {history && history.length > 0 && <span className="muted small">{history.length} ta</span>}
      </div>
      {error && <p className="error-text">{error}</p>}
      {!history && !error && <div className="spinner small-spinner" />}
      {history && !history.length && (
        <div className="empty-state">
          <Icon name="layers" size={32} />
          <p>Hali test ishlamagansiz</p>
        </div>
      )}
      <div className="history">
        {history &&
          history.map((r) => (
            <button key={r.id} className="history-row" onClick={() => openDetail(r.id)}>
              <Ring value={r.score / 100} size={50} stroke={5} color={scoreColor(r.score, me.settings.passPercent)}>
                <b className="ring-pct num">{r.score}</b>
              </Ring>
              <span className="grow">
                <span className="hr-title ellipsis">
                  {resultLabel(r)}: {r.topicTitle}
                </span>
                <span className="hr-meta">
                  <span className="ok-text">
                    <Icon name="check" size={13} strokeWidth={2.8} /> {r.correctCount}
                  </span>
                  <span className="bad-text">
                    <Icon name="x" size={13} strokeWidth={2.8} /> {r.wrongCount}
                  </span>
                  <span className="warn-text">
                    <Icon name="clock" size={13} strokeWidth={2.4} /> {r.passCount}
                  </span>
                  <span className="muted">{formatDate(r.completedAt)}</span>
                </span>
              </span>
              <span className="hr-tokens">
                +{r.tokensEarned} <Coin size={16} />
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
            <span className="chip ok">
              <Icon name="check" size={14} strokeWidth={2.8} /> {detail.correctCount} to'g'ri
            </span>
            <span className="chip bad">
              <Icon name="x" size={14} strokeWidth={2.8} /> {detail.wrongCount} xato
            </span>
            <span className="chip pass">
              <Icon name="clock" size={14} strokeWidth={2.4} /> {detail.passCount} pass
            </span>
            <span className="chip gold">
              <Coin size={14} /> +{detail.tokensEarned}
            </span>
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
