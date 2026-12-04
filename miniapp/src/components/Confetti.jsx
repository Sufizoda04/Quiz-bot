import { useEffect, useRef } from 'react';

const COLORS = ['#0e7a5b', '#17a57b', '#c9921f', '#f1c453', '#e0464b', '#3b82f6', '#ffffff'];

// Natija yaxshi bo'lganda qisqa konfetti
export default function Confetti({ run }) {
  const ref = useRef(null);

  useEffect(() => {
    if (!run || !ref.current) return undefined;
    const canvas = ref.current;
    const ctx = canvas.getContext('2d');
    const dpr = window.devicePixelRatio || 1;
    canvas.width = window.innerWidth * dpr;
    canvas.height = window.innerHeight * dpr;

    const parts = Array.from({ length: 150 }, () => ({
      x: Math.random() * canvas.width,
      y: -Math.random() * canvas.height * 0.6,
      w: (5 + Math.random() * 6) * dpr,
      h: (8 + Math.random() * 9) * dpr,
      vx: (Math.random() - 0.5) * 2.6 * dpr,
      vy: (2.4 + Math.random() * 3.6) * dpr,
      r: Math.random() * Math.PI,
      vr: (Math.random() - 0.5) * 0.22,
      c: COLORS[Math.floor(Math.random() * COLORS.length)],
    }));

    let frame;
    const startedAt = performance.now();
    const tick = (now) => {
      const t = now - startedAt;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.globalAlpha = Math.max(0, 1 - Math.max(0, t - 2400) / 900);
      parts.forEach((p) => {
        p.x += p.vx + Math.sin((t + p.y) / 300) * 0.6 * dpr;
        p.y += p.vy;
        p.vy += 0.035 * dpr;
        p.r += p.vr;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.r);
        ctx.fillStyle = p.c;
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        ctx.restore();
      });
      if (t < 3300) frame = requestAnimationFrame(tick);
      else ctx.clearRect(0, 0, canvas.width, canvas.height);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [run]);

  return <canvas ref={ref} className="confetti" aria-hidden="true" />;
}
