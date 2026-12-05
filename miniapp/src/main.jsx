import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import { tg } from './api.js';
import { applyTheme } from './theme.js';
import './styles.css';

applyTheme();
if (tg) {
  tg.ready();
  tg.expand();
  tg.onEvent?.('themeChanged', applyTheme);
}

createRoot(document.getElementById('root')).render(<App />);
