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

run('npx prisma generate');
if (isProduction) {
  // Baza uxlab qolgan bo'lsa, uyg'onguncha kutiladi (aks holda deploy to'xtab qoladi)
  if (process.env.DIRECT_URL) process.env.DIRECT_URL = withWakeUpTime(process.env.DIRECT_URL);
  run('npx prisma migrate deploy');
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
