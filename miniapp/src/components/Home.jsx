import { useState } from 'react';
import Icon from './Icon.jsx';
import Sheet from './Sheet.jsx';
import { initials, minutesFor } from '../api.js';
import { levelOf } from '../levels.js';

export function CourseCard({ c, onClick, large = false }) {
  const pct = c.topicCount ? c.doneCount / c.topicCount : 0;
  return (
    <button className={large ? 'course-card large' : 'course-card'} onClick={onClick}>
      <span className="course-emoji">{c.emoji}</span>
      <span className="grow">
        <span className="course-title">{c.title}</span>
        {large && c.description && <span className="course-desc">{c.description}</span>}
        <span className="course-meta">
          {c.openCount} ta ochiq · {c.doneCount}/{c.topicCount} ishlangan
        </span>
        <span className="bar">
          <i style={{ width: `${pct * 100}%` }} />
        </span>
      </span>
      <Icon name="right" size={20} className="chev" />
    </button>
  );
}

export default function Home({ me, courses, board, onStart, onOpenCourse, onTab }) {
  const [rules, setRules] = useState(false);
  const s = me.student;
  const st = me.settings;
  const { level, next, progress } = levelOf(s.totalTokens);
  const cont = courses.find((c) => c.next);
  const top = (board && board.leaderboard ? board.leaderboard : []).slice(0, 3);
  const myRank = board && board.me;

  return (
    <>
      <header className="hero">
        <div className="pattern" />
        <div className="hero-top">
          <div className="brand-mark">
            <span className="brand-dot" />
            {st.appName}
          </div>
          <div className="coin-pill">
            <span className="coin">★</span>
            <b className="num">{s.totalTokens}</b>
          </div>
        </div>
        <p className="hello">Assalomu alaykum,</p>
        <h1 className="hero-name">{s.firstName || s.name} 👋</h1>
        <div className="level-row">
          <span className="level-chip">
            {level.emoji} {level.name}
          </span>
          <div className="level-bar">
            <i style={{ width: `${progress * 100}%` }} />
          </div>
          <span className="level-next num">{next ? `${s.totalTokens}/${next.min}` : 'MAX'}</span>
        </div>
        <div className="hero-stats">
          <div>
            <b className="num">{s.rank ? `#${s.rank}` : '—'}</b>
            <span>Reyting</span>
          </div>
          <div>
            <b className="num">{s.streak || 0} 🔥</b>
            <span>Kun ketma-ket</span>
          </div>
          <div>
            <b className="num">{s.attempts}</b>
            <span>Testlar</span>
          </div>
        </div>
      </header>

      {cont ? (
        <section className="card continue">
          <div className="continue-top">
            <span className="badge-gold">
              <Icon name="sparkles" size={14} /> Navbatdagi mavzu
            </span>
            <span className="muted xs ellipsis">
              {cont.emoji} {cont.title}
            </span>
          </div>
          <h2 className="continue-title">
            {cont.next.label}: {cont.next.title}
          </h2>
          <p className="muted small">
            {cont.next.questionCount} ta savol · ~{minutesFor(cont.next.questionCount, st.timeLimit)} daqiqa
          </p>
          <button className="btn btn-gold btn-lg btn-block" onClick={() => onStart(cont.next.id)}>
            <Icon name="play" size={18} /> Testni boshlash
          </button>
        </section>
      ) : (
        <section className="card continue empty">
          <div className="empty-icon">
            <Icon name="bell" size={26} />
          </div>
          <div>
            <h3>Yangi mavzu kutilmoqda</h3>
            <p className="muted small">
              Ustozingiz sizga yangi mavzu ochganda bot orqali xabar keladi. Ochiq mavzularni qayta ishlashingiz mumkin.
            </p>
          </div>
        </section>
      )}

      <div className="section-head">
        <h3>Darsliklar</h3>
        <button className="link" onClick={() => onTab('courses')}>
          Barchasi
        </button>
      </div>
      {courses.length ? (
        courses.map((c) => <CourseCard key={c.id} c={c} onClick={() => onOpenCourse(c.id)} />)
      ) : (
        <p className="muted center small">Hozircha darsliklar yo'q</p>
      )}

      <div className="section-head">
        <h3>Reyting</h3>
        <button className="link" onClick={() => onTab('rating')}>
          Barchasi
        </button>
      </div>
      <section className="card mini-board" onClick={() => onTab('rating')}>
        {top.length ? (
          top.map((r, i) => (
            <div key={r.id} className={r.isMe ? 'mb-row me' : 'mb-row'}>
              <span className={`medal m${i + 1}`}>{i + 1}</span>
              <span className="mb-avatar">{initials(r.name)}</span>
              <span className="grow ellipsis">
                {r.name}
                {r.isMe && <em> (siz)</em>}
              </span>
              <b className="num">{r.totalTokens}</b>
              <span className="coin sm">★</span>
            </div>
          ))
        ) : (
          <p className="muted small">Hali hech kim test ishlamagan. Birinchi bo'ling!</p>
        )}
        {myRank && myRank.rank > 3 && (
          <div className="mb-row me">
            <span className="medal">{myRank.rank}</span>
            <span className="mb-avatar">{initials(myRank.name)}</span>
            <span className="grow ellipsis">
              {myRank.name} <em>(siz)</em>
            </span>
            <b className="num">{myRank.totalTokens}</b>
            <span className="coin sm">★</span>
          </div>
        )}
      </section>

      <button className="rules-link" onClick={() => setRules(true)}>
        <Icon name="info" size={18} /> Qoidalar va token tizimi
      </button>

      {rules && (
        <Sheet onClose={() => setRules(false)}>
          <h2>Qoidalar</h2>
          <ul className="rules">
            <li>
              <Icon name="clock" size={18} /> Har bir savolga <b>{st.timeLimit} soniya</b> beriladi.
            </li>
            <li>
              <Icon name="check" size={18} /> To'g'ri javob — <b>+{st.tokensPerCorrect} token</b>.
            </li>
            <li>
              <Icon name="x" size={18} /> Xato javob — 0 token.
            </li>
            <li>
              <Icon name="skip" size={18} /> Vaqt tugasa — savol avtomatik <b>Pass</b> bo'ladi.
            </li>
            <li>
              <Icon name="lock" size={18} /> Mavzular ustoz sizga ruxsat bergach ochiladi.
            </li>
            {st.tokensOnlyFirstAttempt && (
              <li>
                <Icon name="refresh" size={18} /> Token har bir mavzuni <b>birinchi</b> ishlaganda beriladi.
              </li>
            )}
            <li>
              <Icon name="trophy" size={18} /> Reyting umumiy tokenlar bo'yicha tuziladi.
            </li>
          </ul>
          <button className="btn btn-primary btn-block" onClick={() => setRules(false)}>
            Tushunarli
          </button>
        </Sheet>
      )}
    </>
  );
}
