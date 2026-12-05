// Darslik va uning savollarini fayllardan bazaga yuklash:
//   node scripts/import-questions.js content/qirq-hadis            — yuklash (darslik yashirin bo'lib qoladi)
//   node scripts/import-questions.js content/qirq-hadis --activate — yuklab, o'quvchilarga ko'rsatish
//
// Papkada:
//   course.json — darslik nomi, tavsifi, belgisi, mavzu birligi va mavzular ro'yxati
//   00.js, 01.js ... — har bir mavzuning savollari: [savol, to'g'ri javob, xato 1, xato 2, xato 3]
// Mavzu savollari to'liq almashtiriladi; o'quvchilar natijalari saqlanib qoladi.
const fs = require('fs');
const path = require('path');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();
const LETTERS = ['A', 'B', 'C', 'D'];

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function validate(rows, file) {
  const errors = [];
  const seen = new Set();
  rows.forEach((row, i) => {
    const where = `${path.basename(file)} #${i + 1}`;
    if (!Array.isArray(row) || row.length !== 5) return errors.push(`${where}: 5 ta qism bo'lishi kerak`);
    if (row.some((v) => typeof v !== 'string' || !v.trim())) return errors.push(`${where}: bo'sh qism bor`);
    if (new Set(row.slice(1).map((v) => v.trim().toLowerCase())).size !== 4) errors.push(`${where}: variantlar takrorlangan`);
    if (seen.has(row[0])) errors.push(`${where}: savol takrorlangan`);
    seen.add(row[0]);
    return null;
  });
  return errors;
}

function toQuestion(topicId, [text, correct, ...wrong]) {
  const opts = shuffle([correct, ...wrong]);
  return {
    topicId,
    text: text.trim(),
    optionA: opts[0].trim(),
    optionB: opts[1].trim(),
    optionC: opts[2].trim(),
    optionD: opts[3].trim(),
    correctAnswer: LETTERS[opts.indexOf(correct)],
    timeLimit: 15,
  };
}

async function main() {
  const dir = path.resolve(process.argv[2] || '');
  const activate = process.argv.includes('--activate');
  const meta = JSON.parse(fs.readFileSync(path.join(dir, 'course.json'), 'utf8'));

  const fields = {
    description: meta.description || null,
    emoji: meta.emoji || '📖',
    unitName: meta.unitName || 'mavzu',
    sortOrder: meta.sortOrder || 0,
  };
  let course = await prisma.course.findFirst({ where: { title: meta.title } });
  if (course) course = await prisma.course.update({ where: { id: course.id }, data: fields });
  else course = await prisma.course.create({ data: { title: meta.title, ...fields, isActive: false } });
  console.log(`📚 ${course.emoji} ${course.title} (id: ${course.id})`);

  let total = 0;
  for (const t of meta.topics) {
    const topic = await prisma.topic.upsert({
      where: { courseId_number: { courseId: course.id, number: t.number } },
      update: { title: t.title },
      create: { courseId: course.id, number: t.number, title: t.title },
    });
    const file = path.join(dir, `${String(t.number).padStart(2, '0')}.js`);
    if (!fs.existsSync(file)) {
      console.log(`   ${String(t.number).padStart(2)} · savollar hali yo'q`);
      continue;
    }
    delete require.cache[require.resolve(file)];
    const rows = require(file);
    const errors = validate(rows, file);
    if (errors.length) {
      console.log(`   ❌ ${t.number}: ${errors.join('; ')}`);
      process.exitCode = 1;
      continue;
    }
    await prisma.$transaction([
      prisma.question.deleteMany({ where: { topicId: topic.id } }),
      prisma.question.createMany({ data: rows.map((row) => toQuestion(topic.id, row)) }),
    ]);
    total += rows.length;
    console.log(`   ${String(t.number).padStart(2)} · ${rows.length} ta savol · ${t.title}`);
  }

  if (activate) {
    await prisma.course.update({ where: { id: course.id }, data: { isActive: true } });
    console.log("👁  Darslik o'quvchilarga ochildi");
  }
  console.log(`✅ Jami ${total} ta savol yuklandi`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
