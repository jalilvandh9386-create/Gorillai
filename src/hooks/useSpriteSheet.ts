import { useEffect, useState } from "react";
import { ARM_NORMALIZED_PIVOTS, DEFAULT_SPRITE_RECTS } from "../lib/calibration";
import type { SpriteCanvasMap, SpriteKey, SpritePivotMap, SpriteRect } from "../types/workspace";

interface UseSpriteSheetResult {
  sprites: SpriteCanvasMap;
  armPivots: SpritePivotMap;
  ready: boolean;
  error: string | null;
  sheetSize: { w: number; h: number } | null;
  detectedBoxesCount: number;
  rects: Record<SpriteKey, SpriteRect>;
}

const ARM_KEYS: ReadonlySet<SpriteKey> = new Set<SpriteKey>([
  "armThinking",
  "armTyping1",
  "armTyping2",
  "armThumbsUp",
]);

/**
 * Strips solid #FF00FF magenta and near-magenta anti-aliased fringe pixels,
 * applying despill so dark outlines never show a pink halo.
 * Carefully preserves pink hearts (r >> b) and tan muzzle skin (r > g > b).
 */
function applyChromaKey(
  imageData: ImageData,
  tolerance: number,
  despillStrength: number
): void {
  const data = imageData.data;
  const hardThreshold = Math.max(40, 108 - tolerance * 1.48);
  const softThreshold = Math.max(12, 46 - tolerance * 0.72);
  const gCap = Math.min(172, 92 + tolerance * 1.7);

  for (let i = 0; i < data.length; i += 4) {
    let r = data[i];
    const g = data[i + 1];
    let b = data[i + 2];

    const rbDiff = Math.abs(r - b);
    const minRB = Math.min(r, b);
    const magExcess = minRB - g;

    if (g < gCap && rbDiff < 82) {
      if (r > 150 && b > 150 && magExcess > hardThreshold) {
        data[i + 3] = 0;
        continue;
      }
      if (magExcess > softThreshold) {
        const t = Math.min(
          1,
          (magExcess - softThreshold) / Math.max(1, hardThreshold - softThreshold)
        );
        const newAlpha = Math.round(255 * (1 - t * 0.96));
        data[i + 3] = Math.min(data[i + 3], newAlpha);

        if (despillStrength > 0) {
          const cap = g + (1 - despillStrength) * magExcess + 8;
          r = Math.min(r, cap);
          b = Math.min(b, cap);
          data[i] = Math.round(r);
          data[i + 2] = Math.round(b);
        }
      }
    }
  }
}

/**
 * Second-pass perimeter cleanup strictly for sliced arm sprites:
 * 1. Removes stray magenta halo/border pixels adjacent to transparency.
 * 2. Eliminates isolated tiny dust specks (< 36px) so only the single arm remains.
 */
