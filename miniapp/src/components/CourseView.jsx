import { useEffect, useState } from 'react';
import Icon from './Icon.jsx';
import Ring from './Ring.jsx';
import Sheet from './Sheet.jsx';
import CourseCover from './CourseCover.jsx';
import { api, haptic, isPassed, minutesFor, quizSize } from '../api.js';
import { starPath } from '../shapes.js';

const STAR = starPath(12, 12, 9);

// done — yetarli foiz bilan o'tilgan, open retry — ishlangan, lekin foiz yetmagan (qayta topshiriladi)
function stateOf(t, settings) {
  if (isPassed(t, settings)) return t.isOpen ? 'done' : 'done locked';
  if (!t.isOpen) return 'locked';
  return t.progress ? 'open retry' : 'open';
}

// Yopiq mavzu oldingi mavzu testidan o'tilganda ochiladi (oldingi mavzu bo'lmasa yoki undan o'tilgan bo'lsa — ustoz ochadi)
function unlockedBy(t, topics, settings) {
  const prev = topics[topics.indexOf(t) - 1];
  return prev && !isPassed(prev, settings) ? prev : null;
}

// Darslik ichidagi mavzular "yo'l xaritasi"
export default function CourseView({ courseId, settings, onBack, onStart }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [sel, setSel] = useState(null);

  useEffect(() => {
    api(`/courses/${courseId}`)
      .then(setData)
      .catch((e) => setError(e.message));
  }, [courseId]);

  if (error) {
    return (
      <div className="center-screen">
        <p>{error}</p>
        <button className="btn btn-light" onClick={onBack}>
          Orqaga
        </button>
      </div>
    );
  }
  if (!data) {
    return (
      <div className="center-screen">
        <div className="spinner" />
      </div>
    );
  }

  const { course, topics } = data;
  const { passPercent } = settings;
  const done = topics.filter((t) => isPassed(t, settings)).length;
  const open = topics.filter((t) => t.isOpen).length;
  const firstOpen =
    topics.find((t) => t.isOpen && !t.progress) || topics.find((t) => t.isOpen && !isPassed(t, settings));
  const selPrev = sel && !sel.isOpen ? unlockedBy(sel, topics, settings) : null;

  return (
    <div className="page course-view">
      <header className="cv-head">
        <button className="icon-btn" onClick={onBack} aria-label="Orqaga">
          <Icon name="left" />
        </button>
        <div className="grow">
          <p className="xs muted">Darslik</p>
          <h3 className="ellipsis">{course.title}</h3>
        </div>
      </header>

      <section className="card cv-hero">
        <CourseCover course={course} size={64} />
        <div className="grow">
          {course.description && <p className="t2 small">{course.description}</p>}
          <p className="small cv-stats">
            <b>{done}</b>/{topics.length} o'tilgan · <b>{open}</b> ta ochiq
          </p>
        </div>
        <Ring value={topics.length ? done / topics.length : 0} size={58} stroke={6}>
          <b className="xs num">{topics.length ? Math.round((done / topics.length) * 100) : 0}%</b>
        </Ring>
      </section>

      {!topics.length && <p className="muted center small">Bu darslikda hali savollar yo'q</p>}

      <div className="path">
        {topics.map((t) => {
          const state = stateOf(t, settings);
          const retry = state === 'open retry';
          const locked = state.includes('locked');
          return (
            <button
              key={t.id}
              className={`node ${state} ${firstOpen && firstOpen.id === t.id ? 'current' : ''}`}
              onClick={() => {
                haptic('light');
                setSel(t);
              }}
            >
              <span className="node-dot">
                {state.startsWith('done') ? (
                  <Icon name="check" size={20} strokeWidth={3} />
                ) : locked ? (
                  <Icon name="lock" size={17} strokeWidth={2.4} />
                ) : retry ? (
                  <Icon name="refresh" size={18} strokeWidth={2.4} />
                ) : t.number === 0 ? (
                  <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
                    <path d={STAR} fill="currentColor" />
                  </svg>
                ) : (
                  t.number
                )}
              </span>
              <span className="node-body">
                <span className="node-label">{t.label}</span>
                <span className="node-title">{t.title}</span>
                <span className="node-meta">
                  {t.progress
                    ? retry
                      ? `Natija: ${t.progress.bestScore}% · ${passPercent}% kerak`
                      : `Eng yaxshi natija: ${t.progress.bestScore}%`
                    : !locked
                      ? `${quizSize(t.questionCount, settings)} ta savol`
                      : unlockedBy(t, topics, settings)
                        ? `Oldingi mavzudan ${passPercent}% olsangiz ochiladi`
                        : 'Ustoz ochganda ochiladi'}
                </span>
              </span>
              {!locked && !state.startsWith('done') && <span className="node-cta">{retry ? 'Qayta' : 'Boshlash'}</span>}
            </button>
          );
        })}
      </div>

      {sel && (
        <Sheet onClose={() => setSel(null)}>
          <p className="xs muted">{course.title}</p>
          <h2>
            {sel.label}: {sel.title}
          </h2>
          <div className="sheet-chips">
            <span className="chip">
              <Icon name="list" size={15} /> {quizSize(sel.questionCount, settings)} ta savol
            </span>
            <span className="chip">
              <Icon name="clock" size={15} /> ~{minutesFor(quizSize(sel.questionCount, settings), settings.timeLimit)} daqiqa
            </span>
            {sel.progress && (
              <span className={isPassed(sel, settings) ? 'chip ok' : 'chip pass'}>
                <Icon name={isPassed(sel, settings) ? 'check' : 'refresh'} size={15} /> {sel.progress.bestScore}%
              </span>
            )}
          </div>
          {sel.isOpen ? (
            <>
              {sel.progress && !isPassed(sel, settings) && (
                <p className="t2 small">
                  O'tish uchun kamida <b>{passPercent}%</b> kerak. Mavzuni takrorlab, xohlagancha qayta topshirishingiz mumkin.
                </p>
              )}
              {sel.progress && settings.tokensOnlyFirstAttempt && (
                <p className="muted small">Bu mavzu ishlangan — qayta ishlaganda token berilmaydi.</p>
              )}
              <button
                className="btn btn-primary btn-lg btn-block"
                onClick={() => {
                  const id = sel.id;
                  setSel(null);
                  onStart(id);
                }}
              >
                <Icon name={sel.progress ? 'refresh' : 'play'} size={18} /> {sel.progress ? 'Qayta topshirish' : 'Testni boshlash'}
              </button>
            </>
          ) : (
            <div className="locked-note">
              <Icon name="lock" size={20} />
              {selPrev ? (
                <p>
                  Bu mavzu hali yopiq. «{selPrev.label}» testidan <b>{passPercent}%</b> va undan yuqori olsangiz, avtomatik
                  ochiladi.
                </p>
              ) : (
                <p>Bu mavzu sizga hali ochilmagan. Ustozingiz ruxsat berganda bot orqali xabar keladi.</p>
              )}
            </div>
          )}
        </Sheet>
      )}
    </div>
  );
}
