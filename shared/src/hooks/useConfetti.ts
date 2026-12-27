// Canvas-конфетти Celebration. Возвращает ref для <canvas>; анимация гаснет и
// стирает канвас, но окно не закрывает: закрытие по концу (~2 с) уносило
// «Поделиться» из-под пальца (docs/INCIDENTS.md, 2026-11-06).
// Нейроинклюзивность: при сниженной анимации (isReducedMotion) конфетти
// не запускается вовсе — окно закрывает человек, как и с анимацией.
import { useEffect, useRef } from 'react';
import { isReducedMotion } from '../utils/reducedMotion';

// Canvas не понимает var() — значения токенов палитры вида читаются при запуске.
const COLOR_TOKENS = ['--accent', '--art-coral', '--accent-hot'];

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  size: number;
  rotation: number;
  vr: number;
  opacity: number;
}

export function useConfetti() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rafRef = useRef<number>(0);

  useEffect(() => {
    if (isReducedMotion()) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d')!;
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    const root = getComputedStyle(document.documentElement);
    const colors = COLOR_TOKENS.map((t) => root.getPropertyValue(t).trim());

    const particles: Particle[] = Array.from({ length: 80 }, () => ({
      x: Math.random() * canvas.width,
      y: -10 - Math.random() * 100,
      vx: (Math.random() - 0.5) * 3,
      vy: 2 + Math.random() * 4,
      color: colors[Math.floor(Math.random() * colors.length)],
      size: 6 + Math.random() * 8,
      rotation: Math.random() * 360,
      vr: (Math.random() - 0.5) * 8,
      opacity: 1,
    }));

    let frame = 0;
    function draw() {
      ctx.clearRect(0, 0, canvas!.width, canvas!.height);
      frame++;
      let alive = false;
      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;
        p.rotation += p.vr;
        if (frame > 60) p.opacity -= 0.015;
        if (p.opacity <= 0 || p.y > canvas!.height) continue;
        alive = true;
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.opacity);
        ctx.translate(p.x, p.y);
        ctx.rotate((p.rotation * Math.PI) / 180);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
        ctx.restore();
      }
      if (alive) {
        rafRef.current = requestAnimationFrame(draw);
      } else {
        ctx.clearRect(0, 0, canvas!.width, canvas!.height);
      }
    }
    rafRef.current = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafRef.current);
  }, []);

  return canvasRef;
}
