// Telegram botni internetdagi manzilga ulash: webhook + "📚 Test" menyu tugmasi.
// Vercel production deploy paytida avtomatik ishlaydi. Qo'lda ishlatish:
//   node scripts/setup-telegram.js https://sizning-loyiha.vercel.app   — botni shu manzilga ulash
//   node scripts/setup-telegram.js --delete                            — botni lokal rejimga qaytarish (start.bat)
const config = require('../src/config/default');

async function telegram(method, body) {
  const res = await fetch(`https://api.telegram.org/bot${config.botToken}/${method}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body || {}),
  });
  const data = await res.json();
  if (!data.ok) throw new Error(`${method}: ${data.description}`);
  return data.result;
}

async function main() {
  const arg = process.argv[2];
  if (!config.botToken) {
    console.log("⚠️  BOT_TOKEN yo'q — Telegram sozlanmadi");
    return;
  }

  if (arg === '--delete') {
    await telegram('deleteWebhook', {});
    await telegram('setChatMenuButton', { menu_button: { type: 'default' } });
    console.log("✅ Bot internetdan uzildi — endi uni lokal (start.bat) ishga tushirish mumkin");
    return;
  }

  if (config.isVercel && process.env.VERCEL_ENV !== 'production') {
    console.log("ℹ️  Bu production deploy emas — Telegram sozlamalari o'zgartirilmadi");
    return;
  }

  const base = (arg || config.webAppUrl || '').replace(/\/+$/, '');
  if (!base.startsWith('https://')) {
    console.log("⚠️  https manzil topilmadi — Telegram sozlanmadi");
    return;
  }

  await telegram('setWebhook', {
    url: `${base}${config.webhookPath}`,
    secret_token: config.webhookSecret,
    allowed_updates: ['message'],
  });
  await telegram('setChatMenuButton', {
    menu_button: { type: 'web_app', text: '📚 Test', web_app: { url: base } },
  });
  console.log(`✅ Telegram bot ulandi: ${base}`);
}

main().catch((err) => {
  console.error("⚠️  Telegram sozlanmadi:", err.message);
});
