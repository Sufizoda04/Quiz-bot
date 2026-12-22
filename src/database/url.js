// Neon bazasi bir necha daqiqa ishlatilmasa "uxlab" qoladi, birinchi ulanish uni uyg'otadi va bu bir necha
// soniya oladi. Prisma odatda 5 soniya kutadi va yetmay qolsa, foydalanuvchiga xato chiqadi.
// Shuning uchun kutish vaqti uzaytiriladi (Vercel funksiyasining 30 soniyalik chegarasidan kichik bo'lsin).
const CONNECT_TIMEOUT_SEC = 20;
const POOL_TIMEOUT_SEC = 25; // ulanishni navbatda kutish — ulanish vaqtidan uzunroq bo'lishi shart

function withWakeUpTime(databaseUrl) {
  const url = (databaseUrl || '').trim();
  if (!url || url.includes('connect_timeout=')) return url || undefined;
  return `${url}${url.includes('?') ? '&' : '?'}connect_timeout=${CONNECT_TIMEOUT_SEC}&pool_timeout=${POOL_TIMEOUT_SEC}`;
}

module.exports = { withWakeUpTime };
