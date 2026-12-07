import { useId } from 'react';
import { PATHS } from './Icon.jsx';
import { ARCH, ARCH_INNER, starPath } from '../shapes.js';

// Islomiy bezaklar: Mini App ("Ilm yo'li" bot) dizayni bilan bir xil uslubda

const RINGS = [96, 76, 56].map((r) => starPath(100, 100, r));

// Sekin aylanuvchi sakkiz qirrali yulduzlar halqasi
export function Rosette({ className = '' }) {
  return (
    <svg className={`rosette ${className}`} viewBox="0 0 200 200" aria-hidden="true">
      {RINGS.map((d) => (
        <path key={d} d={d} />
      ))}
      <circle cx="100" cy="100" r="34" />
    </svg>
  );
}

// Yashil bloklar uchun bezak qatlami: naqsh, yulduz halqasi va yorug'lik
export function HeroArt({ rosette = true }) {
  return (
    <div className="hero-art" aria-hidden="true">
      <div className="pattern pattern-gold" />
      {rosette && <Rosette className="hero-rosette" />}
      <div className="hero-glow" />
    </div>
  );
}

const STAR = starPath(50, 50, 48);
const STAR_INNER = starPath(50, 50, 40);

// Sakkiz qirrali yulduz ichida belgi yoki raqam (ikonka, o'rin, qadam raqami)
export function StarBadge({ children, tone = 'brand', size = 46, className = '' }) {
  return (
    <span className={`star-badge ${tone} ${className}`} style={{ width: size, height: size }}>
      <svg viewBox="0 0 100 100" aria-hidden="true">
        <path className="sb-fill" d={STAR} />
        <path className="sb-line" d={STAR_INNER} />
      </svg>
      <span className="sb-content">{children}</span>
    </span>
  );
}

// Mehrob (ravoq) shaklidagi belgi — bo'sh holatlar uchun
const TONES = {
  brand: ['#18a77d', '#063a2b'],
  gold: ['#efc463', '#956506'],
};
export function Emblem({ icon = 'bookOpen', tone = 'brand', size = 96, className = '' }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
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
        <linearGradient id={`eg${uid}`} x1="0" y1="0" x2="0.45" y2="1">
          <stop offset="0" stopColor={a} />
          <stop offset="1" stopColor={b} />
        </linearGradient>
        <radialGradient id={`el${uid}`} cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.3" />
          <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
        </radialGradient>
        <pattern id={`ep${uid}`} width="40" height="40" patternUnits="userSpaceOnUse">
          <path d={starPath(20, 20, 11)} fill="none" stroke="#ffffff" strokeOpacity="0.14" strokeWidth="1" />
          <path d="M0 0l6 6M40 0l-6 6M0 40l6-6M40 40l-6-6" stroke="#ffffff" strokeOpacity="0.1" strokeWidth="1" />
        </pattern>
        <clipPath id={`ec${uid}`}>
          <path d={ARCH} />
        </clipPath>
      </defs>
      <path d={ARCH} fill={`url(#eg${uid})`} />
      <g clipPath={`url(#ec${uid})`}>
        <rect width="160" height="180" fill={`url(#ep${uid})`} />
        <ellipse cx="80" cy="108" rx="64" ry="60" fill={`url(#el${uid})`} />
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

// Bo'sh holat: mehrob belgisi, sarlavha va izoh
export function EmptyState({ icon = 'bookOpen', tone = 'brand', title, children }) {
  return (
    <div className="empty-state">
      <Emblem icon={icon} tone={tone} size={74} />
      <b>{title}</b>
      {children && <p className="muted small">{children}</p>}
    </div>
  );
}

// Bezakli ajratgich: chiziq — yulduz — chiziq
export function Divider({ className = '' }) {
  return (
    <span className={`orn-divider ${className}`} aria-hidden="true">
      <i />
      <svg viewBox="0 0 20 20">
        <path d={starPath(10, 10, 9)} />
      </svg>
      <i />
    </span>
  );
}
