import { useEffect, useRef } from 'react';
import { drawFallbackBee, loadCutoutBeeSprite } from '../game/beeSprite';

interface BeeShowcaseProps {
  size?: number;
  className?: string;
}

/**
 * Renders the white-background-removed attached bee cleanly on a small canvas
 * so it sits harmoniously next to the product image on the start screen.
 */
export function BeeShowcase({ size = 112, className = '' }: BeeShowcaseProps) {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(size * dpr);
    canvas.height = Math.round(size * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    let cancelled = false;
    let rafId = 0;

    loadCutoutBeeSprite().then((sprite) => {
      if (cancelled) return;
      const start = performance.now();

      const draw = (now: number) => {
        if (cancelled) return;
        const t = (now - start) / 1000;
        ctx.clearRect(0, 0, size, size);

        const bobY = Math.sin(t * 2.8) * 5;
        ctx.save();
        ctx.translate(size / 2, size / 2 + bobY);
        ctx.rotate(Math.sin(t * 1.9) * 0.05);

        if (sprite) {
          const h = size * 0.86;
          const w = h * sprite.aspect;
          const maxW = size * 0.92;
          const scale = w > maxW ? maxW / w : 1;
          ctx.drawImage(sprite.canvas, (-w * scale) / 2, (-h * scale) / 2, w * scale, h * scale);
        } else {
          drawFallbackBee(ctx, size * 0.78, t);
        }
        ctx.restore();

        rafId = requestAnimationFrame(draw);
      };

      rafId = requestAnimationFrame(draw);
    });

    return () => {
      cancelled = true;
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [size]);

  return (
    <canvas
      ref={ref}
      style={{ width: size, height: size }}
      className={`shrink-0 ${className}`}
      aria-hidden="true"
    />
  );
}
