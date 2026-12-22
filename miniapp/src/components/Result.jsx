import { useEffect, useState } from 'react';
import Icon from './Icon.jsx';
import Ring from './Ring.jsx';
import Sheet from './Sheet.jsx';
import Confetti from './Confetti.jsx';
import Coin from './Coin.jsx';
import AnswerList from './AnswerList.jsx';
import { api, resultLabel, tg } from '../api.js';
import { useCountUp } from '../levels.js';
import { starPath } from '../shapes.js';

const ROSETTE = [118, 96].map((r) => starPath(120, 120, r));

const AUTO_CLOSE_SEC = 12;

// Testdan o'tdimi: o'tgan bo'lsa — keyingi mavzu, o'tmagan bo'lsa — qayta topshirish
function PassCard({ r, busy, onNext, onRetry }) {
  if (r.passed) {
    return (
      <section className="card pass-card ok">
        <span className="pass-icon">
          <Icon name={r.next ? 'unlock' : 'trophy'} size={22} strokeWidth={2.2} />
        </span>
        <div className="grow">
          <p className="pass-label">{r.next ? 'Keyingi mavzu ochildi' : "Darslik oxirigacha o'tildi"}</p>
          <p className="pass-title">
            {r.next ? `${r.next.label}: ${r.next.title}` : 'Bu darslikning oxirgi mavzusi edi. Alloh ilmingizni ziyoda qilsin!'}
          </p>
        </div>
        {r.next && (
          <button className="btn btn-gold btn-lg btn-block" onClick={onNext} disabled={busy}>
            <Icon name="play" size={18} /> Keyingi mavzuni boshlash
          </button>
        )}
      </section>
    );
  }
  // Foiz yaxlitlanadi, shuning uchun chegara yarim foizdan hisoblanadi
  const needed = Math.ceil(((r.passPercent - 0.5) * r.totalQuestions) / 100);
  return (
    <section className="card pass-card">
      <span className="pass-icon">
        <Icon name="lock" size={21} strokeWidth={2.2} />
      </span>
      <div className="grow">
        <p className="pass-label">
          {r.next && !r.next.isOpen ? `Keyingi mavzu ${r.passPercent}% dan ochiladi` : `O'tish uchun ${r.passPercent}% kerak`}
        </p>
        <p className="pass-title">
          {r.totalQuestions} ta savoldan kamida {needed} tasiga to'g'ri javob bering. Xohlagancha qayta topshirishingiz mumkin.
        </p>
      </div>
      <button className="btn btn-primary btn-lg btn-block" onClick={onRetry} disabled={busy}>
        <Icon name="refresh" size={18} /> Qayta topshirish
      </button>
    </section>
  );
}

