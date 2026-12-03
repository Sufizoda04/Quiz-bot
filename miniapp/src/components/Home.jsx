import { useState } from 'react';
import Sheet from './Sheet.jsx';
import { hadithLabel } from '../api.js';

function nextHadith(hadiths) {
  const open = hadiths.filter((h) => h.isOpen && h.questionCount > 0);
  return open.find((h) => !h.progress) || null;
}

export default function Home({ me, hadiths, board, onStart, onTab, showToast }) {
  const [story, setStory] = useState(null); // 'rules' | hadith
  const { student, settings } = me;
  const open = hadiths.filter((h) => h.isOpen);
  const next = nextHadith(hadiths);
  const leader = board?.leaderboard?.[0];
  const doneCount = hadiths.filter((h) => h.progress).length;

  const startMain = () => {
    if (next) onStart(next);
    else if (open.length) {
      showToast("Barcha ochiq testlarni ishlagansiz! Qayta ishlash uchun hadisni tanlang");
      onTab('tests');
    } else showToast('Ustoz hali birorta testni ochmagan');
  };

  return (
    <>
      <header className="home-header">
        <div>
          <p className="muted small">Assalomu alaykum 👋</p>
          <h2>{student.firstName || student.name}</h2>
        </div>
        <div className="token-badge">🪙 {student.totalTokens} token</div>
      </header>
      <p className="welcome muted">«{settings.bookTitle}» bo'yicha bilimingizni sinang.</p>

      <div className="stories">
        <button className="story" onClick={() => setStory('rules')}>
          <span className="story-ring rules">📜</span>
          <span className="story-label">Qoidalar</span>
        </button>
        {open.map((h) => (
          <button key={h.id} className="story" onClick={() => setStory(h)}>
            <span className={h.progress ? 'story-ring seen' : 'story-ring'}>
              {h.number === 0 ? '📖' : h.number}
            </span>
            <span className="story-label">{hadithLabel(h.number)}</span>
          </button>
        ))}
      </div>

      <section className="hero">
        <div className="hero-emoji">📚</div>
        {next ? (
          <>
            <p className="muted small">Navbatdagi test</p>
            <h3>{hadithLabel(next.number)}: {next.title}</h3>
            <p className="muted small">{next.questionCount} ta savol · har biriga {settings.timeLimit} soniya</p>
          </>
        ) : (
          <>
            <h3>{open.length ? 'Ochiq testlarning hammasini ishlagansiz 🎉' : 'Testlar tez orada ochiladi'}</h3>
            <p className="muted small">
              {open.length ? 'Yangi hadis ochilishini kuting yoki qayta ishlang' : 'Ustoz hadisni o\'tgach, uning testi ochiladi'}
            </p>
          </>
        )}
        <button className="btn btn-primary btn-xl" onClick={startMain}>
          Testni boshlash
        </button>
        <p className="muted small">Ishlangan: {doneCount} / {open.length} ochiq hadis</p>
      </section>

      <section className="card rating-preview" onClick={() => onTab('rating')}>
        <div className="card-title">
          <span>🏆 Reyting</span>
          <span className="link">Barchasi ›</span>
        </div>
        <div className="preview-row">
          <span className="medal">🥇</span>
          <span className="grow">{leader ? leader.name : 'Hali hech kim yo\'q'}</span>
          {leader && <b>{leader.totalTokens} 🪙</b>}
        </div>
        <div className="preview-row me">
          <span className="medal">👤</span>
          <span className="grow">Sizning o'rningiz</span>
          <b>{student.rank ? `${student.rank}-o'rin` : 'Test ishlamagansiz'}</b>
        </div>
      </section>

      {story === 'rules' && (
        <Sheet onClose={() => setStory(null)}>
          <h3>📜 Qoidalar</h3>
          <ul className="rules">
            <li>⏱ Har bir savolga <b>{settings.timeLimit} soniya</b> beriladi.</li>
            <li>✅ To'g'ri javob — <b>+{settings.tokensPerCorrect} token</b>.</li>
            <li>❌ Xato javob — 0 token.</li>
            <li>⏭ Vaqt tugasa — savol avtomatik <b>Pass</b> bo'ladi (0 token).</li>
            <li>🔓 Ustoz hadisni o'tgach, uning testi ochiladi.</li>
            {settings.tokensOnlyFirstAttempt && <li>🔁 Token faqat har bir hadisni <b>birinchi</b> ishlaganda beriladi.</li>}
            <li>🏆 Reyting umumiy tokenlar bo'yicha tuziladi.</li>
          </ul>
          <button className="btn btn-primary btn-block" onClick={() => setStory(null)}>Tushunarli</button>
        </Sheet>
      )}
      {story && story !== 'rules' && (
        <Sheet onClose={() => setStory(null)}>
          <p className="muted small">{hadithLabel(story.number)}</p>
          <h3>{story.title}</h3>
          <p className="muted">{story.questionCount} ta savol · har biriga {settings.timeLimit} soniya</p>
          {story.progress && (
            <p className="pill-ok">✓ Ishlangan · eng yaxshi natija {story.progress.bestScore}%</p>
          )}
          <button
            className="btn btn-primary btn-block"
            onClick={() => {
              const h = story;
              setStory(null);
              onStart(h);
            }}
          >
            {story.progress ? 'Qayta ishlash' : 'Testni boshlash'}
          </button>
        </Sheet>
      )}
    </>
  );
}
