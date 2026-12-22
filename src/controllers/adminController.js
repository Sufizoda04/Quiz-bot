const prisma = require('../database/connection');
const config = require('../config/default');
const bot = require('../core/bot');
const Student = require('../models/Student');
const Question = require('../models/Question');
const Course = require('../models/Course');
const QuizResult = require('../models/QuizResult');
const Setting = require('../models/Setting');
const botController = require('./botController');
const { avatarUrl } = require('./avatarController');

class ValidationError extends Error {
  constructor(message) {
    super(message);
    this.status = 400;
  }
}

function str(v) {
  return typeof v === 'string' ? v.trim() : '';
}

function idParam(req, name = 'id') {
  const id = Number(req.params[name]);
  if (!Number.isInteger(id) || id <= 0) throw new ValidationError("Noto'g'ri ID");
  return id;
}

function notFound(res, what) {
  return res.status(404).json({ error: `${what} topilmadi` });
}

// ---------- Kiritilgan ma'lumotlarni tekshirish ----------

function parseCourse(body) {
  const data = {
    title: str(body.title),
    description: str(body.description) || null,
    emoji: str(body.emoji).slice(0, 8) || '📖',
    unitName: (str(body.unitName) || 'mavzu').toLowerCase().slice(0, 20),
    sortOrder: Number.isInteger(Number(body.sortOrder)) ? Number(body.sortOrder) : 0,
    isActive: body.isActive !== false,
  };
  if (!data.title) throw new ValidationError('Darslik nomini kiriting');
  return data;
}

function parseTopic(body) {
  const data = { number: Number(body.number), title: str(body.title) };
  if (!Number.isInteger(data.number) || data.number < 0) throw new ValidationError('Mavzu raqamini kiriting (0 — muqaddima)');
  if (!data.title) throw new ValidationError('Mavzu nomini kiriting');
  return data;
}

function parseQuestion(body) {
  const data = {
    topicId: Number(body.topicId),
    text: str(body.text),
    optionA: str(body.optionA),
    optionB: str(body.optionB),
    optionC: str(body.optionC),
    optionD: str(body.optionD),
    correctAnswer: str(body.correctAnswer).toUpperCase(),
    timeLimit: Number(body.timeLimit) || config.defaultTimeLimit,
  };
  if (!data.topicId) throw new ValidationError('Mavzuni tanlang');
  if (!data.text) throw new ValidationError('Savol matnini kiriting');
  if (!data.optionA || !data.optionB || !data.optionC || !data.optionD) {
    throw new ValidationError("4 ta variantning hammasini to'ldiring");
  }
  if (!Question.LETTERS.includes(data.correctAnswer)) {
    throw new ValidationError("To'g'ri javobni tanlang (A, B, C yoki D)");
  }
  if (data.timeLimit < 5 || data.timeLimit > 120) {
    throw new ValidationError("Vaqt chegarasi 5–120 soniya oralig'ida bo'lsin");
  }
  return data;
}

function studentRow(s) {
  return {
    id: s.id,
    telegramId: s.telegramId,
    name: Student.displayName(s),
    username: s.username,
    phone: s.phone,
    status: Student.statusOf(s),
    avatar: avatarUrl(s.id),
  };
}

// ---------- Umumiy ----------

async function login(req, res) {
  res.json({ ok: true });
}

async function stats(req, res) {
  const [
    students,
    active,
    pending,
    blocked,
    results,
    questions,
    courses,
    topics,
    openTopics,
    tokens,
    questionsPerQuiz,
    passPercent,
  ] = await Promise.all([
    prisma.student.count(),
    prisma.student.count({ where: { isApproved: true, isBlocked: false } }),
    prisma.student.count({ where: { isApproved: false, isBlocked: false } }),
    prisma.student.count({ where: { isBlocked: true } }),
    prisma.quizResult.count(),
    prisma.question.count(),
    prisma.course.count(),
    prisma.topic.count(),
    // Kamida bitta o'quvchiga (yoki hammaga) ochilgan mavzular — Bosh paneldagi "Birinchi qadamlar" uchun
    prisma.topic.count({ where: { OR: [{ openForAll: true }, { access: { some: {} } }] } }),
    prisma.student.aggregate({ _sum: { totalTokens: true } }),
    Setting.getQuestionsPerQuiz(),
    Setting.getPassPercent(),
  ]);
  res.json({
    students,
    active,
    pending,
    blocked,
    results,
    questions,
    courses,
    topics,
    openTopics,
    questionsPerQuiz,
    passPercent,
    totalTokens: tokens._sum.totalTokens || 0,
  });
}

