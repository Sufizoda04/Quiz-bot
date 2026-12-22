# Arba'in Navaviya — Telegram Quiz (Mini App + Ustoz Paneli)

«Arba'in Navaviya sharhi» kitobi bo'yicha 15 soniyalik taymerli savol-javob: o'quvchilar uchun Telegram Mini App, ustoz uchun boshqaruv paneli.

## Internetdagi manzillar (Vercel)

- O'quvchilar: Telegram bot → `/start` → **📚 Testni ochish**
- Mini App: https://quiz-bot-black.vercel.app
- Ustoz paneli: https://quiz-bot-black.vercel.app/admin (parol — Vercel'dagi `ADMIN_PASSWORD`, kompyuterdagi `.env` da ham shu)

## Tuzilma

```
├── src/            Node.js backend (bot + API) — Vercel'da ham, kompyuterda ham shu kod ishlaydi
├── api/index.js    Vercel serverless funksiyasi (src/index.js ni ulaydi)
├── prisma/         Baza sxemasi, migratsiyalar, seed
├── miniapp/        O'quvchilar uchun React Mini App
├── admin/          Ustoz uchun React Admin Panel
├── scripts/        Vercel build va Telegram botni ulash skriptlari
├── vercel.json     Vercel sozlamalari
└── .env            Maxfiy sozlamalar (faqat kompyuterda) — GitHub'ga yuklanmaydi!
```

## Yangilash (deploy)

GitHub'dagi `main` branch'ga push qilinsa, Vercel o'zi yangi versiyani chiqaradi. Har bir production deploy paytida:

1. bazaga yangi migratsiyalar qo'llanadi (`prisma migrate deploy`);
2. Mini App va Ustoz paneli build qilinadi;
3. Telegram bot (webhook + "📚 Test" menyu tugmasi) avtomatik yangi manzilga ulanadi.

Kompyuterdan to'g'ridan-to'g'ri deploy qilish:

```powershell
npx.cmd vercel --prod
```

Vercel'dagi sozlamalar (Project → Settings → Environment Variables): `DATABASE_URL`, `DIRECT_URL`, `BOT_TOKEN`, `ADMIN_PASSWORD`, `TOKENS_ONLY_FIRST_ATTEMPT`.

## Kompyuterda ishlatish (ixtiyoriy)

```powershell
npm.cmd run setup
npm.cmd run build
npm.cmd start
```

Yoki **start.bat** faylini ikki marta bosing. Ustoz paneli: http://localhost:3000/admin

- Bot Vercel'ga ulangan bo'lsa, kompyuterda bot **ishga tushmaydi** (aks holda Vercel'dagi bot uzilib qoladi) — panel esa o'sha baza bilan ishlayveradi.
- Botni yana kompyuterga (ngrok) qaytarish: `npm.cmd run telegram:local`, keyin `npm.cmd start`.
- Botni qaytadan Vercel'ga ulash: `npm.cmd run telegram:setup -- https://quiz-bot-black.vercel.app`

> PowerShell'da oddiy `npm` Windows xavfsizlik sozlamasi tufayli ishlamaydi — shuning uchun `npm.cmd` / `npx.cmd` yoziladi.

## Ustoz uchun

- **Darsliklar → «Ruxsat»** — birinchi mavzuni oching. Keyingi mavzular testdan 90% va undan yuqori olgan o'quvchiga avtomatik ochiladi; istalgan mavzuni qo'lda ham ochish mumkin.
- **Sozlamalar** — botga kirish paroli, bitta testdagi savollar soni, keyingi mavzu uchun kerakli foiz.
- **Natijalar / O'quvchilar** — kim, qachon, nechta to'g'ri / xato / pass, token. Qatorni bossangiz har bir savol bo'yicha javoblar ko'rinadi.
- **Savollar** — qo'shish, tahrirlash, o'chirish.

## Qoidalar

- Har bir savolga 15 soniya, vaqt tugasa — Pass.
- To'g'ri javob — +5 token (faqat hadis testini birinchi ishlaganda; `TOKENS_ONLY_FIRST_ATTEMPT=false` qilinsa har safar beriladi).
- Testdan 90% va undan yuqori — keyingi mavzu ochiladi. Kam bo'lsa, xohlagancha qayta topshiriladi.
- Testni yarim yo'lda tashlab ketilsa, qolgan savollar Pass bo'lib saqlanadi.

## Eslatma

`prisma/seed-data.js` (savollar va to'g'ri javoblar) repo ochiq bo'lgani uchun GitHub'ga yuklanmagan — o'quvchilar javoblarni ko'rib qolmasin. Savollar bazada turadi va Ustoz panelidan boshqariladi.
