import { useId } from 'react';
import { starPath } from '../shapes.js';

const STAR = starPath(12, 12, 5.3);

// Oltin tanga (token belgisi)
export default function Coin({ size = 20, className = '' }) {
  const id = `coin${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  return (
    <svg className={`coin ${className}`} width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <defs>
        <radialGradient id={id} cx="34%" cy="28%" r="80%">
          <stop offset="0" stopColor="#fff7dc" />
          <stop offset="0.42" stopColor="#f2c95c" />
          <stop offset="1" stopColor="#ad770b" />
        </radialGradient>
      </defs>
      <circle cx="12" cy="12" r="11.2" fill={`url(#${id})`} stroke="#8a5d05" strokeOpacity="0.35" strokeWidth="0.8" />
      <circle cx="12" cy="12" r="8.3" fill="none" stroke="#8a5d05" strokeOpacity="0.42" strokeWidth="0.9" />
      <path d={STAR} fill="#8a5d05" fillOpacity="0.6" />
    </svg>
  );
}
