import { useEffect, useState } from 'react';
import { hadithLabel, tg } from '../api.js';

const AUTO_CLOSE_SEC = 8;

export default function Result({ result: r, onHome, onRating, onRetry }) {
  const inTelegram = Boolean(tg?.initData);
  const [left, setLeft] = useState(inTelegram ? AUTO_CLOSE_SEC : null);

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
    fn();
  };

  const emoji = r.score >= 80 ? '🏆' : r.score >= 50 ? '👏' : '📖';

  return (
    <div className="result">
      <div className="result-emoji">{emoji}</div>
      <h2>Test yakunlandi!</h2>
      <p className="muted">
        {hadithLabel(r.hadithNumber)}: {r.hadithTitle}
      </p>

      <div className="score-circle">
        <b>{r.score}%</b>
        <span className="muted small">{r.correctCount} / {r.totalQuestions}</span>
      </div>

      <div className="stats-grid">
        <div className="stat ok"><b>{r.correctCount}</b><span>✅ To'g'ri</span></div>
        <div className="stat bad"><b>{r.wrongCount}</b><span>❌ Xato</span></div>
        <div className="stat"><b>{r.passCount}</b><span>⏭ Pass</span></div>
      </div>

      <div className="earned">
        <div>
          <span className="muted small">Ushbu testda</span>
          <b>+{r.tokensEarned} 🪙</b>
        </div>
        <div>
          <span className="muted small">Umumiy balans</span>
          <b>{r.totalTokens} 🪙</b>
        </div>
        <div>
          <span className="muted small">Reyting</span>
          <b>{r.rank ? `${r.rank}-o'rin` : '—'}</b>
        </div>
      </div>
      {!r.isFirstAttempt && r.tokensEarned === 0 && (
        <p className="muted small center">Bu hadis qayta ishlandi — token faqat birinchi urinishda beriladi.</p>
      )}

      <p className="muted small center">✉️ Natijangiz botga, reytingga va ustoz paneliga yuborildi.</p>

      {left !== null && (
        <p className="close-note">Mini App {left} soniyadan so'ng yopiladi...</p>
      )}

      <div className="result-actions">
        {inTelegram && (
          <button className="btn btn-primary btn-block" onClick={() => tg.close()}>Yopish</button>
        )}
        <div className="row-buttons">
          <button className="btn btn-light" onClick={stay(onHome)}>🏠 Bosh sahifa</button>
          <button className="btn btn-light" onClick={stay(onRating)}>🏆 Reyting</button>
          <button className="btn btn-light" onClick={stay(onRetry)}>🔁 Qayta</button>
        </div>
      </div>
    </div>
  );
}
