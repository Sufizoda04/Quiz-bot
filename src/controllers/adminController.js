const prisma = require('../database/connection');
const config = require('../config/default');
const Student = require('../models/Student');
const Question = require('../models/Question');
const QuizResult = require('../models/QuizResult');

class ValidationError extends Error {
  constructor(message) {
    super(message);
    this.status = 400;
  }
}

function str(v) {
  return typeof v === 'string' ? v.trim() : '';
}

function parseQuestion(body) {
  const data = {
    hadithId: Number(body.hadithId),
    text: str(body.text),
    optionA: str(body.optionA),
    optionB: str(body.optionB),
    optionC: str(body.optionC),
    optionD: str(body.optionD),
    correctAnswer: str(body.correctAnswer).toUpperCase(),
    timeLimit: Number(body.timeLimit) || config.defaultTimeLimit,
  };
  if (!data.hadithId) throw new ValidationError('Hadisni tanlang');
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

function parseHadith(body) {
  const data = { number: Number(body.number), title: str(body.title) };
  if (!Number.isInteger(data.number) || data.number < 0) throw new ValidationError('Hadis raqamini kiriting');
  if (!data.title) throw new ValidationError('Hadis nomini kiriting');
  return data;
}

// POST /api/admin/login
async function login(req, res) {
  res.json({ ok: true });
}

// GET /api/admin/stats
async function stats(req, res) {
  const [students, activeStudents, results, questions, hadiths, openHadiths, tokens] = await Promise.all([
    prisma.student.count(),
    prisma.student.count({ where: { attempts: { gt: 0 } } }),
    prisma.quizResult.count(),
    prisma.question.count(),
    prisma.hadith.count(),
    prisma.hadith.count({ where: { isOpen: true } }),
    prisma.student.aggregate({ _sum: { totalTokens: true } }),
  ]);
  res.json({
    students,
    activeStudents,
    results,
    questions,
    hadiths,
    openHadiths,
    totalTokens: tokens._sum.totalTokens || 0,
  });
}

// ---------- O'quvchilar ----------

async function students(req, res) {
  res.json({ students: await Student.findAllWithRank() });
}

async function studentDetail(req, res) {
  const id = Number(req.params.id);
  const student = await Student.findById(id);
  if (!student) return res.status(404).json({ error: "O'quvchi topilmadi" });
  const [rank, results] = await Promise.all([Student.getRank(id), QuizResult.findByStudent(id)]);
  return res.json({ student: { ...student, name: Student.displayName(student), rank }, results });
}

// ---------- Natijalar ----------

async function results(req, res) {
  const list = await QuizResult.findAll();
  res.json({
    results: list.map((r) => ({ ...r, studentName: Student.displayName(r.student) })),
  });
}

async function resultDetail(req, res) {
  const result = await QuizResult.findById(Number(req.params.id));
  if (!result) return res.status(404).json({ error: 'Natija topilmadi' });
  return res.json({ result: { ...result, studentName: Student.displayName(result.student) } });
}

// ---------- Hadislar ----------

async function hadiths(req, res) {
  const [list, completed] = await Promise.all([
    Question.listHadiths(),
    prisma.quizResult.groupBy({ by: ['hadithId', 'studentId'], where: { hadithId: { not: null } } }),
  ]);
  const studentsPerHadith = {};
  completed.forEach((r) => {
    studentsPerHadith[r.hadithId] = (studentsPerHadith[r.hadithId] || 0) + 1;
  });
  res.json({
    hadiths: list.map((h) => ({
      id: h.id,
      number: h.number,
      title: h.title,
      isOpen: h.isOpen,
      openedAt: h.openedAt,
      questionCount: h._count.questions,
      resultCount: h._count.results,
      studentCount: studentsPerHadith[h.id] || 0,
    })),
  });
}

async function createHadith(req, res) {
  const data = parseHadith(req.body);
  const hadith = await Question.createHadith(data);
  res.status(201).json({ hadith });
}

async function updateHadith(req, res) {
  const data = parseHadith(req.body);
  const hadith = await Question.updateHadith(Number(req.params.id), data);
  res.json({ hadith });
}

async function toggleHadith(req, res) {
  const hadith = await Question.setHadithOpen(Number(req.params.id), Boolean(req.body.isOpen));
  res.json({ hadith });
}

async function deleteHadith(req, res) {
  await Question.deleteHadith(Number(req.params.id));
  res.json({ ok: true });
}

// ---------- Savollar ----------

async function questions(req, res) {
  const hadithId = Number(req.query.hadithId) || undefined;
  res.json({ questions: await Question.findAll({ hadithId }) });
}

async function createQuestion(req, res) {
  const question = await Question.create(parseQuestion(req.body));
  res.status(201).json({ question });
}

async function updateQuestion(req, res) {
  const question = await Question.update(Number(req.params.id), parseQuestion(req.body));
  res.json({ question });
}

async function deleteQuestion(req, res) {
  await Question.remove(Number(req.params.id));
  res.json({ ok: true });
}

module.exports = {
  login,
  stats,
  students,
  studentDetail,
  results,
  resultDetail,
  hadiths,
  createHadith,
  updateHadith,
  toggleHadith,
  deleteHadith,
  questions,
  createQuestion,
  updateQuestion,
  deleteQuestion,
};
