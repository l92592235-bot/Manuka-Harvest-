import { BEE_ASSET_URL } from '../data/manukaData';

export interface ProcessedBeeSprite {
  canvas: HTMLCanvasElement;
  aspect: number;
}

/**
 * Loads the attached bee image and performs edge-connected BFS white background removal
 * so the bee floats cleanly over the sky while keeping its white eye highlights intact.
 */
let cachedBeePromise: Promise<ProcessedBeeSprite | null> | null = null;

export function loadCutoutBeeSprite(): Promise<ProcessedBeeSprite | null> {
  if (cachedBeePromise) return cachedBeePromise;
  cachedBeePromise = new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const maxDim = 280;
        const scale = Math.min(1, maxDim / Math.max(img.naturalWidth, img.naturalHeight));
        const w = Math.max(1, Math.round(img.naturalWidth * scale));
        const h = Math.max(1, Math.round(img.naturalHeight * scale));

        const off = document.createElement('canvas');
        off.width = w;
        off.height = h;
        const ctx = off.getContext('2d', { willReadFrequently: true });
        if (!ctx) {
          resolve(null);
          return;
        }

        ctx.drawImage(img, 0, 0, w, h);
        const imageData = ctx.getImageData(0, 0, w, h);
        const data = imageData.data;

        const isNearWhite = (idx: number): boolean => {
          const r = data[idx];
          const g = data[idx + 1];
          const b = data[idx + 2];
          const a = data[idx + 3];
          if (a < 10) return true;
          const maxC = Math.max(r, g, b);
          const minC = Math.min(r, g, b);
          return r >= 238 && g >= 236 && b >= 230 && maxC - minC <= 22;
        };

        // Flood-fill only from image borders to avoid clearing eye sclera.
        const visited = new Uint8Array(w * h);
        const queue = new Int32Array(w * h);
        let head = 0;
        let tail = 0;

        const enqueue = (x: number, y: number) => {
          if (x < 0 || x >= w || y < 0 || y >= h) return;
          const p = y * w + x;
          if (visited[p]) return;
          const idx = p * 4;
          if (!isNearWhite(idx)) return;
          visited[p] = 1;
          queue[tail++] = p;
        };

        for (let x = 0; x < w; x++) {
          enqueue(x, 0);
          enqueue(x, h - 1);
        }
        for (let y = 0; y < h; y++) {
          enqueue(0, y);
          enqueue(w - 1, y);
        }

        while (head < tail) {
          const p = queue[head++];
          const x = p % w;
          const y = (p - x) / w;
          data[p * 4 + 3] = 0;

          if (x > 0) enqueue(x - 1, y);
          if (x < w - 1) enqueue(x + 1, y);
          if (y > 0) enqueue(x, y - 1);
          if (y < h - 1) enqueue(x, y + 1);
        }

        // Subtle anti-halo edge softening for pixels adjacent to removed background.
        for (let y = 1; y < h - 1; y++) {
          for (let x = 1; x < w - 1; x++) {
            const p = y * w + x;
            if (visited[p]) continue;
            const touchesBg =
              visited[p - 1] || visited[p + 1] || visited[p - w] || visited[p + w];
            if (!touchesBg) continue;
            const idx = p * 4;
            const r = data[idx];
            const g = data[idx + 1];
            const b = data[idx + 2];
            const maxC = Math.max(r, g, b);
            const minC = Math.min(r, g, b);
            const lum = (r + g + b) / 3;
            if (lum > 218 && maxC - minC < 30) {
              const factor = Math.max(0.15, (244 - lum) / 26);
              data[idx + 3] = Math.round(data[idx + 3] * factor);
            }
          }
        }

        ctx.putImageData(imageData, 0, 0);

        // Compute tight bounding box of non-transparent pixels.
        let minX = w;
        let minY = h;
        let maxX = 0;
        let maxY = 0;
        for (let y = 0; y < h; y++) {
          for (let x = 0; x < w; x++) {
            const a = data[(y * w + x) * 4 + 3];
            if (a > 18) {
              if (x < minX) minX = x;
              if (x > maxX) maxX = x;
              if (y < minY) minY = y;
              if (y > maxY) maxY = y;
            }
          }
        }

        if (maxX <= minX || maxY <= minY) {
          resolve({ canvas: off, aspect: w / h });
          return;
        }

        const pad = 4;
        const cx = Math.max(0, minX - pad);
        const cy = Math.max(0, minY - pad);
        const cw = Math.min(w - cx, maxX - minX + pad * 2);
        const ch = Math.min(h - cy, maxY - minY + pad * 2);

        const cropped = document.createElement('canvas');
        cropped.width = cw;
        cropped.height = ch;
        const cctx = cropped.getContext('2d');
        if (!cctx) {
          resolve({ canvas: off, aspect: w / h });
          return;
        }
        cctx.drawImage(off, cx, cy, cw, ch, 0, 0, cw, ch);

        resolve({ canvas: cropped, aspect: cw / ch });
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = BEE_ASSET_URL;
  });
  return cachedBeePromise;
}

/**
 * Clean procedural bee fallback in case the image fails to load.
 */
export function drawFallbackBee(ctx: CanvasRenderingContext2D, size: number, time: number): void {
  const wingFlap = Math.sin(time * 24) * 0.25;
  ctx.save();

  // Wings
  ctx.fillStyle = 'rgba(255, 250, 235, 0.78)';
  ctx.strokeStyle = 'rgba(130, 100, 60, 0.45)';
  ctx.lineWidth = 1.2;

  ctx.save();
  ctx.translate(size * 0.08, -size * 0.14);
  ctx.rotate(0.45 + wingFlap);
  ctx.beginPath();
  ctx.ellipse(0, -size * 0.2, size * 0.14, size * 0.26, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  ctx.save();
  ctx.translate(size * 0.16, -size * 0.08);
  ctx.rotate(0.85 - wingFlap * 0.7);
  ctx.beginPath();
  ctx.ellipse(0, -size * 0.16, size * 0.1, size * 0.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Body
  ctx.fillStyle = '#f4b41a';
  ctx.beginPath();
  ctx.ellipse(0, 0, size * 0.34, size * 0.24, 0, 0, Math.PI * 2);
  ctx.fill();

  // Stripes
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(0, 0, size * 0.34, size * 0.24, 0, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = '#2d1c0c';
  ctx.fillRect(-size * 0.05, -size * 0.28, size * 0.11, size * 0.56);
  ctx.fillRect(size * 0.14, -size * 0.28, size * 0.11, size * 0.56);
  ctx.restore();

  // Eye (facing left to match sprite orientation)
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(-size * 0.2, -size * 0.05, size * 0.085, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1b140d';
  ctx.beginPath();
  ctx.arc(-size * 0.22, -size * 0.05, size * 0.045, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}
