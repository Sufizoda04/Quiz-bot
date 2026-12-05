// "Kun hikmati" — kitobdagi hadislardan qisqa iqtiboslar (har kuni bittasi)
export const QUOTES = [
  { text: "Albatta, amallar niyatlarga bog'liqdir.", source: 'Buxoriy va Muslim rivoyati' },
  { text: 'Din — nasihatdir.', source: 'Muslim rivoyati' },
  { text: "Seni shubhaga solgan narsani qo'ygin-da, shubhalantirmaydigan narsani ol.", source: 'Termiziy va Nasoiy rivoyati' },
  {
    text: "Kishining o'zi uchun muhim bo'lmagan narsalarni tark qilishi uning Islomi chiroyli ekanligidandir.",
    source: 'Termiziy va Ibn Moja rivoyati',
  },
  {
    text: "Sizlarning birovingiz o'ziga yaxshi ko'rgan narsani birodariga ham yaxshi ko'rmaguncha iymonli bo'la olmaydi.",
    source: 'Buxoriy va Muslim rivoyati',
  },
  {
    text: "Kim Allohga va Oxirat kuniga iymon keltirgan bo'lsa, yaxshi so'zlarni gapirsin yoki sukut saqlasin.",
    source: 'Buxoriy va Muslim rivoyati',
  },
  { text: "G'azab qilma!", source: 'Buxoriy rivoyati' },
  { text: 'Alloh pokdir va faqat pok narsanigina qabul qiladi.', source: 'Muslim rivoyati' },
  {
    text: "Kuchli deb hammani yengadigan kishiga aytilmaydi. G'azablangan paytda o'zini qo'lga ololgan odam kuchlidir.",
    source: 'Buxoriy va Muslim rivoyati',
  },
  { text: "Din yengillikdir. Yengil qilinglar, og'irlashtirmanglar.", source: 'Buxoriy rivoyati' },
  { text: 'Ilm talab qilish har bir musulmonga farzdir.', source: 'Bayhaqiy rivoyati' },
  {
    text: "Eng yaxshilaringiz Qur'onni o'rgangan va uni boshqalarga o'rgatganlaringizdir.",
    source: 'Buxoriy rivoyati',
  },
  { text: "Nimaga buyurgan bo'lsam, imkon qadar o'sha narsani bajaringlar.", source: 'Buxoriy va Muslim rivoyati' },
];

export function dailyQuote(date = new Date()) {
  const start = new Date(date.getFullYear(), 0, 0);
  const day = Math.floor((date - start) / 86400000);
  return QUOTES[day % QUOTES.length];
}
