const { Markup } = require('telegraf');
const bot = require('../core/bot');
const config = require('../config/default');
const Student = require('../models/Student');

function webAppKeyboard(text = '📚 Testni ochish') {
  if (!config.webAppUrl) return undefined;
  return Markup.inlineKeyboard([Markup.button.webApp(text, config.webAppUrl)]);
}

async function start(ctx) {
  const student = await Student.upsertFromTelegram(ctx.from);
  const name = Student.displayName(student);

  await ctx.reply(
    `Assalomu alaykum, ${name}! 👋\n\n` +
      `«${config.bookTitle}» kitobi bo'yicha savol-javobga xush kelibsiz.\n\n` +
      `⏱ Har bir savolga atigi ${config.defaultTimeLimit} soniya\n` +
      `🪙 Har bir to'g'ri javob — +${config.tokensPerCorrect} token\n` +
      `🔓 Ustoz hadisni o'tib bo'lgach, uning testi ochiladi\n` +
      `🏆 Umumiy reytingda o'rningizni kuzating`,
    webAppKeyboard(),
  );

  if (!config.webAppUrl) {
    await ctx.reply("⚠️ Mini App hali ulanmagan. Ustoz .env faylidagi NGROK_AUTHTOKEN ni to'ldirib, serverni qayta ishga tushirishi kerak.");
  }

  if (!student.phone) {
    await ctx.reply(
      "Ixtiyoriy: ustozingiz sizni tanishi uchun telefon raqamingizni yuborishingiz mumkin 👇",
      Markup.keyboard([[Markup.button.contactRequest('📱 Telefon raqamni yuborish')]])
        .resize()
        .oneTime(),
    );
  }
}

async function contact(ctx) {
  const c = ctx.message.contact;
  if (c.user_id && c.user_id !== ctx.from.id) {
    return ctx.reply("Iltimos, o'zingizning raqamingizni yuboring.");
  }
  await Student.setPhone(ctx.from, c.phone_number);
  await ctx.reply("✅ Rahmat! Raqamingiz saqlandi.", Markup.removeKeyboard());
  if (config.webAppUrl) {
    await ctx.reply('Testni boshlash uchun tugmani bosing 👇', webAppKeyboard());
  }
  return null;
}

async function help(ctx) {
  await ctx.reply(
    "ℹ️ Qanday ishlaydi:\n\n" +
      "1. «📚 Testni ochish» tugmasini bosing.\n" +
      "2. Ochiq hadislardan birini tanlang.\n" +
      `3. Har bir savolga ${config.defaultTimeLimit} soniya beriladi. Vaqt tugasa — Pass.\n` +
      `4. Har bir to'g'ri javob +${config.tokensPerCorrect} token.\n` +
      "5. Natijangiz shu yerga keladi va reytingda ko'rinadi.",
    webAppKeyboard(),
  );
}

async function fallback(ctx) {
  await ctx.reply('Testni ochish uchun tugmani bosing 👇', webAppKeyboard());
}

// Test tugagach o'quvchiga natija xabari
async function sendResultMessage(student, r) {
  const lines = [
    `Test yakunlandi! 📖 ${r.hadithNumber}-hadis: «${r.hadithTitle}»`,
    '',
    `✅ To'g'ri: ${r.correctCount}`,
    `❌ Xato: ${r.wrongCount}`,
    `⏭ Pass: ${r.passCount}`,
    `📊 Natija: ${r.score}%`,
    `🪙 Ishlangan token: +${r.tokensEarned} (Jami: ${r.totalTokens} token)`,
  ];
  if (!r.isFirstAttempt && config.tokensOnlyFirstAttempt) {
    lines.push("ℹ️ Bu hadis testi qayta ishlandi — token faqat birinchi urinishda beriladi.");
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

module.exports = { start, contact, help, fallback, sendResultMessage, setupMenuButton };
