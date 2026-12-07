// Islomiy naqsh shakllari (SVG yo'llari) — Mini App'dagi bilan bir xil

// Sakkiz qirrali yulduz (Rub al-hizb): ichki radius ≈ 0.765 * tashqi radius
export function starPath(cx, cy, R, r = R * 0.765, points = 8, rotate = -90) {
  const n = points * 2;
  let d = '';
  for (let i = 0; i < n; i += 1) {
    const a = ((rotate + (i * 360) / n) * Math.PI) / 180;
    const rr = i % 2 === 0 ? R : r;
    d += `${i ? 'L' : 'M'}${(cx + rr * Math.cos(a)).toFixed(2)} ${(cy + rr * Math.sin(a)).toFixed(2)}`;
  }
  return `${d}Z`;
}

// Mehrob (ravoq) shakli: 160 x 180 o'lchamdagi maydon uchun
export const ARCH = 'M14 180V86C14 50 42 26 80 6c38 20 66 44 66 80v94z';
export const ARCH_INNER = 'M27 180V89c0-28 22-48 53-66 31 18 53 38 53 66v91';
