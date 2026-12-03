# Arba'in Navaviya — Telegram Quiz (Mini App + Ustoz Paneli)

## Tuzilma

```
Quizz bot/
├── src/            Node.js backend (bot + API)
├── prisma/         Baza sxemasi, migratsiyalar, seed (51 bo'lim, 156 savol)
├── miniapp/        O'quvchilar uchun React Mini App
├── admin/          Ustoz uchun React Admin Panel
└── .env            Sozlamalar (baza, token, parol) — hech kimga bermang!
```

## Birinchi marta o'rnatish

```powershell
npm.cmd run setup
npx.cmd prisma migrate deploy
npm.cmd run db:seed
npm.cmd run build
```

`.env` faylida `NGROK_AUTHTOKEN` to'ldirilgan bo'lishi kerak (dashboard.ngrok.com → Your Authtoken).

## Har safar ishga tushirish

Eng osoni: loyiha papkasidagi **start.bat** faylini ikki marta bosing.

Yoki terminalda (PowerShell):

```powershell
npm.cmd start
```

> PowerShell'da oddiy `npm` Windows xavfsizlik sozlamasi tufayli ishlamaydi — shuning uchun `npm.cmd` / `npx.cmd` yoziladi.

Shu bitta buyruq: serverni, botni va ngrok tunnelini ishga tushiradi, Telegram'dagi "📚 Test" menyu tugmasini avtomatik yangi manzilga ulaydi. To'xtatish: terminalda `Ctrl + C`.

- Ustoz paneli: http://localhost:3000/admin (parol — `.env` dagi `ADMIN_PASSWORD`)
- Bot: Telegram'da botga `/start` yuboring
- Birinchi ochilishda ngrok "You are about to visit..." sahifasini ko'rsatishi mumkin — **Visit Site** ni bosing.

## Ustoz uchun

- **Hadislar (ochish)** — hadisni darsda o'tgach «Ochish» tugmasini bosing, o'quvchilarda test paydo bo'ladi.
- **Natijalar / O'quvchilar** — kim, qachon, nechta to'g'ri / xato / pass, token. Qatorni bossangiz har bir savol bo'yicha javoblar ko'rinadi.
- **Savollar** — qo'shish, tahrirlash, o'chirish.

## Qoidalar

- Har bir savolga 15 soniya, vaqt tugasa — Pass.
- To'g'ri javob — +5 token (faqat hadis testini birinchi ishlaganda; `.env` da `TOKENS_ONLY_FIRST_ATTEMPT=false` qilsangiz har safar beriladi).
- Testni yarim yo'lda tashlab ketilsa, qolgan savollar Pass bo'lib saqlanadi.
