import { useEffect, useState } from 'react';
import { api, getPassword, setPassword } from './api.js';
import Dashboard from './pages/Dashboard.jsx';
import Hadiths from './pages/Hadiths.jsx';
import Students from './pages/Students.jsx';
import StudentDetail from './pages/StudentDetail.jsx';
import Results from './pages/Results.jsx';
import Questions from './pages/Questions.jsx';

const NAV = [
  { id: 'dashboard', icon: '📊', label: 'Bosh panel' },
  { id: 'hadiths', icon: '🔓', label: 'Hadislar (ochish)' },
  { id: 'results', icon: '📋', label: 'Natijalar' },
  { id: 'students', icon: '👥', label: "O'quvchilar" },
  { id: 'questions', icon: '❓', label: 'Savollar' },
];

function Login({ onLogin }) {
  const [value, setValue] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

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
      <form className="login-card" onSubmit={submit}>
        <div className="logo">📚</div>
        <h1>Ustoz paneli</h1>
        <p className="muted">Arba'in Navaviya sharhi — Quiz</p>
        <input
          type="password"
          placeholder="Admin parol"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          autoFocus
        />
        {error && <p className="error-text">{error}</p>}
        <button className="btn btn-primary" disabled={loading || !value}>
          {loading ? 'Tekshirilmoqda...' : 'Kirish'}
        </button>
        <p className="muted small">Parol .env faylidagi ADMIN_PASSWORD qatorida</p>
      </form>
    </div>
  );
}

export default function App() {
  const [authed, setAuthed] = useState(null);
  const [page, setPage] = useState('dashboard');
  const [studentId, setStudentId] = useState(null);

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

  if (authed === null) return <div className="center-screen"><div className="spinner" /></div>;
  if (!authed) return <Login onLogin={() => setAuthed(true)} />;

  const go = (p) => {
    setStudentId(null);
    setPage(p);
  };
  const openStudent = (id) => {
    setStudentId(id);
    setPage('students');
  };

  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="brand">
          <span>📚</span>
          <div>
            <b>Ustoz paneli</b>
            <small className="muted">Arba'in Navaviya</small>
          </div>
        </div>
        <nav>
          {NAV.map((n) => (
            <button key={n.id} className={page === n.id ? 'nav-link active' : 'nav-link'} onClick={() => go(n.id)}>
              <span>{n.icon}</span> {n.label}
            </button>
          ))}
        </nav>
        <button
          className="nav-link logout"
          onClick={() => {
            setPassword('');
            setAuthed(false);
          }}
        >
          🚪 Chiqish
        </button>
      </aside>
      <main className="content">
        {page === 'dashboard' && <Dashboard onOpenStudent={openStudent} onGo={go} />}
        {page === 'hadiths' && <Hadiths />}
        {page === 'results' && <Results onOpenStudent={openStudent} />}
        {page === 'students' && !studentId && <Students onOpen={openStudent} />}
        {page === 'students' && studentId && <StudentDetail id={studentId} onBack={() => setStudentId(null)} />}
        {page === 'questions' && <Questions />}
      </main>
    </div>
  );
}
