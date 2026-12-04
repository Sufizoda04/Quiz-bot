import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import './styles.css';

const tg = window.Telegram?.WebApp;

// Telegram'dagi kunduzgi/tungi rejimga moslashish
function applyTheme() {
  const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  const scheme = tg?.colorScheme || (prefersDark ? 'dark' : 'light');
  document.documentElement.dataset.theme = scheme;
  const bg = scheme === 'dark' ? '#0a120f' : '#f5f3ec';
  try {
    tg?.setHeaderColor(bg);
    tg?.setBackgroundColor(bg);
    tg?.setBottomBarColor?.(bg);
  } catch {
    // eski Telegram versiyalari
  }
}

applyTheme();
if (tg) {
  tg.ready();
  tg.expand();
  tg.onEvent?.('themeChanged', applyTheme);
}

createRoot(document.getElementById('root')).render(<App />);