// ---------- Darsliklar ----------

async function courses(req, res) {
  const list = await Course.listCourses();
  res.json({
    courses: list.map((c) => ({
      id: c.id,
      title: c.title,
      description: c.description,
      emoji: c.emoji,
      unitName: c.unitName,
      sortOrder: c.sortOrder,
      isActive: c.isActive,
      topicCount: c.topics.length,
      questionCount: c.topics.reduce((sum, t) => sum + t._count.questions, 0),
      openForAllCount: c.topics.filter((t) => t.openForAll).length,
      // hammaga yoki kamida bitta o'quvchiga ochilgan mavzular
      openTopicCount: c.topics.filter((t) => t.openForAll || t._count.access > 0).length,
      grantCount: c.topics.reduce((sum, t) => sum + t._count.access, 0),
    })),
  });
}

async function createCourse(req, res) {
  const course = await Course.createCourse(parseCourse(req.body));
  res.status(201).json({ course });
}

async function updateCourse(req, res) {
  const course = await Course.updateCourse(idParam(req), parseCourse(req.body));
  res.json({ course });
}

async function deleteCourse(req, res) {
  await Course.deleteCourse(idParam(req));
  res.json({ ok: true });
}

// ---------- Mavzular ----------

async function courseTopics(req, res) {
  const course = await Course.findCourse(idParam(req));
  if (!course) return notFound(res, 'Darslik');
  const [topics, activeStudents, passPercent] = await Promise.all([
    Course.listTopics(course.id),
    prisma.student.count({ where: { isApproved: true, isBlocked: false } }),
    Setting.getPassPercent(),
  ]);
  return res.json({
    course,
    activeStudents,
    passPercent,
    topics: topics.map((t) => ({
      id: t.id,
      number: t.number,
      title: t.title,
      label: Course.topicLabel(t, course),
      openForAll: t.openForAll,
      openedAt: t.openedAt,
      questionCount: t._count.questions,
      accessCount: t._count.access,
    })),
  });
}

async function createTopic(req, res) {
  const courseId = idParam(req);
  const topic = await Course.createTopic({ ...parseTopic(req.body), courseId });
  res.status(201).json({ topic });
}

async function updateTopic(req, res) {
  const topic = await Course.updateTopic(idParam(req), parseTopic(req.body));
  res.json({ topic });
}

async function deleteTopic(req, res) {
  await Course.deleteTopic(idParam(req));
  res.json({ ok: true });
}

// ---------- Mavzu ruxsatlari ----------

async function topicAccess(req, res) {
  const topic = await Course.findTopic(idParam(req));
  if (!topic) return notFound(res, 'Mavzu');
  const [students, grants] = await Promise.all([
    prisma.student.findMany({ where: { isApproved: true }, orderBy: [{ firstName: 'asc' }, { id: 'asc' }] }),
    prisma.topicAccess.findMany({ where: { topicId: topic.id }, select: { studentId: true } }),
  ]);
  const granted = new Set(grants.map((g) => g.studentId));
  return res.json({
    topic: {
      id: topic.id,
      number: topic.number,
      title: topic.title,
      label: Course.topicLabel(topic, topic.course),
      openForAll: topic.openForAll,
      course: { id: topic.course.id, title: topic.course.title, emoji: topic.course.emoji },
    },
    students: students.map((s) => ({ ...studentRow(s), hasAccess: granted.has(s.id) })),
  });
}

function idList(value) {
  return [...new Set(value.map(Number).filter((n) => Number.isInteger(n) && n > 0))];
}

