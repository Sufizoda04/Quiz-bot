import { useCallback, useEffect, useRef, useState } from 'react';
import { api, haptic, isOnboarded, setOnboarded, tg } from './api.js';
import { setChrome } from './theme.js';
import Gate from './components/Gate.jsx';
import Onboarding from './components/Onboarding.jsx';
import Home from './components/Home.jsx';
import Courses from './components/Courses.jsx';
import CourseView from './components/CourseView.jsx';
import Leaderboard from './components/Leaderboard.jsx';
import Profile from './components/Profile.jsx';
import Quiz from './components/Quiz.jsx';
import Result from './components/Result.jsx';
import BottomNav from './components/BottomNav.jsx';
import Emblem from './components/Emblem.jsx';

export default function App() {
  const [stage, setStage] = useState('loading'); // loading | error | gate | onboarding | main | quiz | result
  const [error, setError] = useState('');
  const [tab, setTab] = useState('home');
  const [courseId, setCourseId] = useState(null);
  const [me, setMe] = useState(null);
  const [courses, setCourses] = useState([]);
  const [board, setBoard] = useState(null);
  const [session, setSession] = useState(null);
  const [result, setResult] = useState(null);
  const [starting, setStarting] = useState(false);
  const [toast, setToast] = useState('');
  const [viewKey, setViewKey] = useState(0);
  const toastTimer = useRef(null);

  const showToast = useCallback((text) => {
    setToast(text);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(''), 2800);
  }, []);

  const loadData = useCallback(async () => {
    const [c, l] = await Promise.all([api('/courses'), api('/leaderboard')]);
    setCourses(c.courses);
    setBoard(l);
  }, []);

  const refresh = useCallback(async () => {
    const m = await api('/me');
    setMe(m);
    if (m.access.approved) await loadData();
    return m;
  }, [loadData]);

  const boot = useCallback(async () => {
    setStage('loading');
    try {
      const m = await refresh();
      if (!m.access.approved) {
        setStage('gate');
        return;
      }
      setStage((await isOnboarded()) ? 'main' : 'onboarding');
    } catch (e) {
      if (e.code === 'NOT_APPROVED' || e.code === 'BLOCKED') {
        setStage('gate');
        return;
      }
      setError(e.message);
      setStage('error');
    }
  }, [refresh]);

  useEffect(() => {
    boot();
  }, [boot]);

  // Telegram'ning "Orqaga" tugmasi darslik ichida ishlaydi
  useEffect(() => {
    const back = tg?.BackButton;
    if (!back) return undefined;
    const handler = () => setCourseId(null);
    if (stage === 'main' && courseId) {
      back.show();
      back.onClick(handler);
    } else {
      back.hide();
    }
    return () => back.offClick(handler);
  }, [stage, courseId]);

  useEffect(() => {
    setChrome(stage === 'main' && !courseId && (tab === 'home' || tab === 'profile') ? 'hero' : 'bg');
  }, [stage, courseId, tab]);

  const changeTab = (t) => {
    setCourseId(null);
    setTab(t);
    window.scrollTo(0, 0);
    refresh().catch(() => {});
  };

  const openCourse = (id) => {
    setCourseId(id);
    window.scrollTo(0, 0);
  };

  const startQuiz = async (topicId) => {
    if (starting) return;
    setStarting(true);
    try {
      const s = await api('/quiz/start', { method: 'POST', body: { topicId } });
      setSession(s);
      setStage('quiz');
      window.scrollTo(0, 0);
    } catch (e) {
      haptic('error');
      showToast(e.message);
    } finally {
      setStarting(false);
    }
  };

  const onQuizFinish = (r) => {
    setResult({ ...r, topicId: session.topic.id, courseId: session.course.id });
    setSession(null);
    setStage('result');
    setViewKey((k) => k + 1);
    refresh().catch(() => {});
  };

  const backToMain = ({ tab: nextTab, course } = {}) => {
    const fromCourse = result && result.courseId;
    setResult(null);
    if (course && fromCourse) setCourseId(fromCourse);
    else setCourseId(null);
    if (nextTab) setTab(nextTab);
    setStage('main');
    window.scrollTo(0, 0);
  };

  if (stage === 'loading') {
    return (
      <div className="center-screen splash">
        <Emblem icon="bookOpen" size={92} />
        <p className="splash-name">Ilm yo'li</p>
        <div className="spinner" />
      </div>
    );
  }

  if (stage === 'error') {
    return (
      <div className="center-screen">
        <Emblem icon="alert" tone="bad" size={96} />
        <p className="center">{error}</p>
        <button className="btn btn-primary" onClick={boot}>
          Qayta urinish
        </button>
      </div>
    );
  }

  if (stage === 'gate') {
    return <Gate access={me && me.access} name={me && me.student && me.student.firstName} onJoined={boot} />;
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
      <>
        <Result
          result={result}
          busy={starting}
          onHome={() => backToMain({ tab: 'home' })}
          onRating={() => backToMain({ tab: 'rating' })}
          onCourse={courseId ? () => backToMain({ course: true }) : null}
          onRetry={() => startQuiz(result.topicId)}
          onNext={() => startQuiz(result.next.id)}
        />
        {toast && <div className="toast">{toast}</div>}
      </>
    );
  }

  return (
    <div className="app">
      {courseId ? (
        <CourseView
          key={`${courseId}-${viewKey}`}
          courseId={courseId}
          settings={me.settings}
          onBack={() => setCourseId(null)}
          onStart={startQuiz}
        />
      ) : (
        <main className={tab === 'home' || tab === 'profile' ? 'page' : 'page pt'}>
          {tab === 'home' && (
            <Home me={me} courses={courses} board={board} onStart={startQuiz} onOpenCourse={openCourse} onTab={changeTab} />
          )}
          {tab === 'courses' && <Courses courses={courses} settings={me.settings} onOpenCourse={openCourse} />}
          {tab === 'rating' && <Leaderboard board={board} />}
          {tab === 'profile' && (
            <Profile me={me} courses={courses} onOpenCourse={openCourse} onStartTopic={startQuiz} />
          )}
        </main>
      )}
      {!courseId && <BottomNav tab={tab} onChange={changeTab} />}
      {starting && (
        <div className="overlay">
          <div className="spinner" />
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
