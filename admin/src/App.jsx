import { useEffect, useState } from 'react';
import { api, getPassword, setPassword, parseRoute, go } from './api.js';
import Icon from './components/Icon.jsx';
import { Divider, HeroArt, Rosette, StarBadge } from './components/Ornaments.jsx';
import { BISMILLAH, dailyHikmat } from './hikmat.js';
import Dashboard from './pages/Dashboard.jsx';
import Courses from './pages/Courses.jsx';
import CourseDetail from './pages/CourseDetail.jsx';
import TopicQuestions from './pages/TopicQuestions.jsx';
import Students from './pages/Students.jsx';
import StudentDetail from './pages/StudentDetail.jsx';
import Results from './pages/Results.jsx';
import Settings from './pages/Settings.jsx';

const NAV = [
  { id: 'dashboard', icon: 'grid', label: 'Bosh panel' },
  { id: 'courses', icon: 'book', label: 'Darsliklar', match: ['courses', 'topics'] },
  { id: 'students', icon: 'users', label: "O'quvchilar" },
  { id: 'results', icon: 'chart', label: 'Natijalar' },
  { id: 'settings', icon: 'settings', label: 'Sozlamalar' },
];

function Login({ onLogin }) {
  const [value, setValue] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const hikmat = dailyHikmat();

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      await api('/login', { method: 'POST', password: value });
      setPassword(value);
      onLogin();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login">
      <div className="login-art">
        <HeroArt />
        <div className="login-brand">
          <StarBadge tone="gold" size={42}>
            <Icon name="bookOpen" size={18} />
          </StarBadge>
          Ilm yo'li
        </div>
        <p className="bismillah" lang="ar" dir="rtl">
          {BISMILLAH}
        </p>
        <h1>Ustoz paneli</h1>
        <p className="login-lead">Darsliklar, mavzular, o'quvchilar va natijalarni bir joyda boshqaring.</p>
        <Divider className="light" />
        <blockquote className="login-quote">
          «{hikmat.text}»<span>Rasululloh (s.a.v.) · {hikmat.source}</span>
        </blockquote>
      </div>
      <form className="login-card" onSubmit={submit}>
        <StarBadge tone="brand" size={64} className="login-icon">
          <Icon name="key" size={24} />
        </StarBadge>
        <h2>Xush kelibsiz</h2>
        <p className="muted small">Ustoz parolini kiriting</p>
        <input type="password" placeholder="Parol" value={value} onChange={(e) => setValue(e.target.value)} autoFocus />
        {error && <p className="error-text">{error}</p>}
        <button className="btn btn-primary" disabled={loading || !value}>
          {loading ? 'Tekshirilmoqda...' : 'Kirish'}
        </button>
      </form>
    </div>
  );
}

export default function App() {
  const [authed, setAuthed] = useState(null);
  const [route, setRoute] = useState(parseRoute());

  useEffect(() => {
    const onHash = () => {
      setRoute(parseRoute());
      window.scrollTo(0, 0);
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  useEffect(() => {
    if (!getPassword()) {
      setAuthed(false);
      return;
    }
    api('/login', { method: 'POST' })
      .then(() => setAuthed(true))
      .catch(() => setAuthed(false));
  }, []);

  useEffect(() => {
    const onAuthFailed = () => {
      setPassword('');
      setAuthed(false);
    };
    window.addEventListener('admin-auth-failed', onAuthFailed);
    return () => window.removeEventListener('admin-auth-failed', onAuthFailed);
  }, []);

  if (authed === null) {
    return (
      <div className="center-screen">
        <div className="spinner" />
      </div>
    );
  }
  if (!authed) return <Login onLogin={() => setAuthed(true)} />;

  const { page, id } = route;
  const active = NAV.find((n) => (n.match || [n.id]).includes(page))?.id || 'dashboard';

  let content;
  if (page === 'courses' && id) content = <CourseDetail id={id} />;
  else if (page === 'courses') content = <Courses />;
  else if (page === 'topics' && id) content = <TopicQuestions id={id} />;
  else if (page === 'students' && id) content = <StudentDetail id={id} />;
  else if (page === 'students') content = <Students />;
  else if (page === 'results') content = <Results />;
  else if (page === 'settings') content = <Settings />;
  else content = <Dashboard />;

  return (
    <div className="layout">
      <aside className="sidebar">
        <HeroArt rosette={false} />
        <Rosette className="side-rosette" />
        <div className="brand">
          <StarBadge tone="gold" size={46}>
            <Icon name="bookOpen" size={20} />
          </StarBadge>
          <div>
            <b>Ilm yo'li</b>
            <small>Ustoz paneli</small>
          </div>
        </div>
        <Divider className="light side-divider" />
        <nav>
          {NAV.map((n) => (
            <button key={n.id} className={active === n.id ? 'nav-link active' : 'nav-link'} onClick={() => go(n.id)}>
              <Icon name={n.icon} size={19} /> <span>{n.label}</span>
            </button>
          ))}
        </nav>
        <div className="side-dua">
          <p className="arabic" lang="ar" dir="rtl">
            رَبِّ زِدْنِي عِلْمًا
          </p>
          <span>«Robbim, ilmimni ziyoda qil» · Toha surasi, 114</span>
        </div>
        <button
          className="nav-link logout"
          onClick={() => {
            setPassword('');
            setAuthed(false);
          }}
        >
          <Icon name="logout" size={19} /> <span>Chiqish</span>
        </button>
      </aside>
      <main className="content">{content}</main>
    </div>
  );
}
