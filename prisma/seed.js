const { PrismaClient } = require('@prisma/client');
const data = require('./seed-data');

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

function toQuestion([text, correct, ...wrong]) {
  const opts = shuffle([correct, ...wrong]);
  return {
    text,
    optionA: opts[0],
    optionB: opts[1],
    optionC: opts[2],
    optionD: opts[3],
    correctAnswer: LETTERS[opts.indexOf(correct)],
    timeLimit: 15,
  };
}

async function main() {
  const existing = await prisma.hadith.count();
  if (existing > 0 && !process.argv.includes('--force')) {
    console.log(`ℹ️  Bazada allaqachon ${existing} ta hadis bor — seed o'tkazib yuborildi.`);
    console.log("   Hammasini qaytadan yozish uchun: node prisma/seed.js --force");
    return;
  }

  if (existing > 0) {
    await prisma.question.deleteMany();
    await prisma.hadith.deleteMany();
  }

  let total = 0;
  for (const h of data) {
    await prisma.hadith.create({
      data: {
        number: h.number,
        title: h.title,
        // Darhol sinab ko'rish uchun Muqaddima va 1-hadis ochiq; qolganlarini ustoz ochadi
        isOpen: h.number <= 1,
        openedAt: h.number <= 1 ? new Date() : null,
        questions: { create: h.questions.map(toQuestion) },
      },
    });
    total += h.questions.length;
  }
  console.log(`✅ ${data.length} ta hadis va ${total} ta savol bazaga yozildi.`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
