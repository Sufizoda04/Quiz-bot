import { useEffect, useState } from 'react';
import Icon from './Icon.jsx';
import Ring from './Ring.jsx';
import Sheet from './Sheet.jsx';
import CourseCover from './CourseCover.jsx';
import { api, haptic, minutesFor, quizSize } from '../api.js';
import { starPath } from '../shapes.js';

const STAR = starPath(12, 12, 9);

function stateOf(t) {
  if (t.progress) return t.isOpen ? 'done' : 'done locked';
  return t.isOpen ? 'open' : 'locked';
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
  const done = topics.filter((t) => t.progress).length;
  const open = topics.filter((t) => t.isOpen).length;
  const firstOpen = topics.find((t) => t.isOpen && !t.progress);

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
            <b>{done}</b>/{topics.length} ishlangan · <b>{open}</b> ta ochiq
          </p>
        </div>
        <Ring value={topics.length ? done / topics.length : 0} size={58} stroke={6}>
          <b className="xs num">{topics.length ? Math.round((done / topics.length) * 100) : 0}%</b>
        </Ring>
      </section>

      {!topics.length && <p className="muted center small">Bu darslikda hali savollar yo'q</p>}

      <div className="path">
        {topics.map((t) => {
          const state = stateOf(t);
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
                  {locked && !t.progress
                    ? 'Ustoz ochganda ochiladi'
                    : t.progress
                      ? `Eng yaxshi natija: ${t.progress.bestScore}%`
                      : `${quizSize(t.questionCount, settings)} ta savol`}
                </span>
              </span>
              {state === 'open' && <span className="node-cta">Boshlash</span>}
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
              <span className="chip ok">
                <Icon name="check" size={15} /> {sel.progress.bestScore}%
              </span>
            )}
          </div>
          {sel.isOpen ? (
            <>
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
                <Icon name={sel.progress ? 'refresh' : 'play'} size={18} /> {sel.progress ? 'Qayta ishlash' : 'Testni boshlash'}
              </button>
            </>
          ) : (
            <div className="locked-note">
              <Icon name="lock" size={20} />
              <p>Bu mavzu sizga hali ochilmagan. Ustozingiz ruxsat berganda bot orqali xabar keladi.</p>
            </div>
          )}
        </Sheet>
      )}
    </div>
  );
}
