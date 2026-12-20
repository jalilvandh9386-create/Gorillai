import type { OutfitType } from "../types/workspace";

interface RGB {
  r: number;
  g: number;
  b: number;
}

function hexToRgb(hex: string, fallback: RGB): RGB {
  const clean = hex.replace("#", "").trim();
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return fallback;
  return {
    r: parseInt(clean.slice(0, 2), 16),
    g: parseInt(clean.slice(2, 4), 16),
    b: parseInt(clean.slice(4, 6), 16),
  };
}

function clampByte(n: number): number {
  return Math.max(0, Math.min(255, Math.round(n)));
}

const outfitCanvasCache = new Map<string, HTMLCanvasElement>();

function getTargetPalette(outfitType: OutfitType, primaryHex: string, accentHex: string) {
  switch (outfitType) {
    case "suit":
      return {
        fabric: hexToRgb(primaryHex, { r: 30, g: 41, b: 59 }),
        accent: hexToRgb(accentHex, { r: 239, g: 68, b: 68 }),
        lumaBoost: 0.92,
      };
    case "labcoat":
      return {
        fabric: hexToRgb(primaryHex, { r: 226, g: 232, b: 240 }),
        accent: hexToRgb(accentHex, { r: 56, g: 189, b: 248 }),
        lumaBoost: 1.55,
      };
    case "chef":
      return {
        fabric: hexToRgb(primaryHex, { r: 241, g: 245, b: 249 }),
        accent: hexToRgb(accentHex, { r: 245, g: 158, b: 11 }),
        lumaBoost: 1.62,
      };
    case "cyber":
      return {
        fabric: hexToRgb(primaryHex, { r: 15, g: 23, b: 42 }),
        accent: hexToRgb(accentHex, { r: 34, g: 197, b: 94 }),
        lumaBoost: 0.78,
      };
    case "hoodie":
    default:
      return {
        fabric: hexToRgb(primaryHex, { r: 91, g: 33, b: 182 }),
        accent: hexToRgb(accentHex, { r: 245, g: 158, b: 11 }),
        lumaBoost: 1.0,
      };
  }
}

/**
 * Pixel-art palette swap shader: recolors ONLY the purple hoodie/sleeve fabric pixels,
 * preserving gorilla fur, muzzle skin, dark ink outlines, and gold emblem shading ratios.
 */
function recolorFabric(
  src: HTMLCanvasElement,
  outfitType: OutfitType,
  primaryHex: string,
  accentHex: string,
  isTorso: boolean
): HTMLCanvasElement {
  const out = document.createElement("canvas");
  out.width = src.width;
  out.height = src.height;
  const ctx = out.getContext("2d", { willReadFrequently: true })!;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(src, 0, 0);

  // Skip recoloring only when using exact default purple hoodie
  const isDefaultPurple =
    outfitType === "hoodie" &&
    ["#5b21b6", "#6d28d9", "#4c1d95", "#5f3287"].includes(primaryHex.toLowerCase());
  if (isDefaultPurple && !isTorso) {
    return out;
  }

  const pal = getTargetPalette(outfitType, primaryHex, accentHex);
  const img = ctx.getImageData(0, 0, out.width, out.height);
  const d = img.data;

  // Baseline average hoodie purple luminance on the sprite sheet (~0.33)
  const baseLuma = 88;

  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] < 40) continue;
    const r = d[i];
    const g = d[i + 1];
    const b = d[i + 2];

    // Identify purple/indigo clothing fabric strictly (never skin, fur, gold, or ink outline)
    const isPurpleFabric =
      b > r + 4 &&
      b - g > 14 &&
      b > 48 &&
      r < 152 &&
      g < 120;

    // For formal/clinical/chef outfits, mute the gold hoodie chain pixels inside the center chest
    if (isPurpleFabric && !isDefaultPurple) {
      const luma = 0.299 * r + 0.587 * g + 0.114 * b;
      const ratio = Math.max(0.32, Math.min(1.55, (luma / baseLuma) * pal.lumaBoost));

      if (outfitType === "labcoat" || outfitType === "chef") {
        // Cool subtle shading on white coats
        d[i] = clampByte(pal.fabric.r * Math.min(1.06, 0.58 + ratio * 0.34));
        d[i + 1] = clampByte(pal.fabric.g * Math.min(1.06, 0.6 + ratio * 0.33));
        d[i + 2] = clampByte(pal.fabric.b * Math.min(1.08, 0.64 + ratio * 0.31));
      } else {
        d[i] = clampByte(pal.fabric.r * ratio);
        d[i + 1] = clampByte(pal.fabric.g * ratio);
        d[i + 2] = clampByte(pal.fabric.b * ratio);
      }
    }
  }

  ctx.putImageData(img, 0, 0);

  if (isTorso) {
    drawTorsoOverlay(ctx, out.width, out.height, outfitType, accentHex, primaryHex);
  } else if (outfitType === "cyber") {
    drawCyberSleeveTrim(ctx, out.width, out.height, accentHex);
  }

  return out;
}

