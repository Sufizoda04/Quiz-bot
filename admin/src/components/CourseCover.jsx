import { useId } from 'react';
import { starPath } from '../shapes.js';

// Darslik muqovasi (Mini App'dagi bilan bir xil): rang ustoz tanlagan belgiga qarab, o'rtada naqsh va bosh harf
const PALETTES = {
  emerald: ['#14936d', '#06422f', '#f1c453'],
  navy: ['#2f6690', '#12284a', '#f1c453'],
  ruby: ['#a9434f', '#531923', '#f3cf7a'],
  amber: ['#c8822b', '#6b3a0b', '#fde3a7'],
  teal: ['#2a918b', '#0e3d3b', '#f1c453'],
  plum: ['#8b509f', '#3b1c48', '#f3cf7a'],
  slate: ['#5c6c7b', '#222b34', '#f1c453'],
};
const BY_EMOJI = {
  '\u{1F4D7}': 'emerald',
  '\u{1F4D6}': 'emerald',
  '\u{1F4D8}': 'navy',
  '\u{1F319}': 'navy',
  '\u{1F4D5}': 'ruby',
  '\u{1F4D9}': 'amber',
  '\u{1F4D4}': 'amber',
  '\u{1F4D2}': 'amber',
  '\u{1F4DA}': 'teal',
  '\u{1F54C}': 'teal',
  '\u{1F932}': 'plum',
  '\u{1F4D3}': 'slate',
};
const ORDER = ['emerald', 'navy', 'ruby', 'teal', 'amber', 'plum', 'slate'];

const BIG = starPath(32, 32, 23);
const SMALL = starPath(32, 32, 15.5);

export default function CourseCover({ course, size = 52, className = '' }) {
  const id = `cov${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const name = BY_EMOJI[course.emoji] || ORDER[(Number(course.id) || 0) % ORDER.length];
  const [a, b, g] = PALETTES[name];
  const letter = (String(course.title || '?').trim()[0] || '?').toUpperCase();
  return (
    <svg className={`cover ${className}`} width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={a} />
          <stop offset="1" stopColor={b} />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="18" fill={`url(#${id})`} />
      <path d={BIG} fill="none" stroke={g} strokeOpacity="0.5" strokeWidth="1.3" />
      <path d={SMALL} fill={g} fillOpacity="0.14" stroke={g} strokeOpacity="0.42" strokeWidth="1" />
      <text
        x="32"
        y="33"
        textAnchor="middle"
        dominantBaseline="central"
        fontFamily="'Playfair Display', Georgia, serif"
        fontWeight="700"
        fontSize="22"
        fill="#ffffff"
      >
        {letter}
      </text>
    </svg>
  );
}