export default function Result({ result: r, busy, onHome, onRating, onRetry, onCourse, onNext }) {
  const inTelegram = Boolean(tg?.initData);
  const [left, setLeft] = useState(inTelegram ? AUTO_CLOSE_SEC : null);
  const [answers, setAnswers] = useState(null);
  const [loadingAnswers, setLoadingAnswers] = useState(false);
  const score = useCountUp(r.score, 1100);
  const great = r.passed;

  useEffect(() => {
    if (left === null) return undefined;
    if (left <= 0) {
      tg.close();
      return undefined;
    }
    const t = setTimeout(() => setLeft(left - 1), 1000);
    return () => clearTimeout(t);
  }, [left]);

  const stay = (fn) => () => {
    setLeft(null);
    if (fn) fn();
  };

  const showAnswers = async () => {
    setLeft(null);
    setLoadingAnswers(true);
    try {
      const d = await api(`/history/${r.resultId}`);
      setAnswers(d.result.answers);
    } catch {
      setAnswers([]);
    } finally {
      setLoadingAnswers(false);
    }
  };

  const title = great ? 'Barakalla!' : r.score >= 70 ? 'Oz qoldi!' : r.score >= 40 ? 'Yaxshi harakat!' : 'Mashqni davom ettiring';
  const subtitle = great
    ? 'Ajoyib — bilimingiz mustahkam'
    : r.score >= 40
      ? "Yana bir oz takrorlasangiz, albatta o'tasiz"
      : "Mavzuni qayta o'qib, yana urinib ko'ring";
  const color = great ? 'var(--ok)' : r.score >= 40 ? 'var(--gold)' : 'var(--bad)';

  return (
    <div className="result">
      <Confetti run={great} />
      <div className="result-top">
        <p className="xs muted">{r.courseTitle}</p>
        <h1>{title}</h1>
        <p className="result-sub">{subtitle}</p>
        <p className="t2 small">
          {resultLabel(r)}: {r.topicTitle}
        </p>
      </div>

      <div className={great ? 'score-wrap great' : 'score-wrap'}>
        <svg className="score-rosette" viewBox="0 0 240 240" aria-hidden="true">
          {ROSETTE.map((d) => (
            <path key={d} d={d} />
          ))}
        </svg>
        <Ring value={r.score / 100} size={176} stroke={14} color={color} className="score-ring">
          <b className="big-score num">{score}%</b>
          <span className="muted small">
            {r.correctCount} / {r.totalQuestions} to'g'ri
          </span>
        </Ring>
      </div>

      <div className="stat-chips">
        <span className="chip ok">
          <Icon name="check" size={15} strokeWidth={2.6} /> {r.correctCount} to'g'ri
        </span>
        <span className="chip bad">
          <Icon name="x" size={15} strokeWidth={2.6} /> {r.wrongCount} xato
        </span>
        <span className="chip pass">
          <Icon name="clock" size={15} strokeWidth={2.4} /> {r.passCount} pass
        </span>
      </div>

      <PassCard r={r} busy={busy} onNext={stay(onNext)} onRetry={stay(onRetry)} />

      <div className="card earn-card">
        <div>
          <span className="muted xs">Ushbu testda</span>
          <b className="num gold-text earn-coin">
            +{r.tokensEarned} <Coin size={18} />
          </b>
        </div>
        <div>
          <span className="muted xs">Jami token</span>
          <b className="num">{r.totalTokens}</b>
        </div>
        <div>
          <span className="muted xs">Reyting</span>
          <b className="num">{r.rank ? `#${r.rank}` : '—'}</b>
        </div>
      </div>
      {!r.isFirstAttempt && r.tokensEarned === 0 && (
        <p className="muted small center">Bu mavzu qayta ishlandi — token faqat birinchi urinishda beriladi.</p>
      )}
      <p className="muted xs center sent-note">
        <Icon name="send" size={14} /> Natijangiz botga, reytingga va ustoz paneliga yuborildi
      </p>

      <div className="result-actions">
        <button className="btn btn-light btn-block" onClick={showAnswers} disabled={loadingAnswers}>
          <Icon name="eye" size={18} /> {loadingAnswers ? 'Yuklanmoqda...' : "Javoblarni ko'rish"}
        </button>
        <div className="row-buttons">
          <button className="btn btn-light" onClick={stay(onHome)}>
            <Icon name="home" size={18} /> Bosh sahifa
          </button>
          <button className="btn btn-light" onClick={stay(onCourse || onRating)}>
            <Icon name={onCourse ? 'book' : 'trophy'} size={18} /> {onCourse ? 'Darslik' : 'Reyting'}
          </button>
          {r.passed && (
            <button className="btn btn-light" onClick={stay(onRetry)} disabled={busy}>
              <Icon name="refresh" size={18} /> Qayta
            </button>
          )}
        </div>
        {inTelegram && left !== null && (
          <p className="close-note">
            Ilova {left} soniyadan so'ng yopiladi ·{' '}
            <button className="link" onClick={stay()}>
              Qolish
            </button>
          </p>
        )}
      </div>

      {answers && (
        <Sheet onClose={() => setAnswers(null)}>
          <h2>Javoblar</h2>
          <AnswerList answers={answers} />
        </Sheet>
      )}
    </div>
  );
}
