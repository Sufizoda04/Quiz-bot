const { Markup } = require('telegraf');
const bot = require('../core/bot');
const config = require('../config/default');
const Student = require('../models/Student');
const Setting = require('../models/Setting');
const Course = require('../models/Course');

function webAppKeyboard(text = '📚 Testni ochish') {
  if (!config.webAppUrl) return undefined;
  return Markup.inlineKeyboard([Markup.button.webApp(text, config.webAppUrl)]);
}

const BLOCKED_TEXT = "⛔ Sizga botdan foydalanish yopilgan. Ustozingizga murojaat qiling.";

async function askCode(ctx) {
  await ctx.reply(
    "🔐 Bu bot faqat ustoz ruxsat bergan o'quvchilar uchun.\n\n" +
      'Iltimos, ustozingiz bergan *kirish parolini* yuboring:',
    { parse_mode: 'Markdown', ...Markup.removeKeyboard() },
  );
}

async function welcome(ctx, student) {
  const name = Student.displayName(student);
  await ctx.reply(
    `Assalomu alaykum, ${name}! 👋\n\n` +
      `«${config.appName}» — darsliklar bo'yicha savol-javob.\n\n` +
      `⏱ Har bir savolga atigi ${config.defaultTimeLimit} soniya\n` +
      `🪙 Har bir to'g'ri javob — +${config.tokensPerCorrect} token\n` +
      `🔓 Mavzular ustoz ruxsat bergach ochiladi\n` +
      `🏆 Umumiy reytingda o'rningizni kuzating`,
    webAppKeyboard(),
  );

  if (!config.webAppUrl) {
    await ctx.reply("⚠️ Mini App hali ulanmagan. Ustoz serverni to'liq sozlashi kerak.");
  }

  if (!student.phone) {
    await ctx.reply(
      'Ixtiyoriy: ustozingiz sizni tanishi uchun telefon raqamingizni yuborishingiz mumkin 👇',
      Markup.keyboard([[Markup.button.contactRequest('📱 Telefon raqamni yuborish')]])
        .resize()
        .oneTime(),
    );
  }
}

async function start(ctx) {
  const student = await Student.findOrCreateFromTelegram(ctx.from);
  if (student.isBlocked) return ctx.reply(BLOCKED_TEXT);
  if (!student.isApproved) return askCode(ctx);
  return welcome(ctx, student);
}

async function help(ctx) {
  const student = await Student.findOrCreateFromTelegram(ctx.from);
  if (student.isBlocked) return ctx.reply(BLOCKED_TEXT);
  if (!student.isApproved) return askCode(ctx);
  return ctx.reply(
    'ℹ️ Qanday ishlaydi:\n\n' +
      '1. «📚 Testni ochish» tugmasini bosing.\n' +
      '2. Darslikni va sizga ochilgan mavzuni tanlang.\n' +
      `3. Har bir savolga ${config.defaultTimeLimit} soniya beriladi. Vaqt tugasa — Pass.\n` +
      `4. Har bir to'g'ri javob +${config.tokensPerCorrect} token.\n` +
      '5. Natijangiz shu yerga keladi va reytingda ko\'rinadi.',
    webAppKeyboard(),
  );
}

async function fallback(ctx) {
  await ctx.reply('Testni ochish uchun tugmani bosing 👇', webAppKeyboard());
}

