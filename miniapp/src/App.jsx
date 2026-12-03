import { useCallback, useEffect, useRef, useState } from 'react';
import { api, isOnboarded, setOnboarded } from './api.js';
import Onboarding from './components/Onboarding.jsx';
import Home from './components/Home.jsx';
import Tests from './components/Tests.jsx';
import Leaderboard from './components/Leaderboard.jsx';
import Profile from './components/Profile.jsx';
import Quiz from './components/Quiz.jsx';
import Result from './components/Result.jsx';
import BottomNav from './components/BottomNav.jsx';

export default function App() {
  const [stage, setStage] = useState('loading'); // loading | error | onboarding | main | quiz | result
  const [error, setError] = useState('');
  const [tab, setTab] = useState('home');
  const [me, setMe] = useState(null);
  const [hadiths, setHadiths] = useState([]);
  const [board, setBoard] = useState(null);
  const [session, setSession] = useState(null);
  const [result, setResult] = useState(null);
  const [starting, setStarting] = useState(false);
  const [toast, setToast] = useState('');
  const toastTimer = useRef(null);

  const showToast = useCallback((text) => {
    setToast(text);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(''), 2600);
  }, []);

  const refresh = useCallback(async () => {
    const [m, h, l] = await Promise.all([api('/me'), api('/hadiths'), api('/leaderboard')]);
    setMe(m);
    setHadiths(h.hadiths);
    setBoard(l);
  }, []);

  const load = useCallback(async () => {
    setStage('loading');
    try {
      await refresh();
      setStage((await isOnboarded()) ? 'main' : 'onboarding');
    } catch (e) {
      setError(e.message);
      setStage('error');
    }
  }, [refresh]);

  useEffect(() => {
    load();
  }, [load]);

  const changeTab = (t) => {
    setTab(t);
    window.scrollTo(0, 0);
    refresh().catch(() => {});
  };

  const startQuiz = async (hadith) => {
    if (!hadith) return;
    if (!hadith.isOpen) {
      showToast('🔒 Bu hadis testi hali ochilmagan');
      return;
    }
    if (starting) return;
    setStarting(true);
    try {
      const s = await api('/quiz/start', { method: 'POST', body: { hadithId: hadith.id } });
      setSession(s);
      setStage('quiz');
      window.scrollTo(0, 0);
    } catch (e) {
      showToast(e.message);
    } finally {
      setStarting(false);
    }
  };

  const onQuizFinish = (r) => {
    setResult(r);
    setSession(null);
    setStage('result');
    refresh().catch(() => {});
  };

  const backToMain = (t = 'home') => {
    setResult(null);
    setTab(t);
    setStage('main');
    window.scrollTo(0, 0);
  };

  if (stage === 'loading') {
    return (
      <div className="center-screen">
        <div className="spinner" />
        <p className="muted">Yuklanmoqda...</p>
      </div>
    );
  }

  if (stage === 'error') {
    return (
      <div className="center-screen">
        <div className="big-emoji">⚠️</div>
        <p>{error}</p>
        <button className="btn btn-primary" onClick={load}>Qayta urinish</button>
      </div>
    );
  }

  if (stage === 'onboarding') {
    return (
      <Onboarding
        settings={me.settings}
        onDone={() => {
          setOnboarded();
          setStage('main');
        }}
      />
    );
  }

  if (stage === 'quiz' && session) {
    return <Quiz session={session} onFinish={onQuizFinish} />;
  }

  if (stage === 'result' && result) {
    return (
      <Result
        result={result}
        onHome={() => backToMain('home')}
        onRating={() => backToMain('rating')}
        onRetry={() => {
          const h = hadiths.find((x) => x.number === result.hadithNumber);
          if (h) startQuiz(h);
          else backToMain('tests');
        }}
      />
    );
  }

  return (
    <div className="app">
      <main className="page">
        {tab === 'home' && (
          <Home me={me} hadiths={hadiths} board={board} onStart={startQuiz} onTab={changeTab} showToast={showToast} />
        )}
        {tab === 'tests' && <Tests hadiths={hadiths} settings={me.settings} onStart={startQuiz} />}
        {tab === 'rating' && <Leaderboard board={board} />}
        {tab === 'profile' && <Profile me={me} hadiths={hadiths} onStart={startQuiz} onTab={changeTab} />}
      </main>
      <BottomNav tab={tab} onChange={changeTab} />
      {starting && (
        <div className="overlay">
          <div className="spinner" />
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