function cleanArmEdges(canvas: HTMLCanvasElement, despillStrength: number): void {
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return;
  const { width: w, height: h } = canvas;
  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;

  const alphaCopy = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) alphaCopy[i] = d[i * 4 + 3];

  const hasTransparentNeighbor = (x: number, y: number): boolean => {
    for (let dy = -1; dy <= 1; dy++) {
      const ny = y + dy;
      if (ny < 0 || ny >= h) return true;
      for (let dx = -1; dx <= 1; dx++) {
        const nx = x + dx;
        if (nx < 0 || nx >= w) return true;
        if (alphaCopy[ny * w + nx] < 60) return true;
      }
    }
    return false;
  };

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const p = (y * w + x) * 4;
      if (d[p + 3] === 0) continue;
      if (hasTransparentNeighbor(x, y)) {
        let r = d[p];
        const g = d[p + 1];
        let b = d[p + 2];
        const magExcess = Math.min(r, b) - g;
        const rbDiff = Math.abs(r - b);
        if (r > 118 && b > 118 && g < 148 && rbDiff < 86 && magExcess > 40) {
          d[p + 3] = 0;
          continue;
        }
        if (magExcess > 18 && rbDiff < 92 && g < 158) {
          const strength = Math.max(0.68, despillStrength);
          const cap = g + (1 - strength) * magExcess + 5;
          r = Math.min(r, cap);
          b = Math.min(b, cap);
          d[p] = Math.round(r);
          d[p + 2] = Math.round(b);
          if (d[p + 3] < 165) d[p + 3] = 0;
        }
      }
    }
  }

  // Keep only the single largest connected arm island
  const visited = new Uint8Array(w * h);
  const qx = new Int32Array(w * h);
  const qy = new Int32Array(w * h);
  const islands: Array<{ pixels: number[] }> = [];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const start = y * w + x;
      if (visited[start] || d[start * 4 + 3] < 40) continue;
      let head = 0;
      let tail = 0;
      qx[tail] = x;
      qy[tail] = y;
      tail++;
      visited[start] = 1;
      const pixels: number[] = [];
      while (head < tail) {
        const cx = qx[head];
        const cy = qy[head];
        head++;
        pixels.push(cy * w + cx);
        for (let dy = -1; dy <= 1; dy++) {
          const ny = cy + dy;
          if (ny < 0 || ny >= h) continue;
          for (let dx = -1; dx <= 1; dx++) {
            const nx = cx + dx;
            if (nx < 0 || nx >= w) continue;
            const nIdx = ny * w + nx;
            if (!visited[nIdx] && d[nIdx * 4 + 3] >= 40) {
              visited[nIdx] = 1;
              qx[tail] = nx;
              qy[tail] = ny;
              tail++;
            }
          }
        }
      }
      islands.push({ pixels });
    }
  }
  if (islands.length > 1) {
    islands.sort((a, b) => b.pixels.length - a.pixels.length);
    for (let k = 1; k < islands.length; k++) {
      for (const idx of islands[k].pixels) {
        d[idx * 4 + 3] = 0;
      }
    }
  }

  ctx.putImageData(img, 0, 0);
}

/** Auto-trims empty transparent padding so every arm sprite sits in a tight bounding box */
function trimTransparent(canvas: HTMLCanvasElement): HTMLCanvasElement {
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return canvas;
  const { width: w, height: h } = canvas;
  const d = ctx.getImageData(0, 0, w, h).data;
  let minX = w,
    minY = h,
    maxX = -1,
    maxY = -1;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (d[(y * w + x) * 4 + 3] > 20) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX < minX || maxY < minY) return canvas;
  const tw = maxX - minX + 1;
  const th = maxY - minY + 1;
  const out = document.createElement("canvas");
  out.width = tw;
  out.height = th;
  const octx = out.getContext("2d")!;
  octx.imageSmoothingEnabled = false;
  octx.drawImage(canvas, minX, minY, tw, th, 0, 0, tw, th);
  return out;
}

function detectConnectedComponentCount(canvas: HTMLCanvasElement): number {
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return 0;
  const scale = 2;
  const sw = Math.floor(canvas.width / scale);
  const sh = Math.floor(canvas.height / scale);
  const tmp = document.createElement("canvas");
  tmp.width = sw;
  tmp.height = sh;
  const tctx = tmp.getContext("2d", { willReadFrequently: true })!;
  tctx.imageSmoothingEnabled = false;
  tctx.drawImage(canvas, 0, 0, sw, sh);
  const px = tctx.getImageData(0, 0, sw, sh).data;
  const visited = new Uint8Array(sw * sh);
  const qx = new Int32Array(sw * sh);
  const qy = new Int32Array(sw * sh);
  let components = 0;
  for (let y = 0; y < sh; y++) {
    for (let x = 0; x < sw; x++) {
      const idx = y * sw + x;
      if (visited[idx] || px[idx * 4 + 3] < 128) continue;
      let head = 0,
        tail = 0;
      qx[tail] = x;
      qy[tail] = y;
      tail++;
      visited[idx] = 1;
      let count = 0;
      while (head < tail) {
        const cx = qx[head],
          cy = qy[head];
        head++;
        count++;
        for (let dy = -1; dy <= 1; dy++) {
          const ny = cy + dy;
          if (ny < 0 || ny >= sh) continue;
          for (let dx = -1; dx <= 1; dx++) {
            const nx = cx + dx;
            if (nx < 0 || nx >= sw) continue;
            const nIdx = ny * sw + nx;
            if (!visited[nIdx] && px[nIdx * 4 + 3] >= 128) {
              visited[nIdx] = 1;
              qx[tail] = nx;
              qy[tail] = ny;
              tail++;
            }
          }
        }
      }
      if (count > 24) components++;
    }
  }
  return components;
}

