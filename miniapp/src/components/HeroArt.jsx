import { starPath } from '../shapes.js';

const RINGS = [96, 76, 56].map((r) => starPath(100, 100, r));

// Yashil sarlavha bloklari uchun bezak: naqsh va sekin aylanuvchi yulduz
export default function HeroArt() {
  return (
    <div className="hero-art" aria-hidden="true">
      <div className="pattern" />
      <svg className="hero-rosette" viewBox="0 0 200 200">
        {RINGS.map((d) => (
          <path key={d} d={d} />
        ))}
        <circle cx="100" cy="100" r="34" />
      </svg>
      <div className="hero-glow" />
    </div>
  );
}
