const prisma = require('../database/connection');
const config = require('../config/default');
const Student = require('../models/Student');
const Question = require('../models/Question');
const Course = require('../models/Course');
const QuizResult = require('../models/QuizResult');
const Setting = require('../models/Setting');
const botController = require('./botController');
const { avatarUrl } = require('./avatarController');

// Test sessiyalari bazada saqlanadi — Vercel serverless'da ham, lokal serverda ham bir xil ishlaydi.

function publicStudent(s, rank, extra = {}) {
  return {
    id: s.id,
    name: Student.displayName(s),
    firstName: s.firstName,
    lastName: s.lastName,
    username: s.username,
    phone: s.phone,
    totalTokens: s.totalTokens,
    totalCorrect: s.totalCorrect,
    totalWrong: s.totalWrong,
    totalPass: s.totalPass,
    attempts: s.attempts,
    rank,
    avatar: avatarUrl(s.id),
    ...extra,
  };
}

function awardsTokens(isFirstAttempt) {
  return isFirstAttempt || !config.tokensOnlyFirstAttempt;
}

function answerEntry(q, selected, status, timeSpent) {
  return {
    questionId: q.id,
    text: q.text,
    options: Question.options(q),
    correctAnswer: q.correctAnswer,
    selected,
    status,
    timeSpent,
  };
}

function gradeAnswer(q, rawAnswer, elapsedSec) {
  const late = elapsedSec > q.timeLimit + config.timeGraceSeconds;
  const valid = Question.LETTERS.includes(rawAnswer) && !late;
  let status = 'pass';
  if (valid) status = rawAnswer === q.correctAnswer ? 'correct' : 'wrong';
  const timeSpent = Math.min(Math.round(elapsedSec * 10) / 10, q.timeLimit);
  return answerEntry(q, valid ? rawAnswer : null, status, timeSpent);
}

function answerResponse(entry, session, position) {
  return {
    status: entry.status,
    correctAnswer: entry.correctAnswer,
    tokens: entry.status === 'correct' && awardsTokens(session.isFirstAttempt) ? config.tokensPerCorrect : 0,
    isLast: position + 1 >= session.questionIds.length,
  };
}

// pass — passInfo() natijasi
function resultPayload(result, student, rank, pass) {
  return {
    resultId: result.id,
    topicNumber: result.topicNumber,
    topicTitle: result.topicTitle,
    topicLabel: result.topicLabel,
    courseTitle: result.courseTitle,
    correctCount: result.correctCount,
    wrongCount: result.wrongCount,
    passCount: result.passCount,
    tokensEarned: result.tokensEarned,
    totalQuestions: result.totalQuestions,
    score: result.score,
    isFirstAttempt: result.isFirstAttempt,
    totalTokens: student ? student.totalTokens : 0,
    rank,
    ...pass,
  };
}

// Testdan o'tdimi (yetarli foiz oldimi) va keyingi mavzu unga ochiqmi
async function passInfo(studentId, topic, score) {
  const [passPercent, next] = await Promise.all([Setting.getPassPercent(), topic ? Course.nextTopic(topic) : null]);
  const passed = score >= passPercent;
  return {
    passPercent,
    passed,
    next: next && {
      id: next.id,
      label: Course.topicLabel(next, topic.course),
      title: next.title,
      isOpen: passed || (await Course.hasAccess(studentId, next)),
    },
  };
}

function withTimeout(promise, ms) {
  return Promise.race([
    promise,
    new Promise((_, reject) => {
      setTimeout(() => reject(new Error('vaqt tugadi')), ms);
    }),
  ]);
}

async function notifyStudent(student, payload) {
  try {
    await withTimeout(botController.sendResultMessage(student, payload), 5000);
  } catch (err) {
    console.error("Natija xabarini yuborib bo'lmadi:", err.message);
  }
}

// Ketma-ket necha kun test ishlagan (bugun yoki kecha bilan tugasa hisoblanadi)
async function streakDays(studentId) {
  const rows = await prisma.quizResult.findMany({
    where: { studentId },
    select: { completedAt: true },
    orderBy: { completedAt: 'desc' },
    take: 400,
  });
  const offset = config.timezoneOffsetHours * 3600 * 1000;
  const day = (d) => Math.floor((new Date(d).getTime() + offset) / 86400000);
  const days = [...new Set(rows.map((r) => day(r.completedAt)))];
  const today = day(Date.now());
  if (!days.length || (days[0] !== today && days[0] !== today - 1)) return 0;
  let streak = 1;
  for (let i = 1; i < days.length && days[i] === days[i - 1] - 1; i += 1) streak += 1;
  return streak;
}

