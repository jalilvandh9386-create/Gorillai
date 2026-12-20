import type { JobEmblemMatrix, OutfitBlueprint } from "../types/workspace";

const INK = "#140C1C";
const FUR_DEEP = "#241610";
const FUR_DARK = "#311E17";
const FUR_MID = "#4D3326";
const FUR_LIGHT = "#694735";

const BAYER_2X2 = [
  [0, 2],
  [3, 1],
];

interface RGB {
  r: number;
  g: number;
  b: number;
}

function clampByte(n: number): number {
  return Math.max(0, Math.min(255, Math.round(n)));
}

function hexToRgb(hex: string, fallback: RGB = { r: 30, g: 41, b: 59 }): RGB {
  const clean = (hex || "").replace("#", "").trim();
  if (/^[0-9a-fA-F]{3}$/.test(clean)) {
    return {
      r: parseInt(clean[0] + clean[0], 16),
      g: parseInt(clean[1] + clean[1], 16),
      b: parseInt(clean[2] + clean[2], 16),
    };
  }
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return fallback;
  return {
    r: parseInt(clean.slice(0, 2), 16),
    g: parseInt(clean.slice(2, 4), 16),
    b: parseInt(clean.slice(4, 6), 16),
  };
}

function rgbToHex({ r, g, b }: RGB): string {
  const h = (v: number) => clampByte(v).toString(16).padStart(2, "0");
  return `#${h(r)}${h(g)}${h(b)}`;
}

function lerpRgb(a: RGB, b: RGB, t: number): RGB {
  const k = Math.max(0, Math.min(1, t));
  return {
    r: clampByte(a.r + (b.r - a.r) * k),
    g: clampByte(a.g + (b.g - a.g) * k),
    b: clampByte(a.b + (b.b - a.b) * k),
  };
}

function shadeHex(hex: string, factor: number): string {
  const c = hexToRgb(hex);
  return rgbToHex({ r: c.r * factor, g: c.g * factor, b: c.b * factor });
}

function mixHex(aHex: string, bHex: string, t: number): string {
  const a = hexToRgb(aHex);
  const b = hexToRgb(bHex);
  return rgbToHex(lerpRgb(a, b, t));
}

function rgbToHsl(r: number, g: number, b: number): { h: number; s: number; l: number } {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  if (max === min) return { h: 0, s: 0, l };
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = 0;
  if (max === rn) h = ((gn - bn) / d + (gn < bn ? 6 : 0)) / 6;
  else if (max === gn) h = ((bn - rn) / d + 2) / 6;
  else h = ((rn - gn) / d + 4) / 6;
  return { h: h * 360, s, l };
}

interface ToneRamp {
  deep: string;
  shadow: string;
  base: string;
  highlight: string;
  deepRgb: RGB;
  shadowRgb: RGB;
  baseRgb: RGB;
  highlightRgb: RGB;
}

function getToneRamp(hex: string): ToneRamp {
  const c = hexToRgb(hex);
  const luma = 0.299 * c.r + 0.587 * c.g + 0.114 * c.b;
  let deep: string;
  let shadow: string;
  let base: string;
  let highlight: string;

  if (luma > 180) {
    // Crisp light/white garments (lab coat, chef coat): cool slate shadows & clean white highlight
    deep = mixHex(hex, "#475569", 0.52);
    shadow = mixHex(hex, "#94A3B8", 0.42);
    base = hex;
    highlight = mixHex(hex, "#FFFFFF", 0.72);
  } else if (luma < 45) {
    // Deep charcoal/black garments (cyber hacker, black suit): keep fold legibility!
    deep = mixHex(hex, "#090612", 0.55);
    shadow = mixHex(hex, "#1E293B", 0.28);
    base = mixHex(hex, "#334155", 0.18);
    highlight = mixHex(hex, "#94A3B8", 0.28);
  } else {
    deep = mixHex(shadeHex(hex, 0.5), "#140C1C", 0.22);
    shadow = shadeHex(hex, 0.74);
    base = hex;
    highlight = mixHex(hex, "#FFF7ED", 0.26);
  }

  return {
    deep,
    shadow,
    base,
    highlight,
    deepRgb: hexToRgb(deep),
    shadowRgb: hexToRgb(shadow),
    baseRgb: hexToRgb(base),
    highlightRgb: hexToRgb(highlight),
  };
}

/** Smooth continuous 4-stop luminance ramp mapping (preserves 100% of hand-drawn fold detail) */
function sampleRamp(ramp: ToneRamp, tRaw: number): RGB {
  const t = Math.max(0, Math.min(1, tRaw));
  if (t < 0.34) return lerpRgb(ramp.deepRgb, ramp.shadowRgb, t / 0.34);
  if (t < 0.68) return lerpRgb(ramp.shadowRgb, ramp.baseRgb, (t - 0.34) / 0.34);
  return lerpRgb(ramp.baseRgb, ramp.highlightRgb, (t - 0.68) / 0.32);
}

/** True ONLY when the original sheet torsoHoodie should be drawn as-is */
export function isDefaultPurpleHoodie(bp: OutfitBlueprint): boolean {
  if (bp.baseGarment !== "hoodie") return false;
  const p = bp.primaryColor.toLowerCase().trim();
  const isDefaultColor = ["#5b21b6", "#6d28d9", "#4c1d95", "#5f3287", "#581c87"].includes(p);
  return isDefaultColor && (bp.chestDetail === "none" || bp.chestDetail === "gold_chain");
}

// ═══════════════════════════════════════════════════════════════════════
// PART 1: HIGH-DETAIL 84×78 PIXEL-ART TORSO RENDERER (DITHER + 4-TONE)
// ═══════════════════════════════════════════════════════════════════════

const GW = 84;
const GH = 78;

class PixelGrid {
  readonly w: number;
  readonly h: number;
  readonly data: Array<string | null>;

  constructor(w: number, h: number) {
    this.w = w;
    this.h = h;
    this.data = new Array(w * h).fill(null);
  }

