import { useEffect, useState } from 'react';
import { initials } from '../api.js';

const TONES = [
  ['#19a87d', '#0a5640'],
  ['#e2b650', '#9c6a09'],
  ['#5d8fe8', '#2c4ca3'],
  ['#c96d93', '#7a2d50'],
  ['#4db4c5', '#1d6b78'],
  ['#e08b5c', '#984820'],
  ['#8f7de6', '#4b39a5'],
];

function toneOf(name = '') {
  let h = 0;
  for (const ch of String(name)) h = (h * 31 + ch.codePointAt(0)) >>> 0;
  return TONES[h % TONES.length];
}

// Telegram profil rasmi; rasm bo'lmasa — ism bosh harflari
export default function Avatar({ srcs = [], name = '', size = 40, className = '' }) {
  const list = srcs.filter(Boolean);
  const key = list.join('|');
  const [idx, setIdx] = useState(0);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    setIdx(0);
    setLoaded(false);
  }, [key]);

  const src = list[idx];
  const [a, b] = toneOf(name);
  return (
    <span
      className={`avatar ${className}`}
      style={{ width: size, height: size, fontSize: Math.round(size * 0.36), background: `linear-gradient(135deg, ${a}, ${b})` }}
    >
      <span className="avatar-initials">{initials(name)}</span>
      {src && (
        <img
          key={src}
          src={src}
          alt=""
          loading="lazy"
          decoding="async"
          className={loaded ? 'on' : ''}
          onLoad={() => setLoaded(true)}
          onError={() => {
            setLoaded(false);
            setIdx((i) => i + 1);
          }}
        />
      )}
    </span>
  );
}