function sliceRect(
  source: HTMLCanvasElement,
  rect: SpriteRect,
  sx = 1,
  sy = 1
): HTMLCanvasElement {
  const rx = Math.round(rect.x * sx);
  const ry = Math.round(rect.y * sy);
  const rw = Math.max(1, Math.round(rect.w * sx));
  const rh = Math.max(1, Math.round(rect.h * sy));
  const c = document.createElement("canvas");
  c.width = rw;
  c.height = rh;
  const ctx = c.getContext("2d")!;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(source, rx, ry, rw, rh, 0, 0, rw, rh);
  return c;
}

export function useSpriteSheet(
  chromaTolerance: number,
  despillStrength: number
): UseSpriteSheetResult {
  const [image, setImage] = useState<HTMLImageElement | null>(null);
  const [sprites, setSprites] = useState<SpriteCanvasMap>({});
  const [armPivots, setArmPivots] = useState<SpritePivotMap>({});
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [detectedBoxesCount, setDetectedBoxesCount] = useState(0);

  useEffect(() => {
    let cancelled = false;
    const sources = ["/gorilla-sheet.png", "/assets/aistudio/image_e0c17e61.png"];
    const tryLoad = (idx: number) => {
      if (idx >= sources.length) {
        if (!cancelled) setError("Could not load master gorilla sprite sheet.");
        return;
      }
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => {
        if (!cancelled) {
          setImage(img);
          setError(null);
        }
      };
      img.onerror = () => tryLoad(idx + 1);
      img.src = sources[idx];
    };
    tryLoad(0);
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!image) return;
    const cleanSheet = document.createElement("canvas");
    cleanSheet.width = image.naturalWidth;
    cleanSheet.height = image.naturalHeight;
    const ctx = cleanSheet.getContext("2d", { willReadFrequently: true });
    if (!ctx) return;

    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(image, 0, 0);
    const imgData = ctx.getImageData(0, 0, cleanSheet.width, cleanSheet.height);
    applyChromaKey(imgData, chromaTolerance, despillStrength);
    ctx.putImageData(imgData, 0, 0);

    const sx = cleanSheet.width / 1344;
    const sy = cleanSheet.height / 756;

    const sliced: SpriteCanvasMap = {};
    const pivots: SpritePivotMap = {};

    (Object.keys(DEFAULT_SPRITE_RECTS) as SpriteKey[]).forEach((key) => {
      if (key === "baseFullSeated" || key === "chairBack" || key === "armThinkingLeft") return;
      let partCanvas = sliceRect(cleanSheet, DEFAULT_SPRITE_RECTS[key], sx, sy);

      if (ARM_KEYS.has(key)) {
        cleanArmEdges(partCanvas, despillStrength);
        partCanvas = trimTransparent(partCanvas);
        const norm = ARM_NORMALIZED_PIVOTS[key as keyof typeof ARM_NORMALIZED_PIVOTS];
        if (norm) {
          pivots[key] = {
            x: Math.round(partCanvas.width * norm.rx),
            y: Math.round(partCanvas.height * norm.ry),
          };
        }
      }
      sliced[key] = partCanvas;
    });

    setDetectedBoxesCount(detectConnectedComponentCount(cleanSheet));
    setSprites(sliced);
    setArmPivots(pivots);
    setReady(true);
  }, [image, chromaTolerance, despillStrength]);

  return {
    sprites,
    armPivots,
    ready,
    error,
    sheetSize: image ? { w: image.naturalWidth, h: image.naturalHeight } : null,
    detectedBoxesCount,
    rects: DEFAULT_SPRITE_RECTS,
  };
}