  set(x: number, y: number, color: string | null) {
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    if (ix < 0 || ix >= this.w || iy < 0 || iy >= this.h) return;
    this.data[iy * this.w + ix] = color;
  }

  rect(x: number, y: number, w: number, h: number, color: string) {
    for (let dy = 0; dy < Math.floor(h); dy++) {
      for (let dx = 0; dx < Math.floor(w); dx++) {
        this.set(x + dx, y + dy, color);
      }
    }
  }

  /** Ordered Bayer 2x2 pixel-dithered shading between two colors */
  setDithered(x: number, y: number, colA: string, colB: string, mix: number) {
    const b = BAYER_2X2[Math.abs(Math.floor(y)) % 2][Math.abs(Math.floor(x)) % 2] / 4;
    this.set(x, y, mix > b ? colB : colA);
  }

  line(x0: number, y0: number, x1: number, y1: number, color: string, thickness = 1) {
    let ix0 = Math.round(x0);
    let iy0 = Math.round(y0);
    const ix1 = Math.round(x1);
    const iy1 = Math.round(y1);
    const dx = Math.abs(ix1 - ix0);
    const dy = Math.abs(iy1 - iy0);
    const sx = ix0 < ix1 ? 1 : -1;
    const sy = iy0 < iy1 ? 1 : -1;
    let err = dx - dy;

    while (true) {
      if (thickness <= 1) this.set(ix0, iy0, color);
      else this.rect(ix0, iy0, thickness, thickness, color);
      if (ix0 === ix1 && iy0 === iy1) break;
      const e2 = 2 * err;
      if (e2 > -dy) {
        err -= dy;
        ix0 += sx;
      }
      if (e2 < dx) {
        err += dx;
        iy0 += sy;
      }
    }
  }

  applyOuterOutline(outlineColor = INK) {
    const copy = this.data.slice();
    for (let y = 0; y < this.h; y++) {
      for (let x = 0; x < this.w; x++) {
        if (copy[y * this.w + x] !== null) continue;
        const n = y > 0 && copy[(y - 1) * this.w + x] !== null;
        const s = y < this.h - 1 && copy[(y + 1) * this.w + x] !== null;
        const e = x < this.w - 1 && copy[y * this.w + (x + 1)] !== null;
        const w = x > 0 && copy[y * this.w + (x - 1)] !== null;
        if (n || s || e || w) this.data[y * this.w + x] = outlineColor;
      }
    }
  }

  toCanvas(targetW: number, targetH: number): HTMLCanvasElement {
    const low = document.createElement("canvas");
    low.width = this.w;
    low.height = this.h;
    const lctx = low.getContext("2d")!;
    lctx.imageSmoothingEnabled = false;
    for (let y = 0; y < this.h; y++) {
      for (let x = 0; x < this.w; x++) {
        const col = this.data[y * this.w + x];
        if (!col) continue;
        lctx.fillStyle = col;
        lctx.fillRect(x, y, 1, 1);
      }
    }
    const out = document.createElement("canvas");
    out.width = targetW;
    out.height = targetH;
    const octx = out.getContext("2d")!;
    octx.imageSmoothingEnabled = false;
    octx.drawImage(low, 0, 0, targetW, targetH);
    return out;
  }
}

function torsoHalfWidthAtRow(y: number): number {
  if (y < 14) return 0;
  if (y < 18) return 15 + (y - 14) * 3;
  if (y < 23) return 26 + (y - 18) * 1.4;
  if (y < 33) return 32;
  if (y < 49) return 30 - Math.floor((y - 33) * 0.14);
  if (y < 64) return 28 - Math.floor((y - 49) * 0.18);
  if (y <= 74) return 25;
  return 0;
}

/** Anatomical torso fill with 4-tone Bayer dither, shoulder rim-light, pectoral curves & fabric folds */
function fillSculptedTorso(
  g: PixelGrid,
  cx: number,
  ramp: ToneRamp,
  opts?: { shoulderPad?: boolean; coatTail?: boolean; tweed?: boolean; robe?: boolean }
) {
  for (let y = 16; y <= 73; y++) {
    let hw = torsoHalfWidthAtRow(y);
    if (opts?.shoulderPad && y >= 18 && y <= 29) hw += 2;
    if (opts?.coatTail && y >= 50) hw += 2;
    if (opts?.robe && y >= 48) hw += 4;
    const xL = cx - hw;
    const xR = cx + hw;

    for (let x = xL; x <= xR; x++) {
      const relX = (x - cx) / Math.max(1, hw);
      const relY = (y - 16) / 57;

      // Directional top-left studio lighting + muscular pectoral curvature
      const pecBoost = y >= 24 && y <= 38 ? (1 - Math.abs(Math.abs(relX) - 0.36) * 2.4) * 0.12 : 0;
      let light = 0.62 - relX * 0.32 - relY * 0.18 + pecBoost;

      // Subtle vertical cloth drape folds at waist / side seams
      if (y > 44 && (Math.abs(relX + 0.52) < 0.08 || Math.abs(relX - 0.52) < 0.08)) {
        light -= 0.22;
      }
      if (opts?.robe && y > 40 && Math.abs(Math.sin(relX * 8)) > 0.72) {
        light -= 0.16;
      }

      // Crisp 1px shoulder rim-light highlight along upper trap edges
      if (y === 17 || y === 18 || (y >= 19 && y <= 25 && x <= xL + 2)) {
        light = Math.max(light, 0.92);
      }
      // Deep underarm/armhole crease shadows matching gorilla arm joints
      if (y >= 30 && y <= 46 && (x <= xL + 4 || x >= xR - 4)) {
        light = Math.min(light, 0.14);
      }

      // Apply 2x2 Bayer ordered pixel dithering across the 4-tone ramp
      let col: string;
      if (light < 0.28) {
        g.setDithered(x, y, ramp.deep, ramp.shadow, Math.max(0, light / 0.28));
        col = g.data[y * g.w + x]!;
      } else if (light < 0.62) {
        g.setDithered(x, y, ramp.shadow, ramp.base, (light - 0.28) / 0.34);
        col = g.data[y * g.w + x]!;
      } else {
        g.setDithered(x, y, ramp.base, ramp.highlight, (light - 0.62) / 0.34);
        col = g.data[y * g.w + x]!;
      }

      // Subtle woven herringbone tweed pixel texture for academic_blazer
      if (opts?.tweed && ((x + y) % 4 === 0 && y % 2 === 0)) {
        col = light > 0.5 ? ramp.shadow : ramp.deep;
      }
      g.set(x, y, col);
    }
  }
}

