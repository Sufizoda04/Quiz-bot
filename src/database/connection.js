const { PrismaClient } = require('@prisma/client');
require('../config/default'); // .env faylini o'qiydi
const { withWakeUpTime } = require('./url');

// Telegram ID (BigInt) JSON javoblarda matn ko'rinishida chiqishi uchun
// eslint-disable-next-line no-extend-native
BigInt.prototype.toJSON = function toJSON() {
  return this.toString();
};

const prisma = new PrismaClient({ datasourceUrl: withWakeUpTime(process.env.DATABASE_URL) });

module.exports = prisma;
