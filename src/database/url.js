// Uxlab qolgan Neon bazasi bir necha soniyada uyg'onadi, Prisma esa odatda ulanishni 5 soniya kutadi.
// Kutish vaqti uzaytiriladi; ulanish rad etilsa, qayta urinish — connection.js va vercel-build.js da.
const CONNECT_TIMEOUT_SEC = 10;
const POOL_TIMEOUT_SEC = 15; // ulanishni navbatda kutish — ulanish vaqtidan uzunroq bo'lishi shart

function withWakeUpTime(databaseUrl) {
  const url = (databaseUrl || '').trim();
  if (!url || url.includes('connect_timeout=')) return url || undefined;
  return `${url}${url.includes('?') ? '&' : '?'}connect_timeout=${CONNECT_TIMEOUT_SEC}&pool_timeout=${POOL_TIMEOUT_SEC}`;
}

module.exports = { withWakeUpTime };