// Allaqachon saqlangan natija (takroriy "yakunlash" so'rovlari uchun)
async function existingResult(sessionId, studentId) {
  const result = await QuizResult.findBySessionId(sessionId);
  if (!result || (studentId && result.studentId !== studentId)) return null;
  const [student, rank, topic] = await Promise.all([
    Student.findById(result.studentId),
    Student.getRank(result.studentId),
    result.topicId ? Course.findTopic(result.topicId) : null,
  ]);
  return resultPayload(result, student, rank, await passInfo(result.studentId, topic, result.score));
}

// Sessiyani yakunlab bazaga yozish (javob berilmagan savollar — pass)
async function finalizeSession(session) {
  const answers = Array.isArray(session.answers) ? [...session.answers] : [];
  const remainingIds = session.questionIds.slice(answers.length);
  if (remainingIds.length) {
    const rows = await prisma.question.findMany({ where: { id: { in: remainingIds } } });
    const byId = new Map(rows.map((q) => [q.id, q]));
    remainingIds.forEach((id) => {
      const q = byId.get(id);
      if (q) answers.push(answerEntry(q, null, 'pass', 0));
    });
  }

  const topic = await Course.findTopic(session.topicId);
  const count = (status) => answers.filter((a) => a.status === status).length;
  const correctCount = count('correct');
  const wrongCount = count('wrong');
  const passCount = count('pass');
  const totalQuestions = answers.length;
  const tokensEarned = awardsTokens(session.isFirstAttempt) ? Student.calcTokens(correctCount) : 0;
  const score = totalQuestions ? Math.round((correctCount / totalQuestions) * 100) : 0;
  const pass = await passInfo(session.studentId, topic, score);

  let saved;
  try {
    saved = await prisma.$transaction(async (tx) => {
      const result = await QuizResult.create(tx, {
        sessionId: session.id,
        studentId: session.studentId,
        topicId: session.topicId,
        topicNumber: topic ? topic.number : null,
        topicTitle: topic ? topic.title : null,
        topicLabel: topic ? Course.topicLabel(topic, topic.course) : null,
        courseTitle: topic ? topic.course.title : null,
        answers,
        correctCount,
        wrongCount,
        passCount,
        tokensEarned,
        totalQuestions,
        score,
        isFirstAttempt: session.isFirstAttempt,
      });
      const student = await Student.applyQuizResult(tx, session.studentId, {
        correct: correctCount,
        wrong: wrongCount,
        pass: passCount,
        tokens: tokensEarned,
      });
      await tx.quizSession.deleteMany({ where: { id: session.id } });
      // Yetarli foiz olgan o'quvchiga keyingi mavzu ustoz ishtirokisiz ochiladi
      if (pass.passed && pass.next) await Course.unlockTopic(tx, session.studentId, pass.next.id);
      return { result, student };
    });
  } catch (err) {
    // Parallel so'rov natijani allaqachon saqlagan
    if (err.code === 'P2002') return existingResult(session.id);
    throw err;
  }

  const rank = await Student.getRank(saved.student.id);
  const payload = resultPayload(saved.result, saved.student, rank, pass);
  await notifyStudent(saved.student, payload);
  return payload;
}

// Tashlab ketilgan eski testlarni natija sifatida yopish (ustoz panelida ko'rinishi uchun)
async function finalizeStaleSessions() {
  const stale = await QuizResult.findStaleSessions(new Date(Date.now() - config.sessionTtlMs));
  for (const s of stale) {
    try {
      await finalizeSession(s);
    } catch (err) {
      console.error("Eski test sessiyasini yakunlab bo'lmadi:", err.message);
    }
  }
}

// GET /api/me — o'quvchi, kirish holati va sozlamalar
async function me(req, res) {
  const s = req.student;
  const access = Student.accessState(s);
  const payload = {
    access,
    settings: {
      appName: config.appName,
      tokensPerCorrect: config.tokensPerCorrect,
      timeLimit: config.defaultTimeLimit,
      tokensOnlyFirstAttempt: config.tokensOnlyFirstAttempt,
    },
  };
  if (access.approved) {
    const [fresh, rank, streak, perQuiz, passPercent] = await Promise.all([
      Student.findById(s.id),
      Student.getRank(s.id),
      streakDays(s.id),
      Setting.getQuestionsPerQuiz(),
      Setting.getPassPercent(),
    ]);
    payload.settings.questionsPerQuiz = perQuiz;
    payload.settings.passPercent = passPercent;
    payload.student = publicStudent(fresh || s, rank, { streak });
  } else {
    payload.student = { name: Student.displayName(s), firstName: s.firstName };
  }
  res.json(payload);
}

