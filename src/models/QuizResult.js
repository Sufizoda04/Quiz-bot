const prisma = require('../database/connection');

const studentSelect = {
  id: true,
  telegramId: true,
  firstName: true,
  lastName: true,
  username: true,
  phone: true,
};

function create(tx, data) {
  return tx.quizResult.create({ data });
}

async function hasAttempt(studentId, topicId) {
  const count = await prisma.quizResult.count({ where: { studentId, topicId } });
  return count > 0;
}

function findByStudent(studentId, { withAnswers = false } = {}) {
  return prisma.quizResult.findMany({
    where: { studentId },
    orderBy: { completedAt: 'desc' },
    omit: withAnswers ? undefined : { answers: true },
  });
}

// O'quvchi qaysi mavzularni ishlagan: { topicId: { attempts, bestScore, bestCorrect, tokens } }
async function progressByStudent(studentId) {
  const rows = await prisma.quizResult.groupBy({
    by: ['topicId'],
    where: { studentId, topicId: { not: null } },
    _count: { _all: true },
    _max: { score: true, correctCount: true },
    _sum: { tokensEarned: true },
  });
  const map = {};
  rows.forEach((r) => {
    map[r.topicId] = {
      attempts: r._count._all,
      bestScore: r._max.score,
      bestCorrect: r._max.correctCount,
      tokens: r._sum.tokensEarned || 0,
    };
  });
  return map;
}

function findAll({ take = 300 } = {}) {
  return prisma.quizResult.findMany({
    orderBy: { completedAt: 'desc' },
    take,
    omit: { answers: true },
    include: { student: { select: studentSelect } },
  });
}

function findById(id) {
  return prisma.quizResult.findUnique({
    where: { id },
    include: { student: { select: studentSelect } },
  });
}

function findBySessionId(sessionId) {
  if (!sessionId) return null;
  return prisma.quizResult.findUnique({ where: { sessionId } });
}

// ---------- Ishlanayotgan test sessiyalari ----------

function createSession(data) {
  return prisma.quizSession.create({ data });
}

function findSession(id) {
  if (!id) return null;
  return prisma.quizSession.findUnique({ where: { id } });
}

function findOpenSessions(studentId) {
  return prisma.quizSession.findMany({ where: { studentId } });
}

function findStaleSessions(olderThan) {
  return prisma.quizSession.findMany({
    where: { createdAt: { lt: olderThan } },
    orderBy: { createdAt: 'asc' },
    take: 20,
  });
}

// Keyingi savolga o'tish. Faqat kutilgan savolda turgan bo'lsa yoziladi (ikki marta bosishdan himoya)
async function advanceSession(id, expectedIndex, data) {
  const updated = await prisma.quizSession.updateMany({
    where: { id, currentIndex: expectedIndex },
    data: { ...data, currentIndex: { increment: 1 } },
  });
  return updated.count === 1;
}

module.exports = {
  create,
  hasAttempt,
  findByStudent,
  progressByStudent,
  findAll,
  findById,
  findBySessionId,
  createSession,
  findSession,
  findOpenSessions,
  findStaleSessions,
  advanceSession,
};
