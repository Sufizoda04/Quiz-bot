const crypto = require('crypto');
const prisma = require('../database/connection');
const config = require('../config/default');

// Chalkashtirmaydigan belgilar (0/O, 1/I yo'q)
const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function normalizeCode(value) {
  return String(value || '')
    .trim()
    .toUpperCase()
    .replace(/\s+/g, '');
}

function randomCode(length = 6) {
  let code = '';
  for (let i = 0; i < length; i += 1) code += CODE_ALPHABET[crypto.randomInt(CODE_ALPHABET.length)];
  return code;
}

async function get(key) {
  const row = await prisma.setting.findUnique({ where: { key } });
  return row ? row.value : null;
}

async function set(key, value) {
  return prisma.setting.upsert({
    where: { key },
    update: { value: String(value) },
    create: { key, value: String(value) },
  });
}

// Botga kirish paroli. Hali o'rnatilmagan bo'lsa, tasodifiy parol yaratiladi.
async function getAccessCode() {
  const row = await prisma.setting.upsert({
    where: { key: 'accessCode' },
    update: {},
    create: { key: 'accessCode', value: randomCode() },
  });
  return row.value;
}

async function setAccessCode(value) {
  const code = normalizeCode(value);
  if (code.length < 4 || code.length > 32) {
    const err = new Error("Parol 4 dan 32 tagacha belgidan iborat bo'lsin (bo'sh joysiz)");
    err.status = 400;
    throw err;
  }
  await set('accessCode', code);
  return code;
}

async function regenerateAccessCode() {
  const code = randomCode();
  await set('accessCode', code);
  return code;
}

// Bitta testdagi savollar soni (0 — mavzudagi barcha savollar)
async function getQuestionsPerQuiz() {
  const value = Number(await get('questionsPerQuiz'));
  return Number.isInteger(value) && value > 0 ? value : 0;
}

async function setQuestionsPerQuiz(value) {
  const n = Number(value);
  if (!Number.isInteger(n) || n < 0 || n > 100) {
    const err = new Error("Savollar soni 0 dan 100 gacha bo'lsin (0 — hammasi)");
    err.status = 400;
    throw err;
  }
  await set('questionsPerQuiz', n);
  return n;
}

// Keyingi mavzu avtomatik ochilishi uchun kerakli natija (foiz)
async function getPassPercent() {
  const value = Number(await get('passPercent'));
  return Number.isInteger(value) && value > 0 ? value : config.defaultPassPercent;
}

async function setPassPercent(value) {
  const n = Number(value);
  if (!Number.isInteger(n) || n < 1 || n > 100) {
    const err = new Error("O'tish foizi 1 dan 100 gacha butun son bo'lsin");
    err.status = 400;
    throw err;
  }
  await set('passPercent', n);
  return n;
}

module.exports = {
  normalizeCode,
  getAccessCode,
  setAccessCode,
  regenerateAccessCode,
  getQuestionsPerQuiz,
  setQuestionsPerQuiz,
  getPassPercent,
  setPassPercent,
};