// POST /api/auth/join { code } — kirish paroli
async function join(req, res) {
  const code = Setting.normalizeCode(req.body && req.body.code);
  const correct = await Setting.getAccessCode();
  const r = await Student.tryAccessCode(req.student, code, correct);
  if (r.ok) return res.json({ ok: true });
  if (r.blocked) {
    return res.status(403).json({ error: 'Sizga kirish yopilgan. Ustozingizga murojaat qiling.', code: 'BLOCKED' });
  }
  if (r.lockedUntil) {
    const minutes = Math.max(1, Math.ceil((new Date(r.lockedUntil) - Date.now()) / 60000));
    return res.status(429).json({
      error: `Juda ko'p xato urinish. ${minutes} daqiqadan keyin qayta urinib ko'ring.`,
      lockedUntil: r.lockedUntil,
    });
  }
  return res.status(400).json({ error: "Parol noto'g'ri", attemptsLeft: r.attemptsLeft });
}

// GET /api/courses — darsliklar va o'quvchi progressi
async function courses(req, res) {
  const [list, granted, progress, passPercent] = await Promise.all([
    Course.listCourses({ onlyActive: true }),
    Course.grantedTopicIds(req.student.id),
    QuizResult.progressByStudent(req.student.id),
    Setting.getPassPercent(),
  ]);
  const passed = (t) => Boolean(progress[t.id]) && progress[t.id].bestScore >= passPercent;
  res.json({
    courses: list.map((c) => {
      const topics = c.topics.filter((t) => t._count.questions > 0);
      const open = topics.filter((t) => t.openForAll || granted.has(t.id));
      // Navbatdagi mavzu: ochiq, lekin hali ishlanmagan birinchi mavzu;
      // bunday mavzu bo'lmasa — yetarli foiz olinmagan (qayta topshiriladigan) birinchi mavzu
      const next = open.find((t) => !progress[t.id]) || open.find((t) => !passed(t));
      return {
        id: c.id,
        title: c.title,
        description: c.description,
        emoji: c.emoji,
        unitName: c.unitName,
        topicCount: topics.length,
        openCount: open.length,
        doneCount: topics.filter(passed).length, // yetarli foiz bilan o'tilgan mavzular
        questionCount: topics.reduce((sum, t) => sum + t._count.questions, 0),
        next: next
          ? {
              id: next.id,
              number: next.number,
              title: next.title,
              label: Course.topicLabel(next, c),
              questionCount: next._count.questions,
              bestScore: progress[next.id] ? progress[next.id].bestScore : null,
            }
          : null,
      };
    }),
  });
}

// GET /api/courses/:id — darslik mavzulari (har bir o'quvchi uchun ochiq/yopiq)
async function courseDetail(req, res) {
  const course = await Course.findCourse(Number(req.params.id));
  if (!course || !course.isActive) return res.status(404).json({ error: 'Darslik topilmadi' });
  const [topics, granted, progress] = await Promise.all([
    Course.listTopics(course.id),
    Course.grantedTopicIds(req.student.id),
    QuizResult.progressByStudent(req.student.id),
  ]);
  return res.json({
    course: {
      id: course.id,
      title: course.title,
      description: course.description,
      emoji: course.emoji,
      unitName: course.unitName,
    },
    topics: topics
      .filter((t) => t._count.questions > 0)
      .map((t) => ({
        id: t.id,
        number: t.number,
        title: t.title,
        label: Course.topicLabel(t, course),
        questionCount: t._count.questions,
        isOpen: t.openForAll || granted.has(t.id),
        progress: progress[t.id] || null,
      })),
  });
}

// POST /api/quiz/start { topicId }
async function start(req, res) {
  const topicId = Number(req.body && req.body.topicId);
  const topic = topicId ? await Course.findTopic(topicId) : null;
  if (!topic || !topic.course.isActive) return res.status(404).json({ error: 'Mavzu topilmadi' });
  if (!(await Course.hasAccess(req.student.id, topic))) {
    return res.status(403).json({ error: 'Bu mavzu sizga hali ochilmagan' });
  }

  const limit = await Setting.getQuestionsPerQuiz();
  const questions = await Question.getQuizQuestions(topic.id, limit);
  if (!questions.length) return res.status(404).json({ error: "Bu mavzu uchun savollar hali qo'shilmagan" });

  // Tugallanmay tashlab ketilgan oldingi test natija sifatida saqlanadi (qolgan savollar — pass)
  const unfinished = await QuizResult.findOpenSessions(req.student.id);
  for (const old of unfinished) {
    await finalizeSession(old);
  }

  const isFirstAttempt = !(await QuizResult.hasAttempt(req.student.id, topic.id));
  const session = await QuizResult.createSession({
    studentId: req.student.id,
    topicId: topic.id,
    questionIds: questions.map((q) => q.id),
    isFirstAttempt,
    shownAt: new Date(),
  });

  return res.json({
    sessionId: session.id,
    topic: { id: topic.id, number: topic.number, title: topic.title, label: Course.topicLabel(topic, topic.course) },
    course: { id: topic.course.id, title: topic.course.title, emoji: topic.course.emoji },
    isFirstAttempt,
    tokensWillBeAwarded: awardsTokens(isFirstAttempt),
    tokensPerCorrect: config.tokensPerCorrect,
    feedbackDelayMs: config.feedbackDelayMs,
    questions: questions.map((q) => ({
      id: q.id,
      text: q.text,
      options: Question.options(q),
      timeLimit: q.timeLimit,
    })),
  });
}

