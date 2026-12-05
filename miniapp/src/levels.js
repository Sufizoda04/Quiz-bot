import { useEffect, useState } from 'react';

// Token bo'yicha darajalar
export const LEVELS = [
  { min: 0, name: 'Tolib', icon: 'sprout' },
  { min: 50, name: 'Izlanuvchi', icon: 'bookOpen' },
  { min: 150, name: 'Bilimdon', icon: 'bulb' },
  { min: 300, name: "Ilm ahli", icon: 'star' },
  { min: 600, name: 'Olim', icon: 'crown' },
];

export function levelOf(tokens = 0) {
  let index = 0;
  LEVELS.forEach((l, i) => {
    if (tokens >= l.min) index = i;
  });
  const level = LEVELS[index];
  const next = LEVELS[index + 1] || null;
  const progress = next ? (tokens - level.min) / (next.min - level.min) : 1;
  return { level, next, progress: Math.max(0, Math.min(1, progress)), index };
}

// Raqamni 0 dan berilgan qiymatgacha chiroyli sanash
export function useCountUp(target, ms = 900) {
  const [value, setValue] = useState(0);
  useEffect(() => {
    let raf;
    const startedAt = performance.now();
    const step = (now) => {
      const k = Math.min(1, (now - startedAt) / ms);
      setValue(Math.round(target * (1 - (1 - k) ** 3)));
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target, ms]);
  return value;
}
