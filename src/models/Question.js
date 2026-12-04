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

function findAll({ topicId, courseId } = {}) {
  let where;
  if (topicId) where = { topicId };
  else if (courseId) where = { topic: { courseId } };
  return prisma.question.findMany({
    where,
    orderBy: [{ topic: { number: 'asc' } }, { id: 'asc' }],
    include: { topic: { select: { id: true, number: true, title: true, courseId: true } } },
  });
}

function findById(id) {
  return prisma.question.findUnique({ where: { id } });
}

function create(data) {
  return prisma.question.create({ data });
}

function createMany(rows) {
  return prisma.question.createMany({ data: rows });
}

function update(id, data) {
  return prisma.question.update({ where: { id }, data });
}

function remove(id) {
  return prisma.question.delete({ where: { id } });
}

// Test uchun savollar: aralash tartibda, kerak bo'lsa ma'lum soni (0 — hammasi)
async function getQuizQuestions(topicId, limit = 0) {
  const list = shuffle(await prisma.question.findMany({ where: { topicId } }));
  return limit > 0 ? list.slice(0, limit) : list;
}

// Ko'plab savollarni matndan o'qish (Aiken formati):
//   Savol matni?
//   A) variant
//   B) variant
//   C) variant
//   D) variant
//   JAVOB: B
// Savollar orasida bo'sh qator bo'ladi. To'g'ri variant oldiga * qo'yish ham mumkin: *B) variant
function parseBulk(text) {
  const blocks = String(text || '')
    .replace(/\r/g, '')
    .split(/\n\s*\n/)
    .map((b) => b.trim())
    .filter(Boolean);
  const questions = [];
  const errors = [];

  blocks.forEach((block, index) => {
    const lines = block.split('\n').map((l) => l.trim()).filter(Boolean);
    const textLines = [];
    const opts = {};
    let answer = null;
    lines.forEach((line) => {
      const opt = line.match(/^(\*?)\s*([A-Da-d])\s*[).:-]\s*(.+)$/);
      const ans = line.match(/^(javob|answer|to'g'ri javob)\s*[:=-]\s*([A-Da-d])\b/i);
      if (ans) answer = ans[2].toUpperCase();
      else if (opt && textLines.length) {
        const letter = opt[2].toUpperCase();
        opts[letter] = opt[3].trim();
        if (opt[1]) answer = letter;
      } else if (!Object.keys(opts).length) textLines.push(line);
    });
    const qText = textLines.join(' ').replace(/^\d+[).]\s*/, '').trim();
    const missing = LETTERS.filter((l) => !opts[l]);
    if (!qText) errors.push(`${index + 1}-savol: savol matni topilmadi`);
    else if (missing.length) errors.push(`${index + 1}-savol: ${missing.join(', ')} variant(lar) yetishmaydi`);
    else if (!answer) errors.push(`${index + 1}-savol: to'g'ri javob ko'rsatilmagan (JAVOB: A)`);
    else {
      questions.push({
        text: qText,
        optionA: opts.A,
        optionB: opts.B,
        optionC: opts.C,
        optionD: opts.D,
        correctAnswer: answer,
      });
    }
  });
  return { questions, errors };
}

module.exports = {
  LETTERS,
  shuffle,
  options,
  findAll,
  findById,
  create,
  createMany,
  update,
  remove,
  getQuizQuestions,
  parseBulk,
};