// POST /api/quiz/answer { sessionId, questionId, answer: "A".."D" | null }
async function answer(req, res) {
  const body = req.body || {};
  const sessionId = typeof body.sessionId === 'string' ? body.sessionId : '';
  const questionId = Number(body.questionId);

  const [s, q] = await Promise.all([
    QuizResult.findSession(sessionId),
    questionId ? Question.findById(questionId) : null,
  ]);

  if (!s || s.studentId !== req.student.id) {
    const done = await QuizResult.findBySessionId(sessionId);
    if (done && done.studentId === req.student.id) {
      return res.status(400).json({ error: 'Test allaqachon yakunlangan' });
    }
    return res.status(404).json({ error: 'Test sessiyasi topilmadi. Testni qaytadan boshlang.' });
  }

  const position = s.questionIds.indexOf(questionId);
  if (position === -1 || !q) return res.status(400).json({ error: 'Savol tartibi buzildi' });

  // Internet uzilib, javob qayta yuborilgan bo'lsa — avval saqlangan javob qaytariladi
  const previous = (s.answers || []).find((a) => a.questionId === questionId);
  if (previous) return res.json(answerResponse(previous, s, position));
  if (position !== s.currentIndex) return res.status(400).json({ error: 'Savol tartibi buzildi' });

  const elapsed = Math.max(0, (Date.now() - new Date(s.shownAt).getTime()) / 1000);
  const entry = gradeAnswer(q, body.answer, elapsed);
  const saved = await QuizResult.advanceSession(s.id, s.currentIndex, {
    answers: [...(s.answers || []), entry],
    // Keyingi savol natija ko'rsatilgandan keyin chiqadi
    shownAt: new Date(Date.now() + config.feedbackDelayMs),
  });

  if (!saved) {
    // Bir vaqtda kelgan ikkinchi so'rov — birinchisi saqlagan javob qaytariladi
    const fresh = await QuizResult.findSession(s.id);
    const stored = fresh && (fresh.answers || []).find((a) => a.questionId === questionId);
    if (stored) return res.json(answerResponse(stored, fresh, position));
    return res.status(409).json({ error: "Javobni saqlab bo'lmadi, qayta urinib ko'ring" });
  }

  return res.json(answerResponse(entry, s, position));
}

// POST /api/quiz/finish { sessionId }
async function finish(req, res) {
  const sessionId = typeof (req.body && req.body.sessionId) === 'string' ? req.body.sessionId : '';
  const s = await QuizResult.findSession(sessionId);
  if (s && s.studentId === req.student.id) {
    const payload = await finalizeSession(s);
    if (payload) return res.json(payload);
  }
  const existing = await existingResult(sessionId, req.student.id);
  if (existing) return res.json(existing);
  return res.status(404).json({ error: 'Test sessiyasi topilmadi. Testni qaytadan boshlang.' });
}

// GET /api/leaderboard
async function leaderboard(req, res) {
  const ranking = await Student.getRanking();
  const rows = ranking.map((s) => ({
    id: s.id,
    rank: s.rank,
    name: s.name,
    username: s.username,
    totalTokens: s.totalTokens,
    totalCorrect: s.totalCorrect,
    totalPass: s.totalPass,
    attempts: s.attempts,
    avatar: avatarUrl(s.id),
    isMe: s.id === req.student.id,
  }));
  const me = rows.find((r) => r.isMe) || null;
  res.json({ leaderboard: rows.slice(0, 100), me, total: rows.length });
}

// GET /api/history
async function history(req, res) {
  const results = await QuizResult.findByStudent(req.student.id);
  res.json({ results });
}

// GET /api/history/:id
async function historyDetail(req, res) {
  const result = await QuizResult.findById(Number(req.params.id));
  if (!result || result.studentId !== req.student.id) {
    return res.status(404).json({ error: 'Natija topilmadi' });
  }
  delete result.student;
  return res.json({ result });
}

module.exports = {
  me,
  join,
  courses,
  courseDetail,
  start,
  answer,
  finish,
  leaderboard,
  history,
  historyDetail,
  finalizeStaleSessions,
};
