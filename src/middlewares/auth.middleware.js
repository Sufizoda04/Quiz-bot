const crypto = require('crypto');
const config = require('../config/default');
const Student = require('../models/Student');

const MAX_INIT_DATA_AGE_SEC = 24 * 60 * 60;

function safeEqual(a, b) {
  const ba = Buffer.from(String(a));
  const bb = Buffer.from(String(b));
  return ba.length === bb.length && crypto.timingSafeEqual(ba, bb);
}

// Telegram Mini App initData imzosini tekshirish
// https://core.telegram.org/bots/webapps#validating-data-received-via-the-mini-app
function verifyInitData(initData, botToken) {
  if (!initData) return null;
  const params = new URLSearchParams(initData);
  const hash = params.get('hash');
  if (!hash) return null;
  params.delete('hash');

  const dataCheckString = [...params.entries()]
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([k, v]) => `${k}=${v}`)
    .join('\n');

  const secret = crypto.createHmac('sha256', 'WebAppData').update(botToken).digest();
  const calculated = crypto.createHmac('sha256', secret).update(dataCheckString).digest('hex');
  if (!safeEqual(calculated, hash)) return null;

  const authDate = Number(params.get('auth_date')) || 0;
  if (Date.now() / 1000 - authDate > MAX_INIT_DATA_AGE_SEC) return null;

  try {
    const user = JSON.parse(params.get('user'));
    return user && user.id ? user : null;
  } catch {
    return null;
  }
}

// Mini App so'rovlari uchun: o'quvchini aniqlaydi va req.student ga yozadi
async function telegramAuth(req, res, next) {
  try {
    const header = req.headers.authorization || '';
    const initData = header.startsWith('tma ') ? header.slice(4).trim() : '';
    let user = verifyInitData(initData, config.botToken);

    if (!user && config.devMode && !initData) {
      user = { id: 100000001, first_name: 'Test', last_name: "O'quvchi", username: 'test_user' };
    }
    if (!user) {
      return res.status(401).json({
        error: "Ilovani yopib, bot ichidagi «📚 Testni ochish» tugmasi orqali qayta oching",
        code: 'NO_TELEGRAM',
      });
    }

    req.tgUser = user;
    req.student = await Student.findOrCreateFromTelegram(user);
    return next();
  } catch (err) {
    return next(err);
  }
}

// Kirish parolini kiritmagan yoki bloklangan o'quvchini o'tkazmaydi
function requireApproved(req, res, next) {
  const s = req.student;
  if (s.isBlocked) {
    return res.status(403).json({ error: 'Sizga kirish yopilgan. Ustozingizga murojaat qiling.', code: 'BLOCKED' });
  }
  if (!s.isApproved) {
    return res.status(403).json({ error: 'Avval kirish parolini kiriting', code: 'NOT_APPROVED' });
  }
  return next();
}

function isLoopback(addr = '') {
  return addr === '127.0.0.1' || addr === '::1' || addr === '::ffff:127.0.0.1';
}

// Lokal rejimda Admin Panel faqat shu kompyuterdan ochiladi (ngrok orqali tashqaridan emas).
// Vercel'da panel internetda — u yerda faqat parol bilan himoyalanadi.
function localOnly(req, res, next) {
  if (config.isVercel) return next();
  const proxied = req.headers['x-forwarded-for'] || req.headers['x-forwarded-host'];
  if (proxied || !isLoopback(req.socket.remoteAddress)) {
    return res.status(403).send("Admin Panel faqat localhost'dan ochiladi");
  }
  return next();
}

function adminAuth(req, res, next) {
  const password = req.headers['x-admin-password'] || '';
  if (!safeEqual(password, config.adminPassword)) {
    return res.status(401).json({ error: "Parol noto'g'ri" });
  }
  return next();
}

module.exports = { verifyInitData, telegramAuth, requireApproved, localOnly, adminAuth };
