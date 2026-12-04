const prisma = require('../database/connection');
const config = require('../config/default');

// Reyting tartibi: ko'p token → ko'p to'g'ri javob → kam pass → avval ro'yxatdan o'tgan
const RANK_ORDER = [
  { totalTokens: 'desc' },
  { totalCorrect: 'desc' },
  { totalPass: 'asc' },
  { createdAt: 'asc' },
];

function displayName(s) {
  const full = [s.firstName, s.lastName].filter(Boolean).join(' ').trim();
  if (full) return full;
  if (s.username) return `@${s.username}`;
  return "O'quvchi";
}

function calcTokens(correctCount) {
  return correctCount * config.tokensPerCorrect;
}

function profileFields(user) {
  return {
    firstName: user.first_name || null,
    lastName: user.last_name || null,
    username: user.username || null,
  };
}

async function upsertFromTelegram(user) {
  const telegramId = BigInt(user.id);
  const data = profileFields(user);
  return prisma.student.upsert({
    where: { telegramId },
    update: data,
    create: { telegramId, ...data },
  });
}

// Faqat ism o'zgargan bo'lsa yoziladi (har so'rovda bazaga yozmaslik uchun)
async function findOrCreateFromTelegram(user) {
  const telegramId = BigInt(user.id);
  const data = profileFields(user);
  const found = await prisma.student.findUnique({ where: { telegramId } });
  if (found && found.firstName === data.firstName && found.lastName === data.lastName && found.username === data.username) {
    return found;
  }
  return upsertFromTelegram(user);
}

async function setPhone(user, phone) {
  const telegramId = BigInt(user.id);
  return prisma.student.upsert({
    where: { telegramId },
    update: { phone },
    create: { telegramId, phone, ...profileFields(user) },
  });
}

// Test ishlagan (bloklanmagan) o'quvchilarning to'liq reytingi
async function getRanking() {
  const list = await prisma.student.findMany({
    where: { attempts: { gt: 0 }, isBlocked: false },
    orderBy: RANK_ORDER,
  });
  return list.map((s, i) => ({ ...s, rank: i + 1, name: displayName(s) }));
}

async function getRank(studentId) {
  const ranking = await getRanking();
  const found = ranking.find((s) => s.id === studentId);
  return found ? found.rank : null;
}

function statusOf(s) {
  if (s.isBlocked) return 'blocked';
  if (s.isApproved) return 'active';
  return 'pending';
}

// Barcha o'quvchilar (test ishlamaganlar ham) + o'rni va holati
async function findAllWithRank() {
  const [all, ranking] = await Promise.all([
    prisma.student.findMany({ orderBy: RANK_ORDER }),
    getRanking(),
  ]);
  const rankMap = new Map(ranking.map((s) => [s.id, s.rank]));
  return all.map((s) => ({ ...s, name: displayName(s), rank: rankMap.get(s.id) || null, status: statusOf(s) }));
}

function findById(id) {
  return prisma.student.findUnique({ where: { id } });
}

// Test natijasini o'quvchi hisobiga qo'shish (tranzaksiya ichida)
function applyQuizResult(tx, studentId, { correct, wrong, pass, tokens }) {
  return tx.student.update({
    where: { id: studentId },
    data: {
      totalTokens: { increment: tokens },
      totalCorrect: { increment: correct },
      totalWrong: { increment: wrong },
      totalPass: { increment: pass },
      attempts: { increment: 1 },
    },
  });
}

// ---------- Kirish paroli ----------

function accessState(s) {
  const locked = s.lockedUntil && new Date(s.lockedUntil) > new Date() ? s.lockedUntil : null;
  return { approved: s.isApproved && !s.isBlocked, blocked: s.isBlocked, lockedUntil: locked };
}

// Parolni tekshirish. Natija: { ok, student } | { blocked } | { lockedUntil } | { attemptsLeft }
async function tryAccessCode(student, code, correctCode) {
  if (student.isBlocked) return { ok: false, blocked: true };
  if (student.isApproved) return { ok: true, student };

  const now = new Date();
  if (student.lockedUntil && new Date(student.lockedUntil) > now) return { ok: false, lockedUntil: student.lockedUntil };

  if (code && code === correctCode) {
    const updated = await prisma.student.update({
      where: { id: student.id },
      data: { isApproved: true, approvedAt: now, failedAttempts: 0, lockedUntil: null },
    });
    return { ok: true, student: updated };
  }

  const failed = (student.failedAttempts || 0) + 1;
  if (failed >= config.maxAccessAttempts) {
    const lockedUntil = new Date(now.getTime() + config.accessLockMinutes * 60 * 1000);
    await prisma.student.update({ where: { id: student.id }, data: { failedAttempts: 0, lockedUntil } });
    return { ok: false, lockedUntil };
  }
  await prisma.student.update({ where: { id: student.id }, data: { failedAttempts: failed } });
  return { ok: false, attemptsLeft: config.maxAccessAttempts - failed };
}

function setApproval(id, approved) {
  return prisma.student.update({
    where: { id },
    data: approved
      ? { isApproved: true, approvedAt: new Date(), failedAttempts: 0, lockedUntil: null }
      : { isApproved: false, approvedAt: null },
  });
}

function setBlocked(id, blocked) {
  return prisma.student.update({ where: { id }, data: { isBlocked: blocked } });
}

function remove(id) {
  return prisma.student.delete({ where: { id } });
}

module.exports = {
  displayName,
  calcTokens,
  upsertFromTelegram,
  findOrCreateFromTelegram,
  setPhone,
  getRanking,
  getRank,
  statusOf,
  findAllWithRank,
  findById,
  applyQuizResult,
  accessState,
  tryAccessCode,
  setApproval,
  setBlocked,
  remove,
};
