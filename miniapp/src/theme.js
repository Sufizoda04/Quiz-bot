import { tg } from './api.js';

// Telegram oynasining yuqori paneli va fon ranglari (styles.css dagi --bg va sarlavha rangi bilan bir xil)
const COLORS = {
  light: { bg: '#f4f1e8', hero: '#052a20' },
  dark: { bg: '#08110d', hero: '#031a13' },
};

let chrome = 'bg';

function paint() {
  const c = COLORS[document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light'];
  try {
    tg?.setHeaderColor?.(chrome === 'hero' ? c.hero : c.bg);
    tg?.setBackgroundColor?.(c.bg);
    tg?.setBottomBarColor?.(c.bg);
  } catch {
    // eski Telegram versiyalari
  }
}

// Telegram'dagi kunduzgi/tungi rejimga moslashish
export function applyTheme() {
  const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  document.documentElement.dataset.theme = tg?.colorScheme || (prefersDark ? 'dark' : 'light');
  paint();
}

// Yashil sarlavhali sahifalarda (bosh sahifa, profil) Telegram paneli ham yashil bo'ladi
export function setChrome(kind) {
  if (kind === chrome) return;
  chrome = kind;
  paint();
}
