const prisma = require('../database/connection');

const studentSelect = {
  id: true,
  telegramId: true,
  firstName: true,
  lastName: true,
  username: true,
  phone: true,
};

async function create(tx, data) {
  return tx.quizResult.create({ data });
}

async function hasAttempt(studentId, hadithId) {
  const count = await prisma.quizResult.count({ where: { studentId, hadithId } });
  return count > 0;
}

async function findByStudent(studentId, { withAnswers = false } = {}) {
  return prisma.quizResult.findMany({
    where: { studentId },
    orderBy: { completedAt: 'desc' },
    omit: withAnswers ? undefined : { answers: true },
  });
}

// O'quvchi qaysi hadislarni ishlagan: { hadithId: { attempts, bestScore, tokens } }
async function progressByStudent(studentId) {
  const rows = await prisma.quizResult.groupBy({
    by: ['hadithId'],
    where: { studentId, hadithId: { not: null } },
    _count: { _all: true },
    _max: { score: true, correctCount: true },
    _sum: { tokensEarned: true },
  });
  const map = {};
  rows.forEach((r) => {
    map[r.hadithId] = {
      attempts: r._count._all,
      bestScore: r._max.score,
      bestCorrect: r._max.correctCount,
      tokens: r._sum.tokensEarned || 0,
    };
  });
  return map;
}

async function findAll({ take = 300 } = {}) {
  return prisma.quizResult.findMany({
    orderBy: { completedAt: 'desc' },
    take,
    omit: { answers: true },
    include: { student: { select: studentSelect } },
  });
}

async function findById(id) {
  return prisma.quizResult.findUnique({
    where: { id },
    include: { student: { select: studentSelect } },
  });
}

async function findBySessionId(sessionId) {
  if (!sessionId) return null;
  return prisma.quizResult.findUnique({ where: { sessionId } });
}

// ---------- Ishlanayotgan test sessiyalari ----------

async function createSession(data) {
  return prisma.quizSession.create({ data });
}

async function findSession(id) {
  if (!id) return null;
  return prisma.quizSession.findUnique({ where: { id } });
}

async function findOpenSessions(studentId) {
  return prisma.quizSession.findMany({ where: { studentId } });
}

async function findStaleSessions(olderThan) {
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
