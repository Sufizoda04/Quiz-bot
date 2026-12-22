import { useState } from 'react';
import usePoll from '../usePoll.js';
import Icon from '../components/Icon.jsx';
import ResultModal from '../components/ResultModal.jsx';
import Avatar from '../components/Avatar.jsx';
import CourseCover from '../components/CourseCover.jsx';
import { EmptyState, HeroArt, StarBadge } from '../components/Ornaments.jsx';
import { api, formatDate, go, resultLabel, scoreClass } from '../api.js';
import { BISMILLAH, dailyHikmat, todayLabel } from '../hikmat.js';

function StatCard({ icon, tone, value, label, note, onClick }) {
  return (
    <div className={onClick ? 'stat-card clickable' : 'stat-card'} onClick={onClick}>
      <StarBadge tone={tone} size={54}>
        <Icon name={icon} size={20} />
      </StarBadge>
      <div>
        <b>{value}</b>
        <span>{label}</span>
        {note}
      </div>
    </div>
  );
}

function Step({ n, done, title, text, action, onClick }) {
  return (
    <div className={done ? 'step done' : 'step'}>
      <StarBadge tone={done ? 'brand' : 'gold'} size={44}>
        {done ? <Icon name="check" size={18} strokeWidth={2.6} /> : <b>{n}</b>}
      </StarBadge>
      <div className="grow">
        <b className="step-title">{title}</b>
        <p className="muted small">{text}</p>
      </div>
      {done ? (
        <span className="tag ok">
          <Icon name="check" size={13} strokeWidth={2.6} /> Bajarildi
        </span>
      ) : (
        <button className="btn btn-sm" onClick={onClick}>
          {action} <Icon name="arrowRight" size={14} />
        </button>
      )}
    </div>
  );
}

const MEDAL = { 1: 'm1', 2: 'm2', 3: 'm3' };