// Matnli xabar: tasdiqlanmagan o'quvchi uchun bu — kirish paroli
async function text(ctx) {
  const student = await Student.findOrCreateFromTelegram(ctx.from);
  if (student.isBlocked) return ctx.reply(BLOCKED_TEXT);
  if (student.isApproved) return fallback(ctx);

  const code = Setting.normalizeCode(ctx.message.text);
  if (!code || code.startsWith('/')) return askCode(ctx);

  const r = await Student.tryAccessCode(student, code, await Setting.getAccessCode());
  if (r.ok) {
    await ctx.reply("✅ Parol to'g'ri! Xush kelibsiz.");
    return welcome(ctx, r.student);
  }
  if (r.blocked) return ctx.reply(BLOCKED_TEXT);
  if (r.lockedUntil) {
    const minutes = Math.max(1, Math.ceil((new Date(r.lockedUntil) - Date.now()) / 60000));
    return ctx.reply(`⏳ Juda ko'p xato urinish. ${minutes} daqiqadan keyin qayta urinib ko'ring.`);
  }
  return ctx.reply(`❌ Parol noto'g'ri. Yana ${r.attemptsLeft} ta urinish qoldi.`);
}

async function contact(ctx) {
  const c = ctx.message.contact;
  if (c.user_id && c.user_id !== ctx.from.id) {
    return ctx.reply("Iltimos, o'zingizning raqamingizni yuboring.");
  }
  const student = await Student.setPhone(ctx.from, c.phone_number);
  await ctx.reply("✅ Rahmat! Raqamingiz saqlandi.", Markup.removeKeyboard());
  if (student.isBlocked) return ctx.reply(BLOCKED_TEXT);
  if (!student.isApproved) return askCode(ctx);
  if (config.webAppUrl) await ctx.reply('Testni boshlash uchun tugmani bosing 👇', webAppKeyboard());
  return null;
}

// Ustoz mavzuni ochganda o'quvchilarga xabar (Telegram cheklovi uchun 25 tadan yuboriladi)
async function notifyTopicOpened(students, topic, course) {
  const label = Course.topicLabel(topic, course);
  const message =
    `🔓 Sizga yangi mavzu ochildi!\n\n${course.emoji} ${course.title}\n` +
    `📖 ${label}: «${topic.title}»\n\nTestni ishlash uchun tugmani bosing 👇`;
  let sent = 0;
  for (let i = 0; i < students.length; i += 25) {
    const batch = students.slice(i, i + 25);
    const results = await Promise.allSettled(
      batch.map((s) => bot.telegram.sendMessage(s.telegramId.toString(), message, webAppKeyboard())),
    );
    sent += results.filter((r) => r.status === 'fulfilled').length;
    if (i + 25 < students.length) await new Promise((resolve) => setTimeout(resolve, 1100));
  }
  return sent;
}

// Test tugagach o'quvchiga natija xabari
async function sendResultMessage(student, r) {
  const lines = [
    `Test yakunlandi! 📖 ${r.topicLabel}: «${r.topicTitle}»`,
    r.courseTitle ? `📚 ${r.courseTitle}` : null,
    '',
    `✅ To'g'ri: ${r.correctCount}`,
    `❌ Xato: ${r.wrongCount}`,
    `⏭ Pass: ${r.passCount}`,
    `📊 Natija: ${r.score}%`,
    `🪙 Ishlangan token: +${r.tokensEarned} (Jami: ${r.totalTokens} token)`,
  ].filter((l) => l !== null);
  if (!r.isFirstAttempt && config.tokensOnlyFirstAttempt) {
    lines.push("ℹ️ Bu mavzu qayta ishlandi — token faqat birinchi urinishda beriladi.");
  }
  if (r.rank) lines.push(`🏆 Reytingdagi o'rningiz: ${r.rank}`);
  lines.push('', 'Natijangiz reyting va ustoz paneliga yuborildi!');

  await bot.telegram.sendMessage(student.telegramId.toString(), lines.join('\n'), webAppKeyboard('📚 Ilovani ochish'));
}

// Chat pastidagi "Menu" tugmasini Mini App'ga ulash
async function setupMenuButton() {
  if (!config.webAppUrl) return;
  await bot.telegram.setChatMenuButton({
    menuButton: { type: 'web_app', text: '📚 Test', web_app: { url: config.webAppUrl } },
  });
}

module.exports = {
  start,
  help,
  text,
  contact,
  fallback,
  notifyTopicOpened,
  sendResultMessage,
  setupMenuButton,
};
