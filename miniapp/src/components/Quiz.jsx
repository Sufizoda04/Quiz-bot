import { useEffect, useRef, useState } from 'react';
import { api, haptic, hadithLabel, tg } from '../api.js';

const LETTERS = ['A', 'B', 'C', 'D'];
const RADIUS = 26;
const CIRC = 2 * Math.PI * RADIUS;

export default function Quiz({ session, onFinish }) {
  const { questions, feedbackDelayMs, tokensWillBeAwarded, tokensPerCorrect, hadith } = session;
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState(null);
  const [feedback, setFeedback] = useState(null);
  const [remaining, setRemaining] = useState(questions[0].timeLimit);
  const [earned, setEarned] = useState(0);
  const [error, setError] = useState('');
  const [finishing, setFinishing] = useState(false);

  const lockRef = useRef(false);
  const timerRef = useRef(null);
  const pendingRef = useRef(null);
  const q = questions[index];

  useEffect(() => {
    try {
      tg?.disableVerticalSwipes?.();
      tg?.enableClosingConfirmation?.();
    } catch {
      // eski versiya
    }
    return () => {
      try {
        tg?.enableVerticalSwipes?.();
        tg?.disableClosingConfirmation?.();
      } catch {
        // eski versiya
      }
    };
  }, []);

  const finish = async () => {
    setFinishing(true);
    setError('');
    try {
      const r = await api('/quiz/finish', { method: 'POST', body: { sessionId: session.sessionId } });
      haptic('success');
      onFinish(r);
    } catch (e) {
      setError(e.message);
      setFinishing(false);
    }
  };

  const send = async (answer) => {
    setError('');
    try {
      const r = await api('/quiz/answer', {
        method: 'POST',
        body: { sessionId: session.sessionId, questionId: q.id, answer },
      });
      setFeedback(r);
      if (r.status === 'correct') {
        haptic('success');
        setEarned((e) => e + r.tokens);
      } else if (r.status === 'wrong') haptic('error');
      else haptic('warning');

      setTimeout(() => {
        if (r.isLast) finish();
        else setIndex((i) => i + 1);
      }, feedbackDelayMs);
    } catch (e) {
      setError(e.message);
    }
  };

  const submit = (answer) => {
    if (lockRef.current) return;
    lockRef.current = true;
    clearInterval(timerRef.current);
    setSelected(answer);
    pendingRef.current = answer;
    send(answer);
  };

  useEffect(() => {
    lockRef.current = false;
    setSelected(null);
    setFeedback(null);
    const limit = q.timeLimit;
    const startedAt = Date.now();
    setRemaining(limit);
    timerRef.current = setInterval(() => {
      const left = limit - (Date.now() - startedAt) / 1000;
      if (left <= 0) {
        clearInterval(timerRef.current);
        setRemaining(0);
        submit(null);
      } else {
        setRemaining(left);
      }
    }, 100);
    return () => clearInterval(timerRef.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index]);

  const seconds = Math.ceil(remaining);
  const danger = seconds <= 5;
  const progress = remaining / q.timeLimit;

  const optionClass = (letter) => {
    if (!feedback) return selected === letter ? 'option chosen' : 'option';
    if (letter === feedback.correctAnswer) return 'option correct';
    if (letter === selected && feedback.status === 'wrong') return 'option wrong';
    return 'option faded';
  };

  if (finishing && !error) {
    return (
      <div className="center-screen">
        <div className="spinner" />
        <p className="muted">Natija hisoblanmoqda...</p>
      </div>
    );
  }

  return (
    <div className="quiz">
      <div className="quiz-top">
        <span className="muted small">{hadithLabel(hadith.number)}</span>
        <span className="token-badge small-badge">🪙 +{earned}</span>
      </div>
      <div className="progress">
        <div className="progress-bar" style={{ width: `${(index / questions.length) * 100}%` }} />
      </div>
      <div className="quiz-meta">
        <span className="muted">
          Savol <b>{index + 1}</b> / {questions.length}
        </span>
        <div className={danger ? 'timer danger' : 'timer'}>
          <svg viewBox="0 0 64 64">
            <circle cx="32" cy="32" r={RADIUS} className="timer-bg" />
            <circle
              cx="32"
              cy="32"
              r={RADIUS}
              className="timer-fg"
              strokeDasharray={CIRC}
              strokeDashoffset={CIRC * (1 - (feedback ? 0 : progress))}
            />
          </svg>
          <span>{feedback ? '•' : seconds}</span>
        </div>
      </div>

      <div className="question-card" key={q.id}>
        <p className="question-text">{q.text}</p>
      </div>

      <div className="options">
        {LETTERS.map((letter) => (
          <button
            key={letter}
            className={optionClass(letter)}
            disabled={Boolean(feedback) || selected !== null}
            onClick={() => {
              haptic('light');
              submit(letter);
            }}
          >
            <span className="option-letter">{letter}</span>
            <span className="option-text">{q.options[letter]}</span>
          </button>
        ))}
      </div>

      <div className="feedback-area">
        {feedback?.status === 'correct' && (
          <div className="feedback ok">
            {feedback.tokens > 0 ? `🎉 +${feedback.tokens} Token!` : "✅ To'g'ri!"}
          </div>
        )}
        {feedback?.status === 'wrong' && <div className="feedback bad">❌ Xato javob</div>}
        {feedback?.status === 'pass' && <div className="feedback pass">⏰ Vaqt tugadi — Pass!</div>}
        {!feedback && !tokensWillBeAwarded && (
          <p className="muted small center">Qayta ishlash — bu safar token berilmaydi</p>
        )}
        {!feedback && tokensWillBeAwarded && (
          <p className="muted small center">Har bir to'g'ri javob +{tokensPerCorrect} token</p>
        )}
      </div>

      {error && (
        <div className="error-box">
          <p>{error}</p>
          <button
            className="btn btn-primary"
            onClick={() => (feedback?.isLast ? finish() : send(pendingRef.current))}
          >
            Qayta urinish
          </button>
        </div>
      )}
    </div>
  );
}