async function updateTopicAccess(req, res) {
  const topic = await Course.findTopic(idParam(req));
  if (!topic) return notFound(res, 'Mavzu');
  const openForAll = Boolean(req.body.openForAll);
  const studentIds = Array.isArray(req.body.studentIds) ? idList(req.body.studentIds) : [];
  const knownIds = Array.isArray(req.body.knownIds) ? idList(req.body.knownIds) : null;
  const notify = req.body.notify !== false;

  const change = await Course.setTopicAccess(topic.id, { openForAll, studentIds, knownIds });

  let notified = 0;
  if (notify) {
    let targets = [];
    if (change.becameOpenForAll) {
      const had = new Set(change.previouslyGranted);
      targets = (await prisma.student.findMany({ where: { isApproved: true, isBlocked: false } })).filter(
        (s) => !had.has(s.id),
      );
    } else if (change.added.length && !openForAll) {
      targets = await prisma.student.findMany({ where: { id: { in: change.added }, isApproved: true, isBlocked: false } });
    }
    if (targets.length) notified = await botController.notifyTopicOpened(targets, topic, topic.course);
  }
  return res.json({ ok: true, added: change.added.length, removed: change.removed.length, notified });
}

// ---------- O'quvchilar ----------

async function students(req, res) {
  const list = await Student.findAllWithRank();
  res.json({ students: list.map((s) => ({ ...s, avatar: avatarUrl(s.id) })) });
}

async function studentDetail(req, res) {
  const id = idParam(req);
  const student = await Student.findById(id);
  if (!student) return notFound(res, "O'quvchi");
  const [rank, results, courseList, granted, progress, passPercent] = await Promise.all([
    Student.getRank(id),
    QuizResult.findByStudent(id),
    prisma.course.findMany({
      orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }],
      include: { topics: { orderBy: { number: 'asc' }, include: { _count: { select: { questions: true } } } } },
    }),
    Course.grantedTopicIds(id),
    QuizResult.progressByStudent(id),
    Setting.getPassPercent(),
  ]);
  return res.json({
    passPercent,
    student: {
      ...student,
      name: Student.displayName(student),
      rank,
      status: Student.statusOf(student),
      avatar: avatarUrl(student.id),
    },
    results,
    courses: courseList.map((c) => ({
      id: c.id,
      title: c.title,
      emoji: c.emoji,
      isActive: c.isActive,
      topics: c.topics.map((t) => ({
        id: t.id,
        number: t.number,
        title: t.title,
        label: Course.topicLabel(t, c),
        questionCount: t._count.questions,
        openForAll: t.openForAll,
        granted: granted.has(t.id),
        progress: progress[t.id] || null,
      })),
    })),
  });
}

// PATCH /students/:id { isApproved?, isBlocked? }
async function updateStudent(req, res) {
  const id = idParam(req);
  let student = await Student.findById(id);
  if (!student) return notFound(res, "O'quvchi");
  if (typeof req.body.isApproved === 'boolean') student = await Student.setApproval(id, req.body.isApproved);
  if (typeof req.body.isBlocked === 'boolean') student = await Student.setBlocked(id, req.body.isBlocked);
  return res.json({ student: { ...studentRow(student) } });
}

async function deleteStudent(req, res) {
  await Student.remove(idParam(req));
  res.json({ ok: true });
}

// PUT /students/:id/access { topicId, open, notify }
async function setStudentAccess(req, res) {
  const id = idParam(req);
  const student = await Student.findById(id);
  if (!student) return notFound(res, "O'quvchi");
  const topic = await Course.findTopic(Number(req.body.topicId));
  if (!topic) return notFound(res, 'Mavzu');
  const open = Boolean(req.body.open);
  const changed = await Course.setStudentAccess(id, topic.id, open);
  let notified = 0;
  if (changed && open && req.body.notify !== false && student.isApproved && !student.isBlocked) {
    notified = await botController.notifyTopicOpened([student], topic, topic.course);
  }
  return res.json({ ok: true, changed, notified });
}

// POST /students/:id/open-next { courseId, notify }
async function openNextForStudent(req, res) {
  const id = idParam(req);
  const student = await Student.findById(id);
  if (!student) return notFound(res, "O'quvchi");
  const next = await Course.nextLockedTopic(id, Number(req.body.courseId));
  if (!next) return res.status(400).json({ error: "Bu darslikda ochilmagan (savoli bor) mavzu qolmagan" });
  await Course.setStudentAccess(id, next.id, true);
  const topic = await Course.findTopic(next.id);
  let notified = 0;
  if (req.body.notify !== false && student.isApproved && !student.isBlocked) {
    notified = await botController.notifyTopicOpened([student], topic, topic.course);
  }
  return res.json({ ok: true, topic: { id: topic.id, label: Course.topicLabel(topic, topic.course), title: topic.title }, notified });
}

