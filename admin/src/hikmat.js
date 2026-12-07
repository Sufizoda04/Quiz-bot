// Ustoz paneli uchun matnlar: Bismillah va ilm o'rgatish fazilati haqidagi hadislar (har kuni bittasi)

export const BISMILLAH = 'بِسْمِ اللَّهِ الرَّحْمَنِ الرَّحِيمِ';

export const HIKMATLAR = [
  {
    text: "Albatta, Alloh, Uning farishtalari, osmonlar va yer ahli, hatto inidagi chumoli va baliq ham odamlarga yaxshilikni o'rgatuvchiga salavot aytadi.",
    source: 'Imom Termiziy rivoyati',
  },
  {
    text: "Kim yaxshilikka yo'l ko'rsatsa, unga o'sha yaxshilikni qilgan kishining ajricha ajr bor.",
    source: 'Imom Muslim rivoyati',
  },
  {
    text: "Inson vafot etsa, amali uziladi, faqat uch narsa bundan mustasno: joriy sadaqa, manfaat beradigan ilm yoki uning haqqiga duo qiladigan solih farzand.",
    source: 'Imom Muslim rivoyati',
  },
  {
    text: "Sizlarning eng yaxshingiz Qur'onni o'rgangan va uni o'rgatganingizdir.",
    source: 'Imom Buxoriy rivoyati',
  },
  {
    text: "Kim ilm talabida bir yo'lga yursa, Alloh unga jannat yo'lini oson qilib qo'yadi.",
    source: 'Imom Muslim rivoyati',
  },
];

export function dailyHikmat(date = new Date()) {
  const start = new Date(date.getFullYear(), 0, 0);
  const day = Math.floor((date - start) / 86400000);
  return HIKMATLAR[day % HIKMATLAR.length];
}

const WEEKDAYS = ['Yakshanba', 'Dushanba', 'Seshanba', 'Chorshanba', 'Payshanba', 'Juma', 'Shanba'];
const MONTHS = ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr'];

// "Shanba, 6-dekabr, 2026"
export function todayLabel(date = new Date()) {
  return `${WEEKDAYS[date.getDay()]}, ${date.getDate()}-${MONTHS[date.getMonth()]}, ${date.getFullYear()}`;
}
