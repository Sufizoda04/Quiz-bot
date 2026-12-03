const prisma = require('../database/connection');
const config = require('../config/default');
const Student = require('../models/Student');
const Question = require('../models/Question');
const QuizResult = require('../models/QuizResult');
const botController = require('./botController');

// Test sessiyalari bazada saqlanadi — Vercel serverless'da ham, lokal serverda ham bir xil ishlaydi.

function publicStudent(s, rank) {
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

function resultPayload(result, student, rank) {
  return {
    resultId: result.id,
    hadithNumber: result.hadithNumber,
    hadithTitle: result.hadithTitle,
    correctCount: result.correctCount,
    wrongCount: result.wrongCount,
    passCount: result.passCount,
    tokensEarned: result.tokensEarned,
    totalQuestions: result.totalQuestions,
    score: result.score,
    isFirstAttempt: result.isFirstAttempt,
    totalTokens: student ? student.totalTokens : 0,
    rank,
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

// Allaqachon saqlangan natija (takroriy "yakunlash" so'rovlari uchun)
async function existingResult(sessionId, studentId) {
  const result = await QuizResult.findBySessionId(sessionId);
  if (!result || (studentId && result.studentId !== studentId)) return null;
  const [student, rank] = await Promise.all([
    Student.findById(result.studentId),
    Student.getRank(result.studentId),
  ]);
  return resultPayload(result, student, rank);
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

  const hadith = await prisma.hadith.findUnique({ where: { id: session.hadithId } });
  const count = (status) => answers.filter((a) => a.status === status).length;
  const correctCount = count('correct');
  const wrongCount = count('wrong');
  const passCount = count('pass');
  const totalQuestions = answers.length;
  const tokensEarned = awardsTokens(session.isFirstAttempt) ? Student.calcTokens(correctCount) : 0;
  const score = totalQuestions ? Math.round((correctCount / totalQuestions) * 100) : 0;

  let saved;
  try {
    saved = await prisma.$transaction(async (tx) => {
      const result = await QuizResult.create(tx, {
        sessionId: session.id,
        studentId: session.studentId,
        hadithId: session.hadithId,
        hadithNumber: hadith ? hadith.number : null,
        hadithTitle: hadith ? hadith.title : null,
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
      return { result, student };
    });
  } catch (err) {
    // Parallel so'rov natijani allaqachon saqlagan
    if (err.code === 'P2002') return existingResult(session.id);
    throw err;
  }

  const rank = await Student.getRank(saved.student.id);
  const payload = resultPayload(saved.result, saved.student, rank);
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

// GET /api/me
async function me(req, res) {
  const [fresh, rank] = await Promise.all([Student.findById(req.student.id), Student.getRank(req.student.id)]);
  res.json({
    student: publicStudent(fresh || req.student, rank),
    settings: {
      bookTitle: config.bookTitle,
      tokensPerCorrect: config.tokensPerCorrect,
      timeLimit: config.defaultTimeLimit,
      tokensOnlyFirstAttempt: config.tokensOnlyFirstAttempt,
    },
  });
}

// GET /api/hadiths — barcha hadislar (yopiqlari qulf bilan) + o'quvchi progressi
async function hadiths(req, res) {
  const [list, progress] = await Promise.all([
    Question.listHadiths(),
    QuizResult.progressByStudent(req.student.id),
  ]);
  res.json({
    hadiths: list.map((h) => ({
      id: h.id,
      number: h.number,
      title: h.title,
      isOpen: h.isOpen,
      openedAt: h.openedAt,
      questionCount: h._count.questions,
      progress: progress[h.id] || null,
    })),
  });
}

// POST /api/quiz/start { hadithId }
async function start(req, res) {
  const hadithId = Number(req.body && req.body.hadithId);
  const hadith = hadithId ? await Question.findHadith(hadithId) : null;
  if (!hadith) return res.status(404).json({ error: 'Hadis topilmadi' });
  if (!hadith.isOpen) return res.status(403).json({ error: '🔒 Bu hadis testi hali ochilmagan' });

  const questions = await Question.getQuizQuestions(hadith.id);
  if (!questions.length) return res.status(404).json({ error: "Bu hadis uchun savollar hali qo'shilmagan" });

  // Tugallanmay tashlab ketilgan oldingi test natija sifatida saqlanadi (qolgan savollar — pass)
  const unfinished = await QuizResult.findOpenSessions(req.student.id);
  for (const old of unfinished) {
    await finalizeSession(old);
  }

  const isFirstAttempt = !(await QuizResult.hasAttempt(req.student.id, hadith.id));
  const session = await QuizResult.createSession({
    studentId: req.student.id,
    hadithId: hadith.id,
    questionIds: questions.map((q) => q.id),
    isFirstAttempt,
    shownAt: new Date(),
  });

  return res.json({
    sessionId: session.id,
    hadith: { id: hadith.id, number: hadith.number, title: hadith.title },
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
  hadiths,
  start,
  answer,
  finish,
  leaderboard,
  history,
  historyDetail,
  finalizeStaleSessions,
};