function px(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string
) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

/** Draws crisp 16-bit pixel outfit overlays on top of the recolored torsoHoodie */
function drawTorsoOverlay(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  outfitType: OutfitType,
  accentHex: string,
  primaryHex: string
) {
  const cx = Math.round(w * 0.54);

  if (outfitType === "suit") {
    // Crisp white dress shirt V-front covering hood drawstrings/chain area
    for (let row = 0; row < 12; row++) {
      const span = Math.max(4, 38 - row * 3);
      px(ctx, cx - span, 58 + row * 6, span * 2, 6, "#F8FAFC");
      px(ctx, cx - span, 58 + row * 6, 4, 6, "#CBD5E1");
      px(ctx, cx + span - 4, 58 + row * 6, 4, 6, "#CBD5E1");
    }
    // Dark suit lapels
    for (let row = 0; row < 11; row++) {
      const offset = 36 - row * 2.5;
      px(ctx, cx - offset - 10, 60 + row * 6, 12, 8, "#0F172A");
      px(ctx, cx + offset - 2, 60 + row * 6, 12, 8, "#0F172A");
    }
    // Crisp pixel tie in accentColor
    px(ctx, cx - 8, 62, 16, 12, accentHex);
    px(ctx, cx - 6, 74, 12, 48, accentHex);
    px(ctx, cx - 9, 120, 18, 12, accentHex);
    px(ctx, cx - 4, 132, 8, 6, accentHex);
    // Subtle tie highlight pixel column
    px(ctx, cx - 3, 66, 3, 62, "rgba(255,255,255,0.28)");
    // Pocket square
    px(ctx, cx + 44, 114, 16, 8, accentHex);
    px(ctx, cx + 42, 120, 20, 4, "#0F172A");
  } else if (outfitType === "labcoat") {
    // Clean V-neck scrub shirt inside
    for (let row = 0; row < 8; row++) {
      const span = Math.max(4, 30 - row * 3.5);
      px(ctx, cx - span, 58 + row * 6, span * 2, 6, accentHex);
    }
    // Center lab coat vertical seam & buttons
    px(ctx, cx - 3, 108, 6, 110, "#94A3B8");
    for (let b = 0; b < 3; b++) {
      px(ctx, cx - 3, 122 + b * 24, 6, 6, "#334155");
    }
    // Chest pocket + pixel pen
    px(ctx, cx + 30, 116, 26, 24, "#CBD5E1");
    px(ctx, cx + 32, 118, 22, 20, "#F8FAFC");
    px(ctx, cx + 38, 108, 4, 12, accentHex);
    px(ctx, cx + 45, 110, 4, 10, "#EF4444");
    // Stethoscope draped around collar
    px(ctx, cx - 36, 64, 6, 42, "#1E293B");
    px(ctx, cx + 30, 64, 6, 36, "#1E293B");
    px(ctx, cx - 34, 102, 12, 8, "#1E293B");
    px(ctx, cx - 28, 108, 14, 14, "#475569");
    px(ctx, cx - 25, 111, 8, 8, "#E2E8F0"); // silver diaphragm
    px(ctx, cx + 26, 98, 12, 12, "#94A3B8"); // earpiece tip
  } else if (outfitType === "chef") {
    // Double-breasted white chef front + neat buttons
    px(ctx, cx - 36, 70, 72, 126, "#F8FAFC");
    px(ctx, cx - 36, 70, 4, 126, "#CBD5E1");
    px(ctx, cx + 32, 70, 4, 126, "#CBD5E1");
    // Two columns of dark chef coat buttons
    for (let i = 0; i < 4; i++) {
      px(ctx, cx - 20, 92 + i * 24, 7, 7, "#1E293B");
      px(ctx, cx + 13, 92 + i * 24, 7, 7, "#1E293B");
    }
    // Crisp neck scarf in accentColor
    px(ctx, cx - 34, 56, 68, 16, accentHex);
    px(ctx, cx - 12, 70, 24, 18, accentHex);
    px(ctx, cx - 8, 72, 16, 12, "rgba(255,255,255,0.22)");
  } else if (outfitType === "cyber") {
    // Neon techwear collar/chest strips
    px(ctx, cx - 36, 62, 72, 6, accentHex);
    px(ctx, cx - 42, 72, 6, 68, accentHex);
    px(ctx, cx + 36, 72, 6, 68, accentHex);
    // Glowing chest circuit emblem
    px(ctx, cx - 16, 114, 32, 32, "#0B1120");
    px(ctx, cx - 12, 118, 24, 24, primaryHex);
    px(ctx, cx - 6, 124, 12, 12, accentHex);
    px(ctx, cx - 2, 100, 4, 14, accentHex);
    px(ctx, cx - 2, 146, 4, 36, accentHex);
    // Shoulder neon piping
    px(ctx, 26, 76, 30, 5, accentHex);
    px(ctx, w - 58, 76, 30, 5, accentHex);
  }
}