// ---------- Natijalar ----------

async function results(req, res) {
  const [list, passPercent] = await Promise.all([QuizResult.findAll(), Setting.getPassPercent()]);
  res.json({
    passPercent,
    results: list.map((r) => ({ ...r, studentName: Student.displayName(r.student), studentAvatar: avatarUrl(r.studentId) })),
  });
}

async function resultDetail(req, res) {
  const result = await QuizResult.findById(idParam(req));
  if (!result) return notFound(res, 'Natija');
  return res.json({ result: { ...result, studentName: Student.displayName(result.student) } });
}

// ---------- Savollar ----------

async function questions(req, res) {
  const topicId = Number(req.query.topicId) || undefined;
  const courseId = Number(req.query.courseId) || undefined;
  res.json({ questions: await Question.findAll({ topicId, courseId }) });
}

async function createQuestion(req, res) {
  const question = await Question.create(parseQuestion(req.body));
  res.status(201).json({ question });
}

async function updateQuestion(req, res) {
  const question = await Question.update(idParam(req), parseQuestion(req.body));
  res.json({ question });
}

async function deleteQuestion(req, res) {
  await Question.remove(idParam(req));
  res.json({ ok: true });
}

// POST /questions/bulk { topicId, text, preview } — ko'plab savollarni matndan qo'shish
async function bulkQuestions(req, res) {
  const topic = await Course.findTopic(Number(req.body.topicId));
  if (!topic) return notFound(res, 'Mavzu');
  const { questions: parsed, errors } = Question.parseBulk(req.body.text);
  if (req.body.preview || errors.length || !parsed.length) {
    return res.status(errors.length || !parsed.length ? 400 : 200).json({
      count: parsed.length,
      errors: parsed.length ? errors : errors.length ? errors : ['Savol topilmadi'],
      questions: parsed.slice(0, 3),
    });
  }
  const timeLimit = Number(req.body.timeLimit) || config.defaultTimeLimit;
  await Question.createMany(parsed.map((q) => ({ ...q, topicId: topic.id, timeLimit })));
  return res.status(201).json({ count: parsed.length });
}

// ---------- Sozlamalar ----------

async function settings(req, res) {
  const [accessCode, questionsPerQuiz, passPercent] = await Promise.all([
    Setting.getAccessCode(),
    Setting.getQuestionsPerQuiz(),
    Setting.getPassPercent(),
  ]);
  let botUsername = null;
  try {
    botUsername = (bot.botInfo || (await bot.telegram.getMe())).username;
  } catch {
    // Telegram vaqtincha javob bermasa ham sozlamalar ochilaveradi
  }
  res.json({
    accessCode,
    questionsPerQuiz,
    passPercent,
    botUsername,
    webAppUrl: config.webAppUrl,
    tokensPerCorrect: config.tokensPerCorrect,
    timeLimit: config.defaultTimeLimit,
    tokensOnlyFirstAttempt: config.tokensOnlyFirstAttempt,
    maxAccessAttempts: config.maxAccessAttempts,
    accessLockMinutes: config.accessLockMinutes,
  });
}

// PUT /settings { accessCode?, regenerateCode?, questionsPerQuiz?, passPercent? }
async function updateSettings(req, res) {
  const out = {};
  if (req.body.regenerateCode) out.accessCode = await Setting.regenerateAccessCode();
  else if (req.body.accessCode !== undefined) out.accessCode = await Setting.setAccessCode(req.body.accessCode);
  if (req.body.questionsPerQuiz !== undefined) out.questionsPerQuiz = await Setting.setQuestionsPerQuiz(req.body.questionsPerQuiz);
  if (req.body.passPercent !== undefined) out.passPercent = await Setting.setPassPercent(req.body.passPercent);
  res.json({ ok: true, ...out });
}

module.exports = {
  login,
  stats,
  courses,
  createCourse,
  updateCourse,
  deleteCourse,
  courseTopics,
  createTopic,
  updateTopic,
  deleteTopic,
  topicAccess,
  updateTopicAccess,
  students,
  studentDetail,
  updateStudent,
  deleteStudent,
  setStudentAccess,
  openNextForStudent,
  results,
  resultDetail,
  questions,
  createQuestion,
  updateQuestion,
  deleteQuestion,
  bulkQuestions,
  settings,
  updateSettings,
};
