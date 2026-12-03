const prisma = require('../database/connection');

const LETTERS = ['A', 'B', 'C', 'D'];

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function options(q) {
  return { A: q.optionA, B: q.optionB, C: q.optionC, D: q.optionD };
}

// ---------- Hadislar (bo'limlar) ----------

async function listHadiths({ onlyOpen = false } = {}) {
  return prisma.hadith.findMany({
    where: onlyOpen ? { isOpen: true } : undefined,
    orderBy: { number: 'asc' },
    include: { _count: { select: { questions: true, results: true } } },
  });
}

async function findHadith(id) {
  return prisma.hadith.findUnique({ where: { id } });
}

async function createHadith(data) {
  return prisma.hadith.create({ data });
}

async function updateHadith(id, data) {
  return prisma.hadith.update({ where: { id }, data });
}

async function setHadithOpen(id, isOpen) {
  return prisma.hadith.update({
    where: { id },
    data: { isOpen, openedAt: isOpen ? new Date() : null },
  });
}

async function deleteHadith(id) {
  return prisma.hadith.delete({ where: { id } });
}

// ---------- Savollar ----------

async function findAll({ hadithId } = {}) {
  return prisma.question.findMany({
    where: hadithId ? { hadithId } : undefined,
    orderBy: [{ hadith: { number: 'asc' } }, { id: 'asc' }],
    include: { hadith: { select: { id: true, number: true, title: true } } },
  });
}

async function findById(id) {
  return prisma.question.findUnique({ where: { id } });
}

async function create(data) {
  return prisma.question.create({ data });
}

async function update(id, data) {
  return prisma.question.update({ where: { id }, data });
}

async function remove(id) {
  return prisma.question.delete({ where: { id } });
}

// Hadis testining barcha savollari, aralash tartibda
async function getQuizQuestions(hadithId) {
  const list = await prisma.question.findMany({ where: { hadithId } });
  return shuffle(list);
}

module.exports = {
  LETTERS,
  options,
  listHadiths,
  findHadith,
  createHadith,
  updateHadith,
  setHadithOpen,
  deleteHadith,
  findAll,
  findById,
  create,
  update,
  remove,
  getQuizQuestions,
};
