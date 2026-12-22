import { useState } from 'react';
import Icon from './Icon.jsx';
import Sheet from './Sheet.jsx';
import Avatar from './Avatar.jsx';
import Coin from './Coin.jsx';
import LevelBadge from './LevelBadge.jsx';
import CourseCover from './CourseCover.jsx';
import Emblem from './Emblem.jsx';
import HeroArt from './HeroArt.jsx';
import RankMark from './RankMark.jsx';
import { avatarLg, minutesFor, quizSize, tgPhoto } from '../api.js';
import { levelOf, useCountUp } from '../levels.js';
import { dailyQuote } from '../quotes.js';

export function CourseCard({ c, onClick, large = false }) {
  const pct = c.topicCount ? Math.round((c.doneCount / c.topicCount) * 100) : 0;
  return (
    <button className={large ? 'course-card large' : 'course-card'} onClick={onClick}>
      <CourseCover course={c} size={large ? 62 : 56} />
      <span className="grow">
        <span className="course-title">{c.title}</span>
        {large && c.description && <span className="course-desc">{c.description}</span>}
        <span className="course-meta">
          <span>
            <Icon name="layers" size={13} /> {c.topicCount} mavzu
          </span>
          <span>
            <Icon name="lock" size={13} /> {c.openCount} ochiq
          </span>
          <span>
            <Icon name="checkCircle" size={13} /> {c.doneCount} o'tilgan
          </span>
        </span>
        <span className="progress-line">
          <span className="bar">
            <i style={{ width: `${pct}%` }} />
          </span>
          <b className="num">{pct}%</b>
        </span>
      </span>
      <Icon name="right" size={20} className="chev" />
    </button>
  );
}

export function LevelCard({ tokens, compact = false }) {
  const { level, next, progress, index } = levelOf(tokens);
  return (
    <div className={compact ? 'level-card compact' : 'level-card'}>
      <LevelBadge index={index} size={compact ? 40 : 46} />
      <div className="grow">
        <div className="lc-head">
          <b>{level.name}</b>
          <span className="num">{next ? `${tokens} / ${next.min}` : `${tokens}`}</span>
        </div>
        <div className="level-bar">
          <i style={{ width: `${progress * 100}%` }} />
        </div>
        <p className="lc-note">
          {next ? `«${next.name}» darajasigacha yana ${next.min - tokens} token` : 'Eng yuqori darajaga erishdingiz'}
        </p>
      </div>
    </div>
  );
}

function HeroStat({ icon, value, label }) {
  return (
    <div className="hero-stat">
      <Icon name={icon} size={17} strokeWidth={2.1} />
      <b className="num">{value}</b>
      <span>{label}</span>
    </div>
  );
}

