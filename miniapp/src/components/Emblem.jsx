import { useId } from 'react';
import { PATHS } from './Icon.jsx';
import { ARCH, ARCH_INNER, starPath } from '../shapes.js';

// Mehrob (ravoq) shaklidagi bezakli belgi: tanishtiruv, parol, natija va bo'sh holatlar uchun
const TONES = {
  brand: ['#18a77d', '#063a2b'],
  gold: ['#efc463', '#956506'],
  bad: ['#ec6a6e', '#8c1c22'],
};

export default function Emblem({ icon = 'bookOpen', tone = 'brand', size = 150, className = '' }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const grad = `eg${uid}`;
  const pat = `ep${uid}`;
  const clip = `ec${uid}`;
  const glow = `el${uid}`;
  const [a, b] = TONES[tone] || TONES.brand;
  return (
    <svg
      className={`emblem ${className}`}
      width={size}
      height={Math.round((size * 180) / 160)}
      viewBox="0 0 160 180"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={grad} x1="0" y1="0" x2="0.45" y2="1">
          <stop offset="0" stopColor={a} />
          <stop offset="1" stopColor={b} />
        </linearGradient>
        <radialGradient id={glow} cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.3" />
          <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
        </radialGradient>
        <pattern id={pat} width="40" height="40" patternUnits="userSpaceOnUse">
          <path d={starPath(20, 20, 11)} fill="none" stroke="#ffffff" strokeOpacity="0.14" strokeWidth="1" />
          <path d="M0 0l6 6M40 0l-6 6M0 40l6-6M40 40l-6-6" stroke="#ffffff" strokeOpacity="0.1" strokeWidth="1" />
        </pattern>
        <clipPath id={clip}>
          <path d={ARCH} />
        </clipPath>
      </defs>
      <path d={ARCH} fill={`url(#${grad})`} />
      <g clipPath={`url(#${clip})`}>
        <rect width="160" height="180" fill={`url(#${pat})`} />
        <ellipse cx="80" cy="108" rx="64" ry="60" fill={`url(#${glow})`} />
      </g>
      <path d={ARCH_INNER} fill="none" stroke="#f3cc66" strokeOpacity="0.8" strokeWidth="2" />
      <path d={starPath(80, 46, 6)} fill="#f3cc66" />
      <g
        transform="translate(56 84) scale(2)"
        fill="none"
        stroke="#ffffff"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {PATHS[icon]}
      </g>
    </svg>
  );
}
