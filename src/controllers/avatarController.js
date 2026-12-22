const crypto = require('crypto');
const config = require('../config/default');
const prisma = require('../database/connection');
const bot = require('../core/bot');

// O'quvchilarning Telegram profil rasmlari.
// Rasm bot orqali olinadi va /api/avatar/:id manzilida beriladi — bot tokeni brauzerga chiqmaydi.
// Manzil imzolangan: begona odam id'larni sanab, rasmlarni yig'ib ololmaydi.
const KEY = crypto.createHash('sha256').update(`avatar:${config.botToken}`).digest();

function sign(id) {
  return crypto.createHmac('sha256', KEY).update(String(id)).digest('base64url').slice(0, 16);
}

function safeEqual(a, b) {
  const ba = Buffer.from(String(a));
  const bb = Buffer.from(String(b));
  return ba.length === bb.length && crypto.timingSafeEqual(ba, bb);
}

// Mini App va Admin Panel uchun rasm manzili (o'quvchi id'si bo'yicha)
function avatarUrl(studentId) {
  return studentId ? `/api/avatar/${studentId}?s=${sign(studentId)}` : null;
}

const bootedAt = Date.now();

// GET /api/avatar/:id?s=imzo[&w=lg]
async function avatar(req, res) {
  const startedAt = Date.now();
  let dbMs = 0;
  // Vaqtincha: so'rov qayerda sekinlashishini ko'rish uchun (baza, jami, server yoshi — ikki xil soat bo'yicha)
  const timing = () => res.set('Server-Timing', [`db;dur=${dbMs}`, `total;dur=${Date.now() - startedAt}`,
    `up;dur=${Math.round(process.uptime() * 1000)}`, `age;dur=${Date.now() - bootedAt}`].join(', '));
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0 || !safeEqual(req.query.s || '', sign(id))) {
    return res.status(404).end();
  }
  // Vaqtinchalik xato keshlanmaydi — aks holda o'quvchining rasmi bir soatgacha ko'rinmay qolardi
  const noPhoto = (temporary) => {
    timing();
    res.set('Cache-Control', temporary ? 'no-store' : 'public, max-age=1800, s-maxage=3600');
    return res.status(404).end();
  };

  try {
    const student = await prisma.student.findUnique({ where: { id }, select: { telegramId: true } });
    dbMs = Date.now() - startedAt;
    if (!student) return noPhoto();

    const photos = await bot.telegram.getUserProfilePhotos(Number(student.telegramId), 0, 1);
    const sizes = photos && photos.photos && photos.photos[0];
    if (!sizes || !sizes.length) return noPhoto();

    const want = req.query.w === 'lg' ? 320 : 160;
    const pick = sizes.find((p) => p.width >= want) || sizes[sizes.length - 1];
    const link = await bot.telegram.getFileLink(pick.file_id);
    const response = await fetch(link);
    if (!response.ok) return noPhoto(true);

    const body = Buffer.from(await response.arrayBuffer());
    timing();
    res.set('Content-Type', 'image/jpeg');
    res.set('Cache-Control', 'public, max-age=86400, s-maxage=86400, stale-while-revalidate=604800');
    return res.send(body);
  } catch (err) {
    // Telegram rad etdi: rasm yopiq (maxfiylik sozlamasi) yoki foydalanuvchi topilmadi
    if (err.response && err.response.error_code < 429) return noPhoto();
    // Baza yoki tarmoq xatosi — vaqtinchalik, sababi jurnalga yoziladi
    console.error(`Rasm olinmadi (${Date.now() - startedAt} ms):`, err.code || err.name, err.message, (err.cause && err.cause.code) || '');
    return noPhoto(true);
  }
}

module.exports = { avatar, avatarUrl };