/** Rich anatomical gorilla neck & collarbone fur peaking neatly into shirt/collar openings */
function paintGorillaNeckFur(g: PixelGrid, cx: number, bottomY: number, halfTop = 10) {
  for (let y = 13; y <= bottomY; y++) {
    const t = (y - 13) / Math.max(1, bottomY - 13);
    const hw = Math.max(2, Math.round(halfTop * (1 - t * 0.42)));
    for (let x = cx - hw; x <= cx + hw; x++) {
      let col = FUR_MID;
      if (x > cx + 2 || y >= bottomY - 1) col = FUR_DARK;
      if (x > cx + 4 && y > bottomY - 3) col = FUR_DEEP;
      else if (x < cx - 2 && y < 18) col = FUR_LIGHT;
      // Subtle collarbone shadow pixel pair
      if (y === bottomY - 2 && (Math.abs(x - cx) === 3 || Math.abs(x - cx) === 4)) {
        col = FUR_DEEP;
      }
      // Organic fur tuft edge
      if (y === bottomY && (x + y) % 2 === 0) col = FUR_DEEP;
      g.set(x, y, col);
    }
  }
}

function paintInnerShirtV(
  g: PixelGrid,
  cx: number,
  topY: number,
  bottomY: number,
  topHalf: number,
  ramp: ToneRamp
) {
  for (let y = topY; y <= bottomY; y++) {
    const t = (y - topY) / Math.max(1, bottomY - topY);
    const hw = Math.max(1, Math.round(topHalf * (1 - t * 0.88)));
    for (let x = cx - hw; x <= cx + hw; x++) {
      if (x === cx - hw || x === cx + hw) g.set(x, y, ramp.shadow);
      else if (x < cx - 1 && y < topY + 12) g.setDithered(x, y, ramp.base, ramp.highlight, 0.7);
      else if (x > cx + Math.max(1, Math.floor(hw * 0.45))) g.set(x, y, ramp.shadow);
      else g.set(x, y, ramp.base);
    }
  }
}

function paintChestDetail(
  g: PixelGrid,
  cx: number,
  bp: OutfitBlueprint,
  primaryRamp: ToneRamp,
  secRamp: ToneRamp,
  accRamp: ToneRamp
) {
  switch (bp.chestDetail) {
    case "tie": {
      g.rect(cx - 3, 21, 7, 4, INK);
      g.rect(cx - 2, 22, 5, 2, accRamp.base);
      g.set(cx - 1, 22, accRamp.highlight);
      for (let y = 25; y <= 46; y++) {
        const hw = y < 38 ? 2 : y < 43 ? 3 : y === 43 ? 3 : y === 44 ? 2 : 1;
        g.set(cx - hw - 1, y, INK);
        g.set(cx + hw + 1, y, INK);
        for (let x = cx - hw; x <= cx + hw; x++) {
          let col = accRamp.base;
          if (x === cx - 1 && y % 3 !== 0) col = accRamp.highlight;
          else if (x === cx + hw) col = accRamp.shadow;
          // Subtle diagonal silk sheen stripe
          else if ((x + y) % 5 === 0) col = accRamp.highlight;
          g.set(x, y, col);
        }
      }
      g.set(cx, 47, INK);
      break;
    }

    case "bowtie": {
      g.rect(cx - 9, 20, 19, 7, INK);
      g.rect(cx - 8, 21, 6, 5, accRamp.base);
      g.rect(cx - 7, 21, 3, 2, accRamp.highlight);
      g.rect(cx - 6, 24, 3, 2, accRamp.shadow);
      g.rect(cx + 3, 21, 6, 5, accRamp.base);
      g.rect(cx + 5, 21, 3, 2, accRamp.highlight);
      g.rect(cx + 4, 24, 3, 2, accRamp.shadow);
      g.rect(cx - 2, 22, 5, 3, accRamp.deep);
      g.set(cx, 22, accRamp.base);
      break;
    }

    case "stethoscope": {
      const tube = "#1E293B";
      const tubeHi = "#475569";
      g.line(cx - 12, 16, cx - 14, 34, INK, 2);
      g.line(cx - 12, 16, cx - 14, 34, tube, 1);
      g.line(cx - 13, 17, cx - 15, 27, tubeHi, 1);
      g.line(cx - 14, 34, cx - 10, 40, tube, 1);
      g.rect(cx - 13, 39, 7, 7, INK);
      g.rect(cx - 12, 40, 5, 5, "#64748B");
      g.rect(cx - 11, 41, 3, 3, "#CBD5E1");
      g.set(cx - 10, 41, "#FFFFFF");
      g.line(cx + 11, 16, cx + 13, 33, INK, 2);
      g.line(cx + 11, 16, cx + 13, 33, tube, 1);
      g.rect(cx + 11, 32, 5, 5, INK);
      g.rect(cx + 12, 33, 3, 3, "#CBD5E1");
      g.set(cx + 12, 33, "#FFFFFF");
      break;
    }

    case "id_badge": {
      g.line(cx - 8, 17, cx - 2, 34, accRamp.base, 1);
      g.line(cx + 8, 17, cx + 2, 34, accRamp.base, 1);
      g.rect(cx - 5, 34, 11, 14, INK);
      g.rect(cx - 4, 35, 9, 12, "#F8FAFC");
      g.rect(cx - 4, 35, 9, 3, accRamp.base);
      g.rect(cx - 3, 39, 4, 5, "#94A3B8");
      g.rect(cx + 2, 40, 2, 1, "#334155");
      g.rect(cx + 2, 42, 2, 1, "#64748B");
      break;
    }

    case "pocket_square": {
      g.rect(cx + 12, 34, 11, 2, primaryRamp.deep);
      g.rect(cx + 13, 31, 8, 3, INK);
      g.rect(cx + 14, 32, 6, 2, accRamp.base);
      g.rect(cx + 15, 30, 4, 2, accRamp.highlight);
      g.rect(cx + 12, 35, 11, 2, INK);
      g.rect(cx + 13, 35, 9, 1, primaryRamp.shadow);
      break;
    }

    case "lapel_mic": {
      g.line(cx + 6, 37, cx + 4, 50, INK, 1);
      g.rect(cx + 5, 32, 5, 6, INK);
      g.rect(cx + 6, 33, 3, 3, "#475569");
      g.set(cx + 7, 36, accRamp.base);
      break;
    }

    case "gold_chain": {
      const gDark = "#B45309";
      const gMid = "#F59E0B";
      const gLight = "#FDE047";
      g.line(cx - 10, 18, cx, 31, INK, 2);
      g.line(cx + 10, 18, cx, 31, INK, 2);
      g.line(cx - 10, 18, cx, 31, gMid, 1);
      g.line(cx + 10, 18, cx, 31, gMid, 1);
      g.rect(cx - 4, 31, 9, 9, INK);
      g.rect(cx - 3, 32, 7, 7, gMid);
      g.rect(cx - 2, 33, 5, 5, gLight);
      g.rect(cx - 1, 34, 3, 3, gDark);
      g.set(cx - 1, 34, gLight);
      break;
    }

    case "none":
    default: {
      if (bp.baseGarment === "suit_tie" || bp.baseGarment === "academic_blazer") {
        g.rect(cx + 12, 34, 10, 2, INK);
        g.rect(cx + 13, 34, 8, 1, secRamp.highlight);
      }
      break;
    }
  }
}

