const fs = require('fs');
const path = require('path');
const express = require('express');
const config = require('./config/default');
const prisma = require('./database/connection');
const bot = require('./core/bot');
const registerBotRoutes = require('./routes/bot.routes');
const clientRoutes = require('./routes/client.routes');
const adminRoutes = require('./routes/admin.routes');
const { localOnly } = require('./middlewares/auth.middleware');
const { setupMenuButton } = require('./controllers/botController');
const { avatar } = require('./controllers/avatarController');

registerBotRoutes(bot);

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '1mb' }));

// ---------- Telegram webhook (Vercel'da bot shu yo'l orqali ishlaydi) ----------
app.post(config.webhookPath, async (req, res) => {
  if (req.get('x-telegram-bot-api-secret-token') !== config.webhookSecret) {
    return res.sendStatus(401);
  }
  try {
    await bot.handleUpdate(req.body);
  } catch (err) {
    console.error('Bot xatosi:', err.message);
  }
  return res.sendStatus(200);
});

// ---------- API ----------
// Telegram profil rasmlari (imzolangan manzil, kesh bilan)
app.get('/api/avatar/:id', (req, res, next) => avatar(req, res).catch(next));
app.use('/api/admin', adminRoutes);
app.use('/api', clientRoutes);

// ---------- Frontendlar (lokal rejimda; Vercel'da ularni Vercel o'zi beradi) ----------
const adminDist = path.join(__dirname, '..', 'admin', 'dist');
app.use('/admin', localOnly, express.static(adminDist));
app.get(['/admin', '/admin/*'], localOnly, (req, res) => {
  const file = path.join(adminDist, 'index.html');
  if (!fs.existsSync(file)) return res.status(503).send('Admin Panel hali build qilinmagan: npm run build');
  return res.sendFile(file);
});

const miniDist = path.join(__dirname, '..', 'miniapp', 'dist');
app.use(express.static(miniDist));
app.get('*', (req, res) => {
  const file = path.join(miniDist, 'index.html');
  if (!fs.existsSync(file)) return res.status(503).send('Mini App hali build qilinmagan: npm run build');
  return res.sendFile(file);
});

// ---------- Xatolar ----------
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  if (err.code === 'P2025') return res.status(404).json({ error: 'Maʼlumot topilmadi' });
  if (err.code === 'P2002') return res.status(409).json({ error: 'Bunday raqamli yozuv allaqachon bor' });
  const status = err.status || 500;
  if (status >= 500) console.error(err);
  return res.status(status).json({ error: status >= 500 ? 'Serverda xatolik yuz berdi' : err.message });
});

// ================= Lokal ishga tushirish (npm start / start.bat) =================

let ngrokSdk = null;

// ngrok orqali Telegram uchun https manzil ochish (WEBAPP_URL qo'lda berilmagan bo'lsa)
async function startTunnel() {
  if (config.webAppUrl || !config.ngrokAuthtoken) return;
  try {
    ngrokSdk = require('@ngrok/ngrok');
    const listener = await ngrokSdk.forward({
      addr: config.port,
      authtoken: config.ngrokAuthtoken,
      ...(config.ngrokDomain ? { domain: config.ngrokDomain } : {}),
    });
    config.webAppUrl = listener.url().replace(/\/+$/, '');
  } catch (err) {
    console.error("❌ ngrok'ni ishga tushirib bo'lmadi:", err.message);
  }
}

function listen() {
  return new Promise((resolve, reject) => {
    const server = app.listen(config.port, resolve);
    server.on('error', reject);
  });
}

async function activeWebhookUrl() {
  try {
    const info = await bot.telegram.getWebhookInfo();
    return info.url || '';
  } catch {
    return '';
  }
}

async function main() {
  await prisma.$queryRaw`SELECT 1`; // baza uxlab qolgan bo'lsa, uyg'onguncha kutiladi
  console.log('✅ PostgreSQL (Neon) bazasiga ulandi');

  await listen();
  console.log(`✅ Server ishga tushdi: http://localhost:${config.port}`);
  console.log(`👨‍🏫 Ustoz Admin Panel: http://localhost:${config.port}/admin`);

  // Bot Vercel'ga ulangan bo'lsa, lokal bot ishga tushirilmaydi (aks holda bot Vercel'dan uzilib qoladi)
  const hook = await activeWebhookUrl();
  if (hook) {
    console.log(`🤖 Bot internetda (Vercel) ishlayapti: ${new URL(hook).origin}`);
    console.log("   Lokal bot va ngrok ishga tushirilmadi — panel shu baza bilan lokal ishlayveradi.");
    console.log('   Botni lokal rejimga qaytarish: npm.cmd run telegram:local');
    return;
  }

  await startTunnel();
  if (config.webAppUrl) console.log(`🌐 Mini App (Telegram uchun): ${config.webAppUrl}`);
  else console.log("⚠️  Mini App manzili yo'q — .env faylida NGROK_AUTHTOKEN ni to'ldiring");

  bot
    .launch({ dropPendingUpdates: true }, async () => {
      console.log(`🤖 Bot ishga tushdi: @${bot.botInfo.username}`);
      try {
        await setupMenuButton();
      } catch (err) {
        console.error('Menu tugmasini sozlab bo\'lmadi:', err.message);
      }
    })
    .catch((err) => console.error('Botni ishga tushirib bo\'lmadi:', err.message));
}

function shutdown(signal) {
  console.log(`\n${signal} — to'xtatilmoqda...`);
  try {
    bot.stop(signal);
  } catch {
    // bot ishga tushmagan bo'lishi mumkin
  }
  const closeTunnel = ngrokSdk ? ngrokSdk.disconnect() : Promise.resolve();
  Promise.allSettled([closeTunnel, prisma.$disconnect()]).finally(() => process.exit(0));
}

if (require.main === module) {
  process.once('SIGINT', () => shutdown('SIGINT'));
  process.once('SIGTERM', () => shutdown('SIGTERM'));

  main().catch((err) => {
    if (err.code === 'EADDRINUSE') {
      console.error(`❌ ${config.port}-port band: server allaqachon boshqa oynada ishlab turibdi. O'sha oynani yoping (yoki Ctrl+C bosing) va qayta urining.`);
    } else {
      console.error('Ishga tushirishda xatolik:', err);
    }
    process.exit(1);
  });
}

// Vercel serverless funksiyasi uchun (api/index.js)
module.exports = app;
