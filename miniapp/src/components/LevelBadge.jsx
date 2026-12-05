import { useId } from 'react';
import { PATHS } from './Icon.jsx';
import { starPath } from '../shapes.js';
import { LEVELS } from '../levels.js';

// Darajalar: bronza → kumush → zumrad → oltin → zumrad-oltin
const TIERS = [
  { a: '#e9b27c', b: '#985826', ink: '#ffffff' },
  { a: '#e3e9ed', b: '#8494a0', ink: '#ffffff' },
  { a: '#45d3a1', b: '#09684c', ink: '#ffffff' },
  { a: '#ffe49e', b: '#bf8811', ink: '#5a3d00' },
  { a: '#1d7d60', b: '#05271d', ink: '#f3cc66', edge: '#f3cc66' },
];

const OUTER = starPath(24, 24, 22.6);
const INNER = starPath(24, 24, 17.4);

export default function LevelBadge({ index = 0, size = 40, className = '' }) {
  const i = Math.max(0, Math.min(index, TIERS.length - 1));
  const t = TIERS[i];
  const level = LEVELS[Math.min(i, LEVELS.length - 1)];
  const id = `lvl${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  return (
    <svg className={`level-badge ${className}`} width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={t.a} />
          <stop offset="1" stopColor={t.b} />
        </linearGradient>
      </defs>
      <path d={OUTER} fill={`url(#${id})`} stroke={t.edge || '#ffffff'} strokeOpacity={t.edge ? 0.9 : 0.5} strokeWidth="1" />
      <path d={INNER} fill="none" stroke={t.edge || '#ffffff'} strokeOpacity={t.edge ? 0.6 : 0.42} strokeWidth="0.9" />
      <g
        transform="translate(14.5 14.5) scale(0.79)"
        fill="none"
        stroke={t.ink}
        strokeWidth="2.3"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {PATHS[level.icon]}
      </g>
    </svg>
  );
}
