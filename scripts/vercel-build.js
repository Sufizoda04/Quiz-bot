// Vercel build: Prisma client → baza migratsiyasi → Mini App va Admin Panel build → Telegram sozlash
const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const { withWakeUpTime } = require('../src/database/url');

const root = path.join(__dirname, '..');
const isProduction = process.env.VERCEL_ENV === 'production';

function run(cmd) {
  console.log(`\n▶ ${cmd}`);
  execSync(cmd, { stdio: 'inherit', cwd: root });
}

// Baza uxlab qolgan bo'lsa, birinchi urinish uni uyg'otadi, keyingisi ulanadi
function runWithRetry(cmd, attempts) {
  for (let i = 1; ; i += 1) {
    try {
      return run(cmd);
    } catch (err) {
      if (i >= attempts) throw err;
      console.log(`\n⏳ Bajarilmadi, 3 soniyadan keyin qayta urinish (${i + 1}/${attempts})`);
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 3000);
    }
  }
}

run('npx prisma generate');
if (isProduction) {
  if (process.env.DIRECT_URL) process.env.DIRECT_URL = withWakeUpTime(process.env.DIRECT_URL);
  runWithRetry('npx prisma migrate deploy', 3);
}
run('npm run build --prefix miniapp');
run('npm run build --prefix admin');

// Vercel beradigan statik fayllar: Mini App → /, Ustoz paneli → /admin
const out = path.join(root, 'public');
fs.rmSync(out, { recursive: true, force: true });
fs.cpSync(path.join(root, 'miniapp', 'dist'), out, { recursive: true });
fs.cpSync(path.join(root, 'admin', 'dist'), path.join(out, 'admin'), { recursive: true });
console.log('\n✅ public/ papkasi tayyor (Mini App + Ustoz paneli)');

if (isProduction) run('node scripts/setup-telegram.js');
