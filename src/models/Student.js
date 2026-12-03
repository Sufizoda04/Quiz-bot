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

async function setPhone(user, phone) {
  const telegramId = BigInt(user.id);
  return prisma.student.upsert({
    where: { telegramId },
    update: { phone },
    create: { telegramId, phone, ...profileFields(user) },
  });
}

// Test ishlagan o'quvchilarning to'liq reytingi
async function getRanking() {
  const list = await prisma.student.findMany({
    where: { attempts: { gt: 0 } },
    orderBy: RANK_ORDER,
  });
  return list.map((s, i) => ({ ...s, rank: i + 1, name: displayName(s) }));
}

async function getRank(studentId) {
  const ranking = await getRanking();
  const found = ranking.find((s) => s.id === studentId);
  return found ? found.rank : null;
}

// Barcha o'quvchilar (test ishlamaganlar ham) + o'rni
async function findAllWithRank() {
  const [all, ranking] = await Promise.all([
    prisma.student.findMany({ orderBy: RANK_ORDER }),
    getRanking(),
  ]);
  const rankMap = new Map(ranking.map((s) => [s.id, s.rank]));
  return all.map((s) => ({ ...s, name: displayName(s), rank: rankMap.get(s.id) || null }));
}

async function findById(id) {
  return prisma.student.findUnique({ where: { id } });
}

// Test natijasini o'quvchi hisobiga qo'shish (tranzaksiya ichida)
async function applyQuizResult(tx, studentId, { correct, wrong, pass, tokens }) {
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

module.exports = {
  displayName,
  calcTokens,
  upsertFromTelegram,
  setPhone,
  getRanking,
  getRank,
  findAllWithRank,
  findById,
  applyQuizResult,
};