export default function Home({ me, courses, board, onStart, onOpenCourse, onTab }) {
  const [rules, setRules] = useState(false);
  const s = me.student;
  const st = me.settings;
  const tokens = useCountUp(s.totalTokens, 900);
  const cont = courses.find((c) => c.next);
  const top = (board && board.leaderboard ? board.leaderboard : []).slice(0, 3);
  const myRank = board && board.me;
  const quote = dailyQuote();
  const qn = cont ? quizSize(cont.next.questionCount, st) : 0;
  const retry = Boolean(cont) && cont.next.bestScore !== null; // ishlangan, lekin foiz yetmagan

  return (
    <>
      <header className="hero">
        <HeroArt />
        <div className="hero-top">
          <Avatar srcs={[tgPhoto(), avatarLg(s.avatar)]} name={s.name} size={54} className="ring-gold" />
          <div className="grow">
            <p className="hello">Assalomu alaykum</p>
            <h1 className="hero-name ellipsis">{s.firstName || s.name}</h1>
          </div>
          <div className="coin-pill">
            <Coin size={22} />
            <b className="num">{tokens}</b>
          </div>
        </div>

        <LevelCard tokens={s.totalTokens} />

        <div className="hero-stats">
          <HeroStat icon="trophy" value={s.rank ? `#${s.rank}` : '—'} label="Reyting" />
          <HeroStat icon="flame" value={s.streak || 0} label="Kun ketma-ket" />
          <HeroStat icon="checkCircle" value={s.attempts} label="Testlar" />
        </div>
      </header>

      {cont ? (
        <section className="card continue">
          <span className="eyebrow gold">
            <Icon name={retry ? 'refresh' : 'sparkles'} size={14} /> {retry ? 'Qayta topshiring' : 'Navbatdagi mavzu'}
          </span>
          <div className="continue-main">
            <CourseCover course={cont} size={58} />
            <div className="grow">
              <p className="xs muted ellipsis">{cont.title}</p>
              <h2 className="continue-title">
                {cont.next.label}: {cont.next.title}
              </h2>
            </div>
          </div>
          <div className="meta-row">
            <span>
              <Icon name="list" size={15} /> {qn} ta savol
            </span>
            <span>
              <Icon name="clock" size={15} /> ~{minutesFor(qn, st.timeLimit)} daqiqa
            </span>
            {retry ? (
              <span>
                <Icon name="target" size={15} /> Natija: {cont.next.bestScore}% · {st.passPercent}% kerak
              </span>
            ) : (
              <span>
                <Coin size={15} /> {qn * st.tokensPerCorrect} gacha
              </span>
            )}
          </div>
          <button className="btn btn-gold btn-lg btn-block" onClick={() => onStart(cont.next.id)}>
            <Icon name={retry ? 'refresh' : 'play'} size={18} /> {retry ? 'Qayta topshirish' : 'Testni boshlash'}
          </button>
        </section>
      ) : (
        <section className="card continue waiting">
          <Emblem icon="hourglass" tone="gold" size={62} />
          <div className="grow">
            <h3>Yangi mavzu kutilmoqda</h3>
            <p className="muted small">
              Ustozingiz yangi mavzu ochganda bot orqali xabar keladi. Ochiq mavzularni qayta ishlashingiz mumkin.
            </p>
          </div>
        </section>
      )}

      <section className="quote-card">
        <div className="pattern pattern-brand" />
        <span className="eyebrow">
          <Icon name="bookOpen" size={14} /> Kun hikmati
        </span>
        <p className="quote-text">{quote.text}</p>
        <p className="quote-src">Rasululloh (s.a.v.) · {quote.source}</p>
      </section>

      <div className="section-head">
        <h3>Darsliklar</h3>
        <button className="link" onClick={() => onTab('courses')}>
          Barchasi <Icon name="right" size={15} strokeWidth={2.4} />
        </button>
      </div>
      {courses.length ? (
        courses.map((c) => <CourseCard key={c.id} c={c} onClick={() => onOpenCourse(c.id)} />)
      ) : (
        <p className="muted center small">Hozircha darsliklar yo'q</p>
      )}

      <div className="section-head">
        <h3>Peshqadamlar</h3>
        <button className="link" onClick={() => onTab('rating')}>
          Reyting <Icon name="right" size={15} strokeWidth={2.4} />
        </button>
      </div>
      <section className="card mini-board" onClick={() => onTab('rating')}>
        {top.length ? (
          top.map((r, i) => (
            <div key={r.id} className={r.isMe ? 'mb-row me' : 'mb-row'}>
              <RankMark rank={i + 1} />
              <Avatar srcs={r.isMe ? [tgPhoto(), r.avatar] : [r.avatar]} name={r.name} size={40} />
              <span className="grow ellipsis mb-name">
                {r.name}
                {r.isMe && <em> · siz</em>}
              </span>
              <span className="score-pill">
                <b className="num">{r.totalTokens}</b>
                <Coin size={16} />
              </span>
            </div>
          ))
        ) : (
          <p className="muted small mb-empty">Hali hech kim test ishlamagan. Birinchi bo'ling!</p>
        )}
        {myRank && myRank.rank > 3 && (
          <div className="mb-row me">
            <RankMark rank={myRank.rank} />
            <Avatar srcs={[tgPhoto(), myRank.avatar]} name={myRank.name} size={40} />
            <span className="grow ellipsis mb-name">
              {myRank.name} <em>· siz</em>
            </span>
            <span className="score-pill">
              <b className="num">{myRank.totalTokens}</b>
              <Coin size={16} />
            </span>
          </div>
        )}
      </section>

      <button className="rules-link" onClick={() => setRules(true)}>
        <Icon name="info" size={18} /> Qoidalar va token tizimi
      </button>

      {rules && (
        <Sheet onClose={() => setRules(false)}>
          <h2>Qoidalar</h2>
          {/* matn <span> ichida: aks holda qalin so'zlar alohida ustunga bo'linib ketadi */}
          <ul className="rules">
            <li>
              <Icon name="clock" size={18} />
              <span>
                Har bir savolga <b>{st.timeLimit} soniya</b> beriladi.
              </span>
            </li>
            <li>
              <Icon name="checkCircle" size={18} />
              <span>
                To'g'ri javob — <b>+{st.tokensPerCorrect} token</b>.
              </span>
            </li>
            <li>
              <Icon name="xCircle" size={18} />
              <span>Xato javob — 0 token.</span>
            </li>
            <li>
              <Icon name="skip" size={18} />
              <span>
                Vaqt tugasa — savol avtomatik <b>Pass</b> bo'ladi.
              </span>
            </li>
            <li>
              <Icon name="unlock" size={18} />
              <span>
                Testdan <b>{st.passPercent}%</b> va undan yuqori olsangiz, keyingi mavzu avtomatik ochiladi.
              </span>
            </li>
            <li>
              <Icon name="refresh" size={18} />
              <span>
                {st.passPercent}% dan kam bo'lsa, mavzuni takrorlab, <b>xohlagancha</b> qayta topshirasiz.
              </span>
            </li>
            {st.tokensOnlyFirstAttempt && (
              <li>
                <Icon name="star" size={18} />
                <span>
                  Token har bir mavzuni <b>birinchi</b> ishlaganda beriladi.
                </span>
              </li>
            )}
            <li>
              <Icon name="trophy" size={18} />
              <span>Reyting umumiy tokenlar bo'yicha tuziladi.</span>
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
