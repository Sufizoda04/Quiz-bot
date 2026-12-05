import { useEffect, useRef, useState } from 'react';
import Icon from './Icon.jsx';
import Ring from './Ring.jsx';
import Coin from './Coin.jsx';
import CourseCover from './CourseCover.jsx';
import { api, haptic, tg } from '../api.js';

const LETTERS = ['A', 'B', 'C', 'D'];

export default function Quiz({ session, onFinish }) {
  const { questions, feedbackDelayMs, tokensWillBeAwarded, tokensPerCorrect, topic, course } = session;
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState(null);
  const [feedback, setFeedback] = useState(null);
  const [statuses, setStatuses] = useState([]);
  const [remaining, setRemaining] = useState(questions[0].timeLimit);
  const [earned, setEarned] = useState(0);
  const [burst, setBurst] = useState(0);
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
      setStatuses((prev) => {
        const copy = [...prev];
        copy[index] = r.status;
        return copy;
      });
      if (r.status === 'correct') {
        haptic('success');
        if (r.tokens) {
          setEarned((e) => e + r.tokens);
          setBurst((b) => b + 1);
        }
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
  const timerColor = seconds <= 5 ? 'var(--bad)' : seconds <= 8 ? 'var(--gold)' : 'var(--brand)';

  const optionClass = (letter) => {
    if (!feedback) return selected === letter ? 'option chosen' : 'option';
    if (letter === feedback.correctAnswer) return 'option correct';
    if (letter === selected && feedback.status === 'wrong') return 'option wrong';
    return 'option faded';
  };

  const segClass = (i) => {
    if (statuses[i]) return statuses[i];
    return i === index ? 'current' : '';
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
      <header className="quiz-head">
        <CourseCover course={course} size={40} />
        <div className="grow">
          <p className="xs muted ellipsis">{course.title}</p>
          <h3 className="ellipsis">
            {topic.label}: {topic.title}
          </h3>
        </div>
        <div className={burst ? 'coin-pill light bump' : 'coin-pill light'} key={burst}>
          <Coin size={20} />
          <b className="num">+{earned}</b>
        </div>
      </header>

      <div className="segments">
        {questions.map((item, i) => (
          <i key={item.id} className={segClass(i)} />
        ))}
      </div>

      <div className="q-meta">
        <span className="q-count">
          Savol <b className="num">{index + 1}</b> <span className="muted">/ {questions.length}</span>
        </span>
        <Ring
          value={feedback ? 1 : remaining / q.timeLimit}
          size={60}
          stroke={6}
          color={feedback ? 'var(--line-strong)' : timerColor}
          className={!feedback && seconds <= 5 ? 'danger' : ''}
        >
          {feedback ? (
            <Icon name={feedback.status === 'correct' ? 'check' : feedback.status === 'wrong' ? 'x' : 'clock'} size={22} strokeWidth={2.6} />
          ) : (
            <b className="num timer-num" style={{ color: timerColor }}>
              {seconds}
            </b>
          )}
        </Ring>
      </div>

      <div className="q-card" key={q.id}>
        <div className="pattern pattern-brand" />
        <p className="q-text">{q.text}</p>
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
            <span className="opt-letter">{letter}</span>
            <span className="opt-text">{q.options[letter]}</span>
            {feedback && letter === feedback.correctAnswer && (
              <Icon name="check" size={20} strokeWidth={3} className="opt-icon" />
            )}
            {feedback && letter === selected && feedback.status === 'wrong' && (
              <Icon name="x" size={20} strokeWidth={3} className="opt-icon" />
            )}
          </button>
        ))}
      </div>

      <div className="fb-area">
        {feedback?.status === 'correct' && (
          <div className="fb correct">
            <Icon name="checkCircle" size={19} strokeWidth={2.4} />
            {feedback.tokens > 0 ? (
              <>
                To'g'ri! <span className="fb-coin">+{feedback.tokens}</span> <Coin size={18} />
              </>
            ) : (
              "To'g'ri javob!"
            )}
          </div>
        )}
        {feedback?.status === 'wrong' && (
          <div className="fb wrong">
            <Icon name="xCircle" size={19} strokeWidth={2.4} /> Xato javob
          </div>
        )}
        {feedback?.status === 'pass' && (
          <div className="fb pass">
            <Icon name="hourglass" size={19} strokeWidth={2.2} /> Vaqt tugadi — Pass
          </div>
        )}
        {!feedback && (
          <p className="muted xs center">
            {tokensWillBeAwarded
              ? `Har bir to'g'ri javob +${tokensPerCorrect} token`
              : 'Qayta ishlash — bu safar token berilmaydi'}
          </p>
        )}
      </div>

      {burst > 0 && feedback?.status === 'correct' && (
        <span key={`b${burst}`} className="float-plus">
          +{tokensPerCorrect}
        </span>
      )}

      {error && (
        <div className="error-box">
          <p>{error}</p>
          <button className="btn btn-primary" onClick={() => (feedback?.isLast ? finish() : send(pendingRef.current))}>
            Qayta urinish
          </button>
        </div>
      )}
    </div>
  );
}