function drawCyberSleeveTrim(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  accentHex: string
) {
  px(ctx, w * 0.25, h * 0.25, 18, 4, accentHex);
  px(ctx, w * 0.45, h * 0.55, 22, 4, accentHex);
}

/** Optional tall pixel chef toque hat drawn cleanly on top of headBlank */
export function drawChefHatOverlay(
  ctx: CanvasRenderingContext2D,
  headWidth: number,
  accentHex: string
) {
  const cx = Math.round(headWidth * 0.52);
  // Puff crown
  px(ctx, cx - 38, -28, 76, 26, "#F8FAFC");
  px(ctx, cx - 46, -22, 18, 20, "#F8FAFC");
  px(ctx, cx + 28, -22, 18, 20, "#F8FAFC");
  px(ctx, cx - 22, -36, 44, 16, "#FFFFFF");
  // Subtle puff shading
  px(ctx, cx - 36, -6, 72, 6, "#CBD5E1");
  px(ctx, cx - 20, -28, 4, 20, "#E2E8F0");
  px(ctx, cx + 16, -28, 4, 20, "#E2E8F0");
  // Hat band
  px(ctx, cx - 36, -2, 72, 14, "#F1F5F9");
  px(ctx, cx - 36, 10, 72, 4, accentHex);
  // Outline accent
  px(ctx, cx - 38, -2, 2, 16, "#1E293B");
  px(ctx, cx + 36, -2, 2, 16, "#1E293B");
}

/** Cached palette-swapped sprite getter so 60fps canvas rendering has zero per-frame shader cost */
export function getOutfitSprite(
  spriteKey: string,
  src: HTMLCanvasElement | undefined,
  outfitType: OutfitType,
  primaryColor: string,
  accentColor: string,
  isTorso: boolean
): HTMLCanvasElement | undefined {
  if (!src) return undefined;
  const cacheKey = `${spriteKey}|${outfitType}|${primaryColor}|${accentColor}|${isTorso ? 1 : 0}|${src.width}x${src.height}`;
  const cached = outfitCanvasCache.get(cacheKey);
  if (cached) return cached;

  // Guard cache size
  if (outfitCanvasCache.size > 160) {
    outfitCanvasCache.clear();
  }

  const processed = recolorFabric(src, outfitType, primaryColor, accentColor, isTorso);
  outfitCanvasCache.set(cacheKey, processed);
  return processed;
}