/** Draws an AI-generated 24x24 chest patch cleanly onto the right chest */
function stampChestEmblem(ctx: CanvasRenderingContext2D, emblem: JobEmblemMatrix) {
  const patchCanvas = document.createElement("canvas");
  patchCanvas.width = emblem.width;
  patchCanvas.height = emblem.height;
  const pctx = patchCanvas.getContext("2d")!;
  pctx.imageSmoothingEnabled = false;
  for (let y = 0; y < Math.min(emblem.height, emblem.pixels.length); y++) {
    const row = emblem.pixels[y] ?? "";
    for (let x = 0; x < Math.min(emblem.width, row.length); x++) {
      const ch = row[x];
      if (!ch || ch === ".") continue;
      const col = emblem.palette[ch];
      if (!col) continue;
      pctx.fillStyle = col;
      pctx.fillRect(x, y, 1, 1);
    }
  }
  ctx.imageSmoothingEnabled = false;
  // Neat pinned badge position on wearer's left chest (viewer right)
  ctx.drawImage(patchCanvas, 162, 106, 36, 36);
}

function buildStandaloneTorso(bp: OutfitBlueprint, jobEmblem?: JobEmblemMatrix): HTMLCanvasElement {
  const g = new PixelGrid(GW, GH);
  const cx = 42;
  const p = getToneRamp(bp.primaryColor);
  const s = getToneRamp(bp.secondaryColor);
  const a = getToneRamp(bp.accentColor);

  switch (bp.baseGarment) {
    case "suit_tie":
    case "academic_blazer": {
      const isAcademic = bp.baseGarment === "academic_blazer";
      fillSculptedTorso(g, cx, p, { shoulderPad: true, tweed: isAcademic });
      paintInnerShirtV(g, cx, 16, 48, 11, s);
      paintGorillaNeckFur(g, cx, 21, 8);
      g.line(cx - 10, 16, cx - 3, 22, s.shadow, 2);
      g.line(cx + 9, 16, cx + 2, 22, s.shadow, 2);
      g.line(cx - 9, 16, cx - 3, 21, s.highlight, 1);
      g.line(cx + 8, 16, cx + 2, 21, s.highlight, 1);

      for (let y = 17; y <= 48; y++) {
        const t = (y - 17) / 31;
        const inner = Math.max(1, Math.round(11 * (1 - t * 0.9)));
        const lapelW = y < 28 ? 6 : Math.max(3, Math.round(6 - (y - 28) * 0.14));
        g.rect(cx - inner - lapelW, y, lapelW, 1, y < 32 ? p.highlight : p.base);
        g.set(cx - inner - lapelW, y, INK);
        g.set(cx - inner, y, INK);
        g.rect(cx + inner, y, lapelW, 1, y < 32 ? p.base : p.shadow);
        g.set(cx + inner, y, INK);
        g.set(cx + inner + lapelW, y, INK);
      }
      g.set(cx - 15, 25, INK);
      g.set(cx - 14, 25, p.deep);
      g.set(cx + 15, 25, INK);
      g.set(cx + 14, 25, p.deep);

      // Subtle brass/accent buttons & lower stitched pockets
      g.rect(cx, 48, 1, 25, INK);
      for (const by of [51, 59]) {
        g.rect(cx - 2, by, 4, 4, INK);
        g.rect(cx - 1, by + 1, 2, 2, isAcademic ? "#D97706" : a.base);
        g.set(cx - 1, by + 1, isAcademic ? "#FDE68A" : a.highlight);
      }
      g.rect(cx - 24, 58, 12, 2, INK);
      g.rect(cx - 23, 58, 10, 1, p.deep);
      g.rect(cx + 12, 58, 12, 2, INK);
      g.rect(cx + 13, 58, 10, 1, p.deep);

      // Academic scarf hint if chestDetail is none
      if (isAcademic && bp.chestDetail === "none") {
        g.rect(cx - 11, 18, 22, 4, INK);
        g.rect(cx - 10, 19, 20, 2, a.base);
        g.rect(cx - 9, 21, 5, 16, INK);
        g.rect(cx - 8, 22, 3, 14, a.base);
        g.rect(cx - 7, 22, 1, 13, a.highlight);
      }
      paintChestDetail(g, cx, bp, p, s, a);
      break;
    }

    case "royal_robe": {
      fillSculptedTorso(g, cx, p, { shoulderPad: true, robe: true });
      paintGorillaNeckFur(g, cx, 20, 9);
      // Ornate regal gold brocade mantle & draped sash
      const goldDark = "#92400E";
      const goldMid = "#F59E0B";
      const goldLight = "#FEF08A";
      // High collar mantle
      for (let y = 16; y <= 26; y++) {
        const hw = Math.min(28, torsoHalfWidthAtRow(y) - 2);
        for (let x = cx - hw; x <= cx + hw; x++) {
          if (Math.abs(x - cx) < 9 && y < 21) continue;
          g.setDithered(x, y, "#F8FAFC", "#CBD5E1", Math.abs(x - cx) / hw);
          if (y === 25 || y === 26) g.set(x, y, goldMid);
          if (y === 26 && (x + y) % 4 === 0) g.set(x, y, INK);
        }
      }
      // Center vertical royal gold placket with gem clasps
      g.rect(cx - 4, 24, 9, 50, INK);
      g.rect(cx - 3, 25, 7, 48, goldMid);
      g.rect(cx - 2, 25, 2, 48, goldLight);
      g.rect(cx + 2, 25, 2, 48, goldDark);
      for (const cy of [34, 48, 62]) {
        g.rect(cx - 2, cy, 5, 5, INK);
        g.rect(cx - 1, cy + 1, 3, 3, a.base);
        g.set(cx - 1, cy + 1, a.highlight);
      }
      // Diagonal velvet trim folds
      g.line(cx - 24, 26, cx - 10, 72, goldDark, 1);
      g.line(cx + 24, 26, cx + 10, 72, goldDark, 1);
      paintChestDetail(g, cx, bp, p, s, a);
      break;
    }

    case "lab_coat": {
      fillSculptedTorso(g, cx, p, { coatTail: true });
      paintInnerShirtV(g, cx, 16, 40, 10, s);
      paintGorillaNeckFur(g, cx, 21, 8);
      for (let y = 17; y <= 40; y++) {
        const t = (y - 17) / 23;
        const inner = Math.max(1, Math.round(10 * (1 - t * 0.85)));
        const lw = y < 27 ? 6 : 4;
        g.rect(cx - inner - lw, y, lw, 1, p.highlight);
        g.set(cx - inner - lw - 1, y, INK);
        g.set(cx - inner, y, INK);
        g.rect(cx + inner + 1, y, lw, 1, p.base);
        g.set(cx + inner, y, INK);
        g.set(cx + inner + lw + 1, y, INK);
      }
      g.rect(cx - 1, 40, 3, 33, p.shadow);
      g.rect(cx, 40, 1, 33, INK);
      for (const by of [44, 52, 60]) {
        g.rect(cx - 2, by, 4, 4, INK);
        g.rect(cx - 1, by + 1, 2, 2, "#475569");
      }
      // Breast patch pocket with detailed pens
      g.rect(cx + 11, 36, 11, 10, INK);
      g.rect(cx + 12, 37, 9, 8, p.base);
      g.rect(cx + 12, 37, 9, 2, p.shadow);
      g.rect(cx + 14, 32, 2, 6, a.base);
      g.rect(cx + 17, 33, 2, 5, "#EF4444");
      // Lower coat pockets
      g.rect(cx - 26, 56, 13, 12, INK);
      g.rect(cx - 25, 57, 11, 10, p.shadow);
      g.rect(cx - 25, 57, 11, 2, p.deep);
      g.rect(cx + 13, 56, 13, 12, INK);
      g.rect(cx + 14, 57, 11, 10, p.shadow);
      g.rect(cx + 14, 57, 11, 2, p.deep);
      paintChestDetail(g, cx, bp, p, s, a);
      break;
    }

    case "chef_uniform": {
      fillSculptedTorso(g, cx, p);
      paintGorillaNeckFur(g, cx, 19, 8);
      g.rect(cx - 13, 16, 27, 6, INK);
      g.rect(cx - 12, 17, 25, 4, p.highlight);
      g.rect(cx - 12, 20, 25, 1, p.shadow);
      g.rect(cx - 10, 18, 21, 5, INK);
      g.rect(cx - 9, 19, 19, 3, a.base);
      g.rect(cx - 7, 19, 8, 1, a.highlight);
      g.rect(cx - 3, 22, 7, 6, INK);
      g.rect(cx - 2, 23, 5, 4, a.base);
      g.set(cx - 1, 23, a.highlight);
      g.rect(cx - 14, 24, 29, 48, p.base);
      g.rect(cx - 14, 24, 1, 48, INK);
      g.rect(cx + 14, 24, 1, 48, p.shadow);
      g.line(cx - 14, 24, cx + 14, 30, p.shadow, 1);
      g.line(cx - 14, 25, cx + 14, 31, INK, 1);
      for (const by of [34, 43, 52, 61]) {
        g.rect(cx - 9, by, 4, 4, INK);
        g.rect(cx - 8, by + 1, 2, 2, "#334155");
        g.rect(cx + 6, by, 4, 4, INK);
        g.rect(cx + 7, by + 1, 2, 2, "#334155");
      }
      g.rect(cx + 17, 36, 7, 2, INK);
      g.rect(cx + 18, 32, 2, 5, a.base);
      if (bp.chestDetail !== "none") paintChestDetail(g, cx, bp, p, s, a);
      break;
    }

    case "cyber_jacket":
    case "cyber_hacker": {
      fillSculptedTorso(g, cx, p, { shoulderPad: true });
      paintGorillaNeckFur(g, cx, 19, 8);
      // High armored tech collar with neon strip
      g.rect(cx - 15, 14, 31, 9, INK);
      g.rect(cx - 14, 15, 29, 7, p.deep);
      g.rect(cx - 13, 16, 27, 2, a.base);
      g.rect(cx - 13, 19, 27, 2, s.base);
      // Glowing shoulder pads & circuit traces
      g.rect(cx - 32, 21, 16, 7, p.deep);
      g.rect(cx - 30, 23, 12, 2, a.base);
      g.rect(cx + 17, 21, 16, 7, p.deep);
      g.rect(cx + 19, 23, 12, 2, a.base);
      // Circuit line geometry on chest
      g.line(cx - 15, 23, cx - 8, 44, INK, 1);
      g.line(cx + 15, 23, cx + 8, 44, INK, 1);
      g.line(cx - 14, 24, cx - 7, 44, a.base, 1);
      g.line(cx + 14, 24, cx + 7, 44, a.base, 1);
      if (bp.baseGarment === "cyber_hacker") {
        g.line(cx - 24, 34, cx - 14, 34, a.highlight, 1);
        g.set(cx - 24, 34, "#FFFFFF");
        g.line(cx + 14, 38, cx + 24, 38, a.highlight, 1);
        g.set(cx + 24, 38, "#FFFFFF");
      }
      g.rect(cx - 2, 23, 5, 50, INK);
      g.rect(cx, 23, 1, 50, "#94A3B8");
      g.rect(cx - 1, 31, 3, 4, "#CBD5E1");
      g.rect(cx - 26, 44, 53, 5, INK);
      g.rect(cx - 25, 45, 51, 3, p.deep);
      g.rect(cx - 6, 43, 13, 7, INK);
      g.rect(cx - 5, 44, 11, 5, s.base);
      g.rect(cx - 3, 45, 7, 3, a.base);
      g.set(cx - 2, 46, "#FFFFFF");
      g.rect(cx - 24, 56, 12, 3, INK);
      g.rect(cx - 23, 57, 10, 1, a.base);
      g.rect(cx + 12, 56, 12, 3, INK);
      g.rect(cx + 13, 57, 10, 1, a.base);
      paintChestDetail(g, cx, bp, p, s, a);
      break;
    }

    case "sweater_vest": {
      fillSculptedTorso(g, cx, s);
      for (let y = 18; y <= 73; y++) {
        const hw = Math.min(27, torsoHalfWidthAtRow(y) - 3);
        const xL = cx - hw;
        const xR = cx + hw;
        for (let x = xL; x <= xR; x++) {
          const relX = (x - cx) / Math.max(1, hw);
          g.setDithered(
            x,
            y,
            relX > 0.3 ? p.shadow : p.base,
            relX < -0.35 ? p.highlight : p.base,
            0.5 - relX * 0.45
          );
          if (y >= 64) g.set(x, y, p.deep);
        }
        g.set(xL, y, INK);
        g.set(xR, y, INK);
      }
      paintInnerShirtV(g, cx, 16, 40, 11, s);
      paintGorillaNeckFur(g, cx, 21, 8);
      g.line(cx - 10, 16, cx - 3, 22, s.shadow, 2);
      g.line(cx + 9, 16, cx + 2, 22, s.shadow, 2);
      for (let y = 18; y <= 40; y++) {
        const t = (y - 18) / 22;
        const inner = Math.max(1, Math.round(11 * (1 - t * 0.88)));
        g.rect(cx - inner - 2, y, 2, 1, a.base);
        g.rect(cx + inner + 1, y, 2, 1, a.base);
        g.set(cx - inner - 3, y, INK);
        g.set(cx + inner + 3, y, INK);
      }
      const diamond = (dx: number, dy: number, col: string) => {
        g.rect(dx, dy - 3, 1, 1, col);
        g.rect(dx - 1, dy - 2, 3, 1, col);
        g.rect(dx - 2, dy - 1, 5, 3, col);
        g.rect(dx - 1, dy + 2, 3, 1, col);
        g.rect(dx, dy + 3, 1, 1, col);
      };
      diamond(cx - 11, 51, p.highlight);
      diamond(cx + 11, 51, p.highlight);
      diamond(cx, 51, mixHex(a.base, p.base, 0.35));
      diamond(cx - 6, 59, p.shadow);
      diamond(cx + 6, 59, p.shadow);
      g.rect(cx - 24, 66, 49, 4, p.deep);
      for (let x = cx - 22; x <= cx + 22; x += 4) g.rect(x, 66, 2, 4, a.base);
      paintChestDetail(g, cx, bp, p, s, a);
      break;
    }

    case "tshirt_blazer": {
      fillSculptedTorso(g, cx, p, { shoulderPad: true });
      for (let y = 17; y <= 73; y++) {
        const half = y < 25 ? 11 : 10;
        for (let x = cx - half; x <= cx + half; x++) {
          if (x === cx - half || x === cx + half) g.set(x, y, s.shadow);
          else if (x < cx - 3 && y < 40) g.setDithered(x, y, s.base, s.highlight, 0.6);
          else if (x > cx + 4) g.set(x, y, s.shadow);
          else g.set(x, y, s.base);
        }
      }
      g.rect(cx - 10, 17, 21, 5, s.shadow);
      paintGorillaNeckFur(g, cx, 21, 8);
      g.rect(cx - 6, 40, 13, 3, a.base);
      g.rect(cx - 4, 45, 9, 2, mixHex(a.base, s.base, 0.4));
      for (let y = 17; y <= 72; y++) {
        const lw = y < 34 ? 6 : y < 52 ? 5 : 4;
        const inner = 11;
        g.rect(cx - inner - lw, y, lw, 1, y < 36 ? p.highlight : p.base);
        g.set(cx - inner - lw - 1, y, INK);
        g.set(cx - inner, y, INK);
        g.rect(cx + inner + 1, y, lw, 1, y < 36 ? p.base : p.shadow);
        g.set(cx + inner, y, INK);
        g.set(cx + inner + lw + 1, y, INK);
      }
      g.rect(cx + 18, 56, 9, 2, INK);
      g.rect(cx - 27, 56, 9, 2, INK);
      paintChestDetail(g, cx, bp, p, s, a);
      break;
    }

    case "tactical_vest": {
      fillSculptedTorso(g, cx, s);
      paintGorillaNeckFur(g, cx, 19, 8);
      for (let y = 18; y <= 68; y++) {
        const hw = Math.min(25, torsoHalfWidthAtRow(y) - 4);
        for (let x = cx - hw; x <= cx + hw; x++) {
          const relX = (x - cx) / Math.max(1, hw);
          g.setDithered(
            x,
            y,
            relX > 0.3 ? p.shadow : p.base,
            y < 24 || relX < -0.5 ? p.highlight : p.base,
            0.5 - relX * 0.45
          );
        }
        g.set(cx - hw, y, INK);
        g.set(cx + hw, y, INK);
      }
      g.rect(cx - 21, 18, 8, 11, INK);
      g.rect(cx - 20, 19, 6, 9, p.deep);
      g.rect(cx - 20, 22, 6, 3, a.base);
      g.rect(cx + 14, 18, 8, 11, INK);
      g.rect(cx + 15, 19, 6, 9, p.deep);
      g.rect(cx + 15, 22, 6, 3, a.base);
      g.rect(cx - 1, 20, 3, 49, INK);
      g.rect(cx, 20, 1, 49, "#64748B");
      for (const ry of [36, 42]) g.rect(cx - 22, ry, 45, 2, p.deep);
      for (const pxL of [cx - 20, cx + 6]) {
        g.rect(pxL, 46, 15, 16, INK);
        g.rect(pxL + 1, 47, 13, 14, p.shadow);
        g.rect(pxL + 1, 47, 13, 4, p.highlight);
        g.rect(pxL + 6, 51, 3, 3, a.base);
      }
      paintChestDetail(g, cx, bp, p, s, a);
      break;
    }

    case "hoodie":
    default: {
      fillSculptedTorso(g, cx, p);
      paintGorillaNeckFur(g, cx, 20, 9);
      g.rect(cx - 16, 15, 33, 8, INK);
      g.rect(cx - 15, 16, 31, 6, p.shadow);
      g.rect(cx - 13, 17, 14, 2, p.highlight);
      paintGorillaNeckFur(g, cx, 20, 7);
      g.rect(cx - 6, 22, 2, 13, s.base);
      g.rect(cx - 6, 34, 2, 2, a.base);
      g.rect(cx + 5, 22, 2, 13, s.base);
      g.rect(cx + 5, 34, 2, 2, a.base);
      g.rect(cx - 17, 50, 35, 18, p.shadow);
      g.line(cx - 17, 50, cx - 12, 48, INK, 1);
      g.line(cx + 17, 50, cx + 12, 48, INK, 1);
      g.rect(cx - 12, 48, 25, 1, INK);
      g.rect(cx - 17, 50, 1, 18, INK);
      g.rect(cx + 17, 50, 1, 18, INK);
      g.rect(cx - 24, 67, 49, 5, p.deep);
      paintChestDetail(g, cx, bp, p, s, a);
      break;
    }
  }

  g.applyOuterOutline(INK);
  const canvas = g.toCanvas(250, 234);

  if (jobEmblem && jobEmblem.placement === "chest") {
    const ctx = canvas.getContext("2d")!;
    stampChestEmblem(ctx, jobEmblem);
  }
  return canvas;
}

