const { PrismaClient } = require('@prisma/client');
require('../config/default'); // .env faylini o'qiydi
const { withWakeUpTime } = require('./url');

// Telegram ID (BigInt) JSON javoblarda matn ko'rinishida chiqishi uchun
// eslint-disable-next-line no-extend-native
BigInt.prototype.toJSON = function toJSON() {
  return this.toString();
};

const client = new PrismaClient({ datasourceUrl: withWakeUpTime(process.env.DATABASE_URL) });

// ---------- Uxlab qolgan bazani uyg'otish ----------
// Neon bazasi bir necha daqiqa ishlatilmasa uxlaydi. Uyg'onayotganda u ulanishni kuttirib qo'yishi ham,
// rad etishi ham mumkin. Shuning uchun tanaffusdan keyingi birinchi so'rov oldidan baza javob berguncha
// qayta-qayta tekshiriladi — foydalanuvchi xato o'rniga bir necha soniya kutadi, xolos.
const FRESH_MS = 60 * 1000; // shuncha vaqt ichida javob bergan baza uyg'oq deb hisoblanadi
const WAKE_LIMIT_MS = 24 * 1000; // jami kutish (Vercel funksiyasi 30 soniyada to'xtatiladi)
const RETRY_PAUSE_MS = 300;

const sleep = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });

let lastSeen = 0;
let waking = null;

async function wakeUp() {
  const startedAt = Date.now();
  const deadline = startedAt + WAKE_LIMIT_MS;
  let lastError = new Error('Baza javob bermadi');
  for (let attempt = 1; Date.now() < deadline; attempt += 1) {
    try {
      const ok = await Promise.race([
        client.$queryRaw`SELECT 1`.then(() => true),
        sleep(deadline - Date.now()).then(() => false),
      ]);
      if (!ok) break;
      if (attempt > 1) console.warn(`Baza ${attempt}-urinishda uyg'ondi (${Date.now() - startedAt} ms)`);
      return;
    } catch (err) {
      lastError = err;
      if (attempt === 1) console.warn(`Baza hali uyg'onmadi (${Date.now() - startedAt} ms):`, err.message);
      // Uzilib qolgan eski ulanishlar qayta ishlatilmasligi uchun hammasi yopiladi
      await client.$disconnect().catch(() => {});
      await sleep(RETRY_PAUSE_MS);
    }
  }
  throw lastError;
}

function ensureAwake() {
  if (Date.now() - lastSeen < FRESH_MS) return null;
  if (!waking) waking = wakeUp().finally(() => { waking = null; });
  return waking;
}

const prisma = client.$extends({
  query: {
    async $allOperations({ args, query }) {
      await ensureAwake();
      const result = await query(args);
      lastSeen = Date.now();
      return result;
    },
  },
});

module.exports = prisma;
