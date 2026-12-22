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

// Salomlashuv xabaridagi banner rasm (Mini App bilan birga saytdan beriladi: miniapp/public/bot)
const WELCOME_IMAGE = '/bot/welcome.jpg?v=2';
const CAPTION_LIMIT = 1024; // Telegram: rasm ostidagi yozuv uzunligi chegarasi
const PHOTO_TIMEOUT_MS = 12000; // rasm shu vaqtda yuborilmasa — faqat matn yuboriladi

function withTimeout(promise, ms) {
  let timer;
  const limit = new Promise((resolve, reject) => {
    timer = setTimeout(() => reject(new Error(`${ms} ms ichida javob kelmadi`)), ms);
  });
  return Promise.race([promise, limit]).finally(() => clearTimeout(timer));
}

const BISMILLAH = 'بِسْمِ اللَّهِ الرَّحْمَنِ الرَّحِيمِ';
const HADITH =
  "<blockquote><i>«Kim ilm talabida bir yo'lga yursa, Alloh unga jannat yo'lini oson qilib qo'yadi».</i>\n" +
  '— Imom Muslim rivoyati</blockquote>';
const DUA = '<i>Alloh ilmingizni ziyoda qilsin!</i>';

// Ism-familiyadagi maxsus belgilar Telegram HTML formatini buzmasligi uchun
function escapeHtml(value) {
  return String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function plainText(html) {
  return html
    .replace(/<[^>]+>/g, '')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&');
}

// Formatlangan xabar; Telegram formatni qabul qilmasa — oddiy matn
async function replyHtml(ctx, html, extra = {}) {
  try {
    return await ctx.reply(html, { parse_mode: 'HTML', ...extra });
  } catch (err) {
    console.error('Formatlangan xabar yuborilmadi:', err.message);
    return ctx.reply(plainText(html), extra);
  }
}

// Banner rasm va uning ostida yozuv; rasm yuborilmasa — faqat yozuv.
// Manzil oddiy matn ko'rinishida beriladi: rasmni Telegram o'zi yuklab oladi
// ({ url } obyekti berilsa, Telegraf rasmni o'zi yuklab, qayta jo'natadi va serverda osilib qoladi).
async function replyWithBanner(ctx, html, extra = {}) {
  if (config.webAppUrl && plainText(html).length <= CAPTION_LIMIT) {
    try {
      return await withTimeout(
        ctx.replyWithPhoto(`${config.webAppUrl}${WELCOME_IMAGE}`, { caption: html, parse_mode: 'HTML', ...extra }),
        PHOTO_TIMEOUT_MS,
      );
    } catch (err) {
      console.error('Banner rasm yuborilmadi:', err.message);
    }
  }
  return replyHtml(ctx, html, extra);
}

function greeting(student) {
  return (
    `<b>${BISMILLAH}</b>\n\n` +
    `Assalomu alaykum, <b>${escapeHtml(Student.displayName(student))}</b>!\n` +
    `<b>«${config.appName}»</b>ga xush kelibsiz.\n\n` +
    HADITH
  );
}

async function howItWorks() {
  const passPercent = await Setting.getPassPercent();
  return (
    '<b>Qanday ishlaydi:</b>\n' +
    `✦ Har bir savolga <b>${config.defaultTimeLimit} soniya</b> beriladi\n` +
    `✦ Har bir to'g'ri javob — <b>+${config.tokensPerCorrect} token</b>\n` +
    `✦ Testdan <b>${passPercent}%</b> va undan yuqori olsangiz, keyingi mavzu o'zi ochiladi\n` +
    `✦ ${passPercent}% dan kam bo'lsa, mavzuni takrorlab, qayta topshirasiz\n` +
    "✦ Umumiy reytingda o'rningizni kuzating"
  );
}

async function askCode(ctx) {
  await replyHtml(ctx, '🔐 Iltimos, ustozingiz bergan <b>kirish parolini</b> yuboring:', Markup.removeKeyboard());
}

// /start: hali parol kiritmagan tolib — salomlashuv va parol so'rash
async function greetNewcomer(ctx, student) {
  await replyWithBanner(
    ctx,
    `${greeting(student)}\n\n` +
      "Bu yerda darsliklar bo'yicha savol-javob orqali bilimingizni mustahkamlaysiz. " +
      'Bot ustoz ruxsat bergan toliblar uchun.\n\n' +
      '🔐 Boshlash uchun ustozingiz bergan <b>kirish parolini</b> yuboring:',
    Markup.removeKeyboard(),
  );
}

async function welcome(ctx, student, { justApproved = false } = {}) {
  const how = await howItWorks();
  if (justApproved) {
    await replyHtml(
      ctx,
      `✅ <b>Parol to'g'ri!</b> Ilm yo'liga xush kelibsiz.\n\n${how}\n\n${DUA}`,
      webAppKeyboard(),
    );
  } else {
    await replyWithBanner(
      ctx,
      `${greeting(student)}\n\n` +
        "Har bir savol — o'qiganingizni takrorlash, har bir to'g'ri javob — ilm yo'lidagi yana bir qadam. " +
        'Niyatni xolis qilib, sabr bilan davom eting.\n\n' +
        `${how}\n\n${DUA}`,
      webAppKeyboard(),
    );
  }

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
  if (!student.isApproved) return greetNewcomer(ctx, student);
  return welcome(ctx, student);
}

async function help(ctx) {
  const student = await Student.findOrCreateFromTelegram(ctx.from);
  if (student.isBlocked) return ctx.reply(BLOCKED_TEXT);
  if (!student.isApproved) return askCode(ctx);
  const passPercent = await Setting.getPassPercent();
  return replyHtml(
    ctx,
    '<b>Qanday ishlaydi:</b>\n\n' +
      '1. «📚 Testni ochish» tugmasini bosing.\n' +
      '2. Darslikni va sizga ochilgan mavzuni tanlang.\n' +
      `3. Har bir savolga ${config.defaultTimeLimit} soniya beriladi. Vaqt tugasa — «Pass».\n` +
      `4. Har bir to'g'ri javob — +${config.tokensPerCorrect} token.\n` +
      `5. ${passPercent}% va undan yuqori natija keyingi mavzuni ochadi. Kam bo'lsa, xohlagancha qayta topshirasiz.\n` +
      "6. Natijangiz shu yerga keladi va reytingda ko'rinadi.\n\n" +
      DUA,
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
  if (r.ok) return welcome(ctx, r.student, { justApproved: true });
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

  const next = r.next ? `${r.next.label}: «${r.next.title}»` : '';
  if (r.passed && r.next) {
    lines.push('', `🔓 Barakalla, ${r.passPercent}% dan o'tdingiz! Keyingi mavzu ochiq:`, next);
  } else if (r.passed) {
    lines.push('', "🎓 Barakalla! Bu darslikning oxirgi mavzusi edi.");
  } else if (r.next && !r.next.isOpen) {
    lines.push(
      '',
      `🔒 Keyingi mavzu ochilishi uchun kamida ${r.passPercent}% kerak. Mavzuni takrorlab, testni qayta topshiring.`,
    );
  }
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