// ═══════════════════════════════════════════════════════════════════════
// PART 2: SMOOTH LUMINANCE PALETTE SWAP + CONTOUR-HUGGING WRIST CUFFS
// ═══════════════════════════════════════════════════════════════════════

const torsoCache = new Map<string, HTMLCanvasElement>();
const armCache = new Map<string, HTMLCanvasElement>();

export function getCleanTorsoSprite(
  defaultTorsoHoodie: HTMLCanvasElement | undefined,
  bp: OutfitBlueprint,
  jobEmblem?: JobEmblemMatrix
): HTMLCanvasElement | undefined {
  if (isDefaultPurpleHoodie(bp) && defaultTorsoHoodie && jobEmblem?.placement !== "chest") {
    return defaultTorsoHoodie;
  }

  const key = [
    bp.baseGarment,
    bp.primaryColor,
    bp.secondaryColor,
    bp.accentColor,
    bp.chestDetail,
    jobEmblem?.placement === "chest" ? jobEmblem.name : "",
  ].join("|");

  const cached = torsoCache.get(key);
  if (cached) return cached;
  if (torsoCache.size > 90) torsoCache.clear();

  const built = buildStandaloneTorso(bp, jobEmblem);
  torsoCache.set(key, built);
  return built;
}

function getWristCuffColor(bp: OutfitBlueprint): { main: string; trim: string } | null {
  switch (bp.baseGarment) {
    case "suit_tie":
    case "academic_blazer":
    case "tshirt_blazer":
      return { main: bp.secondaryColor, trim: mixHex(bp.secondaryColor, "#140C1C", 0.25) };
    case "royal_robe":
      return { main: "#F59E0B", trim: "#FEF08A" };
    case "cyber_jacket":
    case "cyber_hacker":
      return { main: bp.accentColor, trim: "#FFFFFF" };
    case "chef_uniform":
      return { main: mixHex(bp.primaryColor, "#FFFFFF", 0.35), trim: bp.accentColor };
    case "sweater_vest":
      return { main: mixHex(bp.secondaryColor, "#FFFFFF", 0.18), trim: shadeHex(bp.secondaryColor, 0.78) };
    case "tactical_vest":
      return { main: bp.primaryColor, trim: bp.accentColor };
    case "lab_coat":
      return { main: mixHex(bp.primaryColor, "#FFFFFF", 0.25), trim: shadeHex(bp.primaryColor, 0.75) };
    case "hoodie":
    default:
      return null;
  }
}