export default function Dashboard() {
  const { data, error, reload } = usePoll(async () => {
    const [stats, results, students, courses] = await Promise.all([
      api('/stats'),
      api('/results'),
      api('/students'),
      api('/courses'),
    ]);
    return {
      stats,
      courses: courses.courses.filter((c) => c.isActive),
      results: results.results.slice(0, 8),
      top: students.students.filter((s) => s.rank).slice(0, 5),
      pending: students.students.filter((s) => s.status === 'pending').slice(0, 6),
    };
  });
  const [resultId, setResultId] = useState(null);
  const [busy, setBusy] = useState(null);
  const hikmat = dailyHikmat();

  const approve = async (id) => {
    setBusy(id);
    try {
      await api(`/students/${id}`, { method: 'PATCH', body: { isApproved: true } });
      await reload();
    } finally {
      setBusy(null);
    }
  };

  const hero = (
    <header className="dash-hero">
      <HeroArt />
      <div className="dash-hero-main">
        <p className="bismillah" lang="ar" dir="rtl">
          {BISMILLAH}
        </p>
        <h1>Assalomu alaykum, ustoz</h1>
        <p className="hero-sub">
          <span className="live-dot" />
          <span>{todayLabel()} · ma'lumotlar har 15 soniyada yangilanadi</span>
        </p>
      </div>
      <figure className="hero-quote">
        <span className="eyebrow">
          <Icon name="sparkles" size={14} /> Kun hikmati
        </span>
        <blockquote>«{hikmat.text}»</blockquote>
        <figcaption>Rasululloh (s.a.v.) · {hikmat.source}</figcaption>
      </figure>
    </header>
  );

  if (error)
    return (
      <>
        {hero}
        <p className="error-text">{error}</p>
      </>
    );
  if (!data)
    return (
      <>
        {hero}
        <div className="spinner" />
      </>
    );
  const { stats, results, top, pending, courses = [] } = data;
  const steps = [
    {
      title: 'Birinchi mavzuni oching',
      text: `Darsliklar → mavzu → «Ruxsat». Keyingi mavzular testdan ${stats.passPercent}% olganlarga o'zi ochiladi.`,
      done: stats.openTopics > 0,
      action: 'Darsliklar',
      onClick: () => go('courses'),
    },
    {
      title: 'Savollar sonini belgilang',
      text: "Bir testda nechta savol tushishini Sozlamalarda qo'ying (masalan, 15–20).",
      done: stats.questionsPerQuiz > 0,
      action: 'Sozlamalar',
      onClick: () => go('settings'),
    },
    {
      title: "O'quvchilarni taklif qiling",
      text: 'Sozlamalardagi tayyor matnni (bot manzili va kirish paroli) guruhingizga yuboring.',
      done: stats.active > 0,
      action: 'Taklif matni',
      onClick: () => go('settings'),
    },
  ];
  const stepsLeft = steps.filter((s) => !s.done).length;

  return (
    <>
      {hero}

      <div className="stat-cards">
        <StatCard
          icon="users"
          tone="brand"
          value={stats.active}
          label="Faol o'quvchi"
          onClick={() => go('students')}
          note={stats.pending > 0 && <small className="warn-text">{stats.pending} ta parol kiritmagan</small>}
        />
        <StatCard icon="chart" tone="navy" value={stats.results} label="Test natijasi" onClick={() => go('results')} />
        <StatCard
          icon="bookOpen"
          tone="gold"
          value={stats.courses}
          label={`Darslik · ${stats.topics} mavzu`}
          onClick={() => go('courses')}
        />
        <StatCard icon="list" tone="plum" value={stats.questions} label="Savol" />
        <StatCard icon="star" tone="gold" value={stats.totalTokens} label="Tarqatilgan token" />
      </div>

      {stepsLeft > 0 && (
        <section className="panel steps-panel">
          <div className="panel-head row wrap">
            <div>
              <h3>
                <Icon name="sparkles" size={18} /> Birinchi qadamlar
              </h3>
              <p className="muted small">O'quvchilar test ishlay boshlashi uchun shu uch ishni bajaring</p>
            </div>
            <span className="tag warn">{stepsLeft} ta qadam qoldi</span>
          </div>
          <div className="steps">
            {steps.map((s, i) => (
              <Step key={s.title} n={i + 1} {...s} />
            ))}
          </div>
        </section>
      )}

      {pending.length > 0 && (
        <section className="panel">
          <div className="panel-head">
            <h3>Parol kiritmagan o'quvchilar</h3>
            <p className="muted small">Botga kirgan, lekin parolni kiritmagan. Tanisangiz, qo'lda tasdiqlashingiz mumkin.</p>
          </div>
          <div className="pending-list">
            {pending.map((s) => (
              <div key={s.id} className="pending-row">
                <Avatar src={s.avatar} name={s.name} />
                <div className="grow">
                  <b>{s.name}</b>
                  <p className="muted xs">{s.username ? `@${s.username}` : `ID: ${s.telegramId}`}</p>
                </div>
                <button className="btn btn-sm btn-primary" disabled={busy === s.id} onClick={() => approve(s.id)}>
                  <Icon name="check" size={15} /> Tasdiqlash
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      <div className="two-cols">
        <section className="panel">
          <div className="panel-head row">
            <h3>
              <Icon name="chart" size={18} /> So'nggi natijalar
            </h3>
            <button className="link pill-link" onClick={() => go('results')}>
              Barchasi <Icon name="arrowRight" size={14} />
            </button>
          </div>
          {results.length ? (
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>O'quvchi</th>
                    <th>Mavzu</th>
                    <th>Natija</th>
                    <th>Token</th>
                    <th>Sana</th>
                  </tr>
                </thead>
                <tbody>
                  {results.map((r) => (
                    <tr key={r.id} className="clickable" onClick={() => setResultId(r.id)}>
                      <td>
                        <div className="person">
                          <Avatar src={r.studentAvatar} name={r.studentName} size="sm" />
                          <b className="ellipsis">{r.studentName}</b>
                        </div>
                      </td>
                      <td>
                        <span className="ellipsis-cell">
                          {resultLabel(r)}: {r.topicTitle}
                        </span>
                        <span className="muted xs">{r.courseTitle}</span>
                      </td>
                      <td>
                        <span className={scoreClass(r.score, stats.passPercent)}>{r.score}%</span>
                      </td>
                      <td className="gold-text">+{r.tokensEarned}</td>
                      <td className="nowrap muted">{formatDate(r.completedAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <EmptyState icon="chart" title="Hali natijalar yo'q">
              Mavzu ochilib, o'quvchilar test ishlagach, natijalar shu yerda ko'rinadi.
            </EmptyState>
          )}
        </section>

        <div className="col-stack">
        <section className="panel">
          <div className="panel-head row">
            <h3>
              <Icon name="trophy" size={18} /> Top-5
            </h3>
            <button className="link pill-link" onClick={() => go('students')}>
              Barchasi <Icon name="arrowRight" size={14} />
            </button>
          </div>
          {top.length ? (
            <div className="top-list">
              {top.map((s) => (
                <button key={s.id} className="top-row" onClick={() => go('students', s.id)}>
                  <StarBadge tone={MEDAL[s.rank] || 'plain'} size={32}>
                    <b>{s.rank}</b>
                  </StarBadge>
                  <Avatar src={s.avatar} name={s.name} size="sm" />
                  <span className="grow ellipsis">{s.name}</span>
                  <b className="gold-text">{s.totalTokens}</b>
                </button>
              ))}
            </div>
          ) : (
            <EmptyState icon="trophy" tone="gold" title="Reyting hali bo'sh">
              Birinchi testlardan keyin eng faol o'quvchilar shu yerda chiqadi.
            </EmptyState>
          )}
        </section>

        <section className="panel">
          <div className="panel-head row">
            <h3>
              <Icon name="bookOpen" size={18} /> Darsliklar
            </h3>
            <button className="link pill-link" onClick={() => go('courses')}>
              Barchasi <Icon name="arrowRight" size={14} />
            </button>
          </div>
          {courses.length ? (
            <div className="course-mini-list">
              {courses.map((c) => (
                <button key={c.id} className="course-mini" onClick={() => go('courses', c.id)}>
                  <CourseCover course={c} size={46} />
                  <div className="grow">
                    <b className="ellipsis">{c.title}</b>
                    <span className="progress">
                      <i style={{ width: `${c.topicCount ? Math.round((c.openTopicCount / c.topicCount) * 100) : 0}%` }} />
                    </span>
                    <span className="muted xs">
                      {c.openTopicCount} / {c.topicCount} mavzu ochiq · {c.questionCount} savol
                    </span>
                  </div>
                </button>
              ))}
            </div>
          ) : (
            <EmptyState icon="bookOpen" title="Faol darslik yo'q">
              Darsliklar bo'limida yangi darslik qo'shing yoki yashiringanini faollashtiring.
            </EmptyState>
          )}
        </section>
        </div>
      </div>

      {resultId && <ResultModal id={resultId} onClose={() => setResultId(null)} />}
    </>
  );
}
