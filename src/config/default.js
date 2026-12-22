const crypto = require('crypto');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '..', '.env') });

const botToken = (process.env.BOT_TOKEN || '').trim();
const isVercel = Boolean(process.env.VERCEL);
const vercelHost = (process.env.VERCEL_PROJECT_PRODUCTION_URL || '').trim();

module.exports = {
  appName: "Ilm yo'li",
  port: Number(process.env.PORT) || 3000,
  botToken,
  isVercel,

  // Mini App manzili: qo'lda berilgan → Vercel production domeni → (lokal) ngrok avtomatik
  webAppUrl: (process.env.WEBAPP_URL || (vercelHost ? `https://${vercelHost}` : '')).trim().replace(/\/+$/, ''),

  // ngrok (faqat lokal rejim): server ishga tushganda Mini App uchun https manzil ochiladi
  ngrokAuthtoken: (process.env.NGROK_AUTHTOKEN || '').trim(),
  ngrokDomain: (process.env.NGROK_DOMAIN || '').trim().replace(/^https?:\/\//, '').replace(/\/+$/, ''),

  // Telegram webhook (Vercel): bot shu manzil orqali ishlaydi, maxfiy kalit bot tokenidan hosil qilinadi
  webhookPath: '/api/telegram/webhook',
  webhookSecret: crypto.createHash('sha256').update(`telegram-webhook:${botToken}`).digest('hex').slice(0, 48),

  adminPassword: (process.env.ADMIN_PASSWORD || 'admin').trim(),
  devMode: process.env.DEV_MODE === 'true' && !isVercel,
  tokensOnlyFirstAttempt: process.env.TOKENS_ONLY_FIRST_ATTEMPT !== 'false',

  tokensPerCorrect: 5,
  // Testdan shuncha foiz olgan o'quvchiga keyingi mavzu avtomatik ochiladi (ustoz panelda o'zgartira oladi)
  defaultPassPercent: 90,
  defaultTimeLimit: 15,
  // Javobdan keyin natija ko'rsatiladigan vaqt (ms) — Mini App ham shu qiymatdan foydalanadi
  feedbackDelayMs: 1500,
  // Tarmoq kechikishi uchun qo'shimcha soniyalar
  timeGraceSeconds: 3,
  // Tugallanmay tashlab ketilgan test shuncha vaqtdan keyin natija sifatida yopiladi
  sessionTtlMs: 30 * 60 * 1000,

  // Kirish paroli: ketma-ket xato urinishlar soni va bloklanish vaqti
  maxAccessAttempts: 5,
  accessLockMinutes: 15,
  // Kunlik ketma-ketlik (streak) uchun vaqt mintaqasi (Toshkent: UTC+5)
  timezoneOffsetHours: 5,
};