/**
 * Per-Pixel HSL Hue Detection + Continuous 4-Tone Luminance Palette Swap on the
 * REAL high-detail gorilla arm sprites, preserving 100% of original cloth folds,
 * dark outlines, and fur transitions. Then tints ONLY the true sleeve-to-wrist-fur
 * boundary pixels (2–3px) as a seamless contoured cuff!
 */
export function getMatchedArmSprite(
  spriteKey: "armThinking" | "armTyping1" | "armTyping2" | "armThumbsUp",
  src: HTMLCanvasElement | undefined,
  bp: OutfitBlueprint
): HTMLCanvasElement | undefined {
  if (!src) return undefined;
  if (isDefaultPurpleHoodie(bp)) return src;

  const key = [
    spriteKey,
    bp.baseGarment,
    bp.primaryColor,
    bp.secondaryColor,
    bp.accentColor,
    `${src.width}x${src.height}`,
  ].join("|");

  const cached = armCache.get(key);
  if (cached) return cached;
  if (armCache.size > 160) armCache.clear();

  const out = document.createElement("canvas");
  out.width = src.width;
  out.height = src.height;
  const ctx = out.getContext("2d", { willReadFrequently: true })!;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(src, 0, 0);

  // Sleeveless vests display the fitted inner shirt color on the gorilla's sleeves
  const sleeveHex =
    bp.baseGarment === "tactical_vest" || bp.baseGarment === "sweater_vest"
      ? bp.secondaryColor
      : bp.primaryColor;
  const ramp = getToneRamp(sleeveHex);

  const img = ctx.getImageData(0, 0, out.width, out.height);
  const d = img.data;
  const w = out.width;
  const h = out.height;

  // Masks for exact wrist-cuff boundary detection
  const sleeveMask = new Uint8Array(w * h);
  const furMask = new Uint8Array(w * h);

  // First pass: measure min/max luminance across purple hoodie sleeve pixels for full dynamic range
  let minL = 1;
  let maxL = 0;
  for (let i = 0; i < w * h; i++) {
    const p = i * 4;
    if (d[p + 3] < 60) continue;
    const r = d[p];
    const g = d[p + 1];
    const b = d[p + 2];
    const hsl = rgbToHsl(r, g, b);
    const isPurpleHue = hsl.h >= 225 && hsl.h <= 325 && hsl.s >= 0.12 && hsl.l >= 0.1 && hsl.l <= 0.72;
    if (isPurpleHue) {
      sleeveMask[i] = 1;
      if (hsl.l < minL) minL = hsl.l;
      if (hsl.l > maxL) maxL = hsl.l;
    } else if (hsl.h >= 12 && hsl.h <= 46 && hsl.s >= 0.16 && hsl.l >= 0.14 && hsl.l <= 0.78) {
      // Warm gorilla wrist/hand fur or tan muzzle skin
      furMask[i] = 1;
    }
  }
  const lSpan = Math.max(0.18, maxL - minL);

  // Second pass: continuous luminance palette swap preserving 100% of folds & ink outlines
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = y * w + x;
      const p = idx * 4;
      if (d[p + 3] < 40) continue;

      const r = d[p];
      const g = d[p + 1];
      const b = d[p + 2];
      const isYellowLogo =
        bp.baseGarment !== "hoodie" &&
        r > 165 &&
        g > 105 &&
        b < 120 &&
        r - b > 78 &&
        g - b > 35;

      if (sleeveMask[idx] || isYellowLogo) {
        const hsl = rgbToHsl(r, g, b);
        const normL = isYellowLogo ? 0.52 : (hsl.l - minL) / lSpan;
        const mapped = sampleRamp(ramp, normL);
        d[p] = mapped.r;
        d[p + 1] = mapped.g;
        d[p + 2] = mapped.b;
        sleeveMask[idx] = 1;
      }
    }
  }

  // Third pass: anatomical contoured 3px wrist-boundary cuff directly hugging the real gorilla fur
  const cuffStyle = getWristCuffColor(bp);
  if (cuffStyle) {
    const mainRgb = hexToRgb(cuffStyle.main);
    const trimRgb = hexToRgb(cuffStyle.trim);
    const dist = new Int8Array(w * h).fill(-1);
    const queue: number[] = [];

    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const idx = y * w + x;
        if (!sleeveMask[idx]) continue;
        // Check if directly touching wrist fur
        let touchesFur = false;
        for (let dy = -1; dy <= 1 && !touchesFur; dy++) {
          const ny = y + dy;
          if (ny < 0 || ny >= h) continue;
          for (let dx = -1; dx <= 1; dx++) {
            const nx = x + dx;
            if (nx < 0 || nx >= w) continue;
            if (furMask[ny * w + nx]) {
              touchesFur = true;
              break;
            }
          }
        }
        if (touchesFur) {
          dist[idx] = 0;
          queue.push(idx);
        }
      }
    }

    let head = 0;
    while (head < queue.length) {
      const cur = queue[head++];
      const cd = dist[cur];
      if (cd >= 3) continue;
      const cx = cur % w;
      const cy = Math.floor(cur / w);
      for (let dy = -1; dy <= 1; dy++) {
        const ny = cy + dy;
        if (ny < 0 || ny >= h) continue;
        for (let dx = -1; dx <= 1; dx++) {
          const nx = cx + dx;
          if (nx < 0 || nx >= w) continue;
          const nIdx = ny * w + nx;
          if (sleeveMask[nIdx] && dist[nIdx] === -1) {
            dist[nIdx] = cd + 1;
            queue.push(nIdx);
          }
        }
      }
    }

    for (let i = 0; i < w * h; i++) {
      if (dist[i] === -1) continue;
      const p = i * 4;
      const useRgb = dist[i] === 0 ? trimRgb : mainRgb;
      const shadeFactor = dist[i] === 3 ? 0.86 : 1.0;
      d[p] = clampByte(useRgb.r * shadeFactor);
      d[p + 1] = clampByte(useRgb.g * shadeFactor);
      d[p + 2] = clampByte(useRgb.b * shadeFactor);
    }
  }

  ctx.putImageData(img, 0, 0);
  armCache.set(key, out);
  return out;
}
