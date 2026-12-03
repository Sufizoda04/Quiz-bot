const { PrismaClient } = require('@prisma/client');

// Telegram ID (BigInt) JSON javoblarda matn ko'rinishida chiqishi uchun
// eslint-disable-next-line no-extend-native
BigInt.prototype.toJSON = function toJSON() {
  return this.toString();
};

const prisma = new PrismaClient();

module.exports = prisma;
