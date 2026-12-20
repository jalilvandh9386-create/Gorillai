import type { DeskProp, WorkspaceTheme } from "../types/workspace";

interface ThemePalette {
  wallDark: string;
  wallMain: string;
  panel: string;
  floorTop: string;
  floorDark: string;
  shelf: string;
  shelfShade: string;
}

const THEME_PALETTES: Record<WorkspaceTheme, ThemePalette> = {
  creator: {
    wallDark: "#120A24",
    wallMain: "#1B1133",
    panel: "#251644",
    floorTop: "#1B1130",
    floorDark: "#0F091D",
    shelf: "#3B2647",
    shelfShade: "#241630",
  },
  coder: {
    wallDark: "#090D16",
    wallMain: "#0F1624",
    panel: "#172136",
    floorTop: "#101726",
    floorDark: "#080C15",
    shelf: "#1E293B",
    shelfShade: "#0F172A",
  },
  trader: {
    wallDark: "#0E0B1A",
    wallMain: "#17122B",
    panel: "#221B3D",
    floorTop: "#18132B",
    floorDark: "#0B0816",
    shelf: "#332645",
    shelfShade: "#1C1428",
  },
  medical: {
    wallDark: "#0C1821",
    wallMain: "#122430",
    panel: "#1A3242",
    floorTop: "#132633",
    floorDark: "#0A151E",
    shelf: "#274152",
    shelfShade: "#182A36",
  },
  academic: {
    wallDark: "#140F1C",
    wallMain: "#211829",
    panel: "#2D2138",
    floorTop: "#1F1626",
    floorDark: "#110C16",
    shelf: "#4A2E2B",
    shelfShade: "#2C1B19",
  },
  office: {
    wallDark: "#0F0C1E",
    wallMain: "#18132E",
    panel: "#231C42",
    floorTop: "#17122B",
    floorDark: "#0C0918",
    shelf: "#35284A",
    shelfShade: "#20172E",
  },
};

function px(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string
) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.floor(x), Math.floor(y), Math.floor(w), Math.floor(h));
}

function drawShelf(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, pal: ThemePalette, accent: string) {
  px(ctx, x, y, w, 6, pal.shelf);
  px(ctx, x, y + 6, w, 3, pal.shelfShade);
  px(ctx, x, y, w, 1, accent);
  px(ctx, x + 6, y + 9, 4, 8, pal.shelfShade);
  px(ctx, x + w - 10, y + 9, 4, 8, pal.shelfShade);
}

const bgCache = new Map<string, HTMLCanvasElement>();

/**
 * 100% Deterministic 480×270 16-bit pixel-art studio background renderer.
 * Zero image-generation API calls required.
 */
export function getPixelStudioBackground(
  theme: WorkspaceTheme,
  accentHex: string,
  primaryHex: string,
  deskProps: DeskProp[]
): HTMLCanvasElement {
  const key = `${theme}|${accentHex}|${primaryHex}|${deskProps.join(",")}`;
  const cached = bgCache.get(key);
  if (cached) return cached;
  if (bgCache.size > 60) bgCache.clear();

  const W = 480;
  const H = 270;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;
  ctx.imageSmoothingEnabled = false;

  const pal = THEME_PALETTES[theme] || THEME_PALETTES.creator;
  const accent = accentHex || "#F59E0B";

  // Wall bands
  for (let y = 0; y < 204; y += 6) {
    px(ctx, 0, y, W, 6, y < 72 ? pal.wallDark : pal.wallMain);
  }

  // Ceiling LED cove light strip
  px(ctx, 0, 0, W, 12, "#07040F");
  px(ctx, 26, 10, 428, 3, accent);
  px(ctx, 26, 13, 428, 5, "rgba(255,255,255,0.06)");

  // Vertical neon LED tubes flanking room
  px(ctx, 8, 28, 4, 162, "#0B0617");
  px(ctx, 9, 30, 2, 158, primaryHex || "#8B5CF6");
  px(ctx, 468, 28, 4, 162, "#0B0617");
  px(ctx, 469, 30, 2, 158, accent);

  // Theme-specific rich studio architecture
  if (theme === "creator") {
    // Acoustic foam tiles left & right
    for (let x = 20; x < 120; x += 14) {
      px(ctx, x, 26, 10, 126, pal.panel);
      px(ctx, x + 2, 28, 6, 122, pal.wallDark);
    }
    for (let x = 360; x < 460; x += 14) {
      px(ctx, x, 26, 10, 126, pal.panel);
      px(ctx, x + 2, 28, 6, 122, pal.wallDark);
    }
    drawNightWindow(ctx, 138, 26, 204, 112, accent);
    drawShelf(ctx, 22, 74, 92, pal, accent);
    drawShelf(ctx, 366, 74, 92, pal, primaryHex);
    // Vintage camera on shelf
    px(ctx, 56, 60, 22, 14, "#1E162B");
    px(ctx, 62, 56, 10, 4, "#2F2242");
    px(ctx, 63, 63, 8, 8, accent);
    // Vinyl & clapboard
    px(ctx, 382, 46, 26, 28, "#31204E");
    px(ctx, 387, 51, 16, 18, "#0F0A1A");
    px(ctx, 392, 57, 6, 6, accent);
    // Glowing ring light on tripod
    px(ctx, 354, 114, 2, 86, "#1E1533");
    px(ctx, 342, 86, 26, 26, "rgba(245,158,11,0.18)");
    px(ctx, 346, 90, 18, 18, accent);
    px(ctx, 349, 93, 12, 12, pal.wallMain);
    // Studio speakers
    drawSpeaker(ctx, 40, 146, accent);
    drawSpeaker(ctx, 402, 146, accent);
    // Boom mic arm silhouette
    px(ctx, 90, 102, 4, 48, "#0F0A1A");
    px(ctx, 92, 102, 54, 4, "#1E1433");
    px(ctx, 144, 100, 14, 8, "#0B0617");
    px(ctx, 146, 102, 10, 4, accent);
  } else if (theme === "coder") {
    // Tall server rack on left with dark chassis
    px(ctx, 20, 28, 68, 170, "#0A0E17");
    px(ctx, 24, 32, 60, 162, "#131C2B");
    for (let ry = 40; ry < 184; ry += 18) {
      px(ctx, 28, ry, 52, 12, "#0B1120");
      px(ctx, 32, ry + 4, 16, 2, "#334155");
      px(ctx, 64, ry + 4, 4, 4, accent);
      px(ctx, 72, ry + 4, 4, 4, "#38BDF8");
    }
    // Dual glowing monitors framing background
    drawCodeMonitor(ctx, 106, 40, 126, 78, accent, "#38BDF8");
    drawCodeMonitor(ctx, 248, 40, 126, 78, "#38BDF8", accent);
    // Pegboard & mechanical keyboard shelf on right
    px(ctx, 392, 34, 68, 96, "#162032");
    for (let py = 42; py < 124; py += 12) {
      for (let pxX = 400; pxX < 454; pxX += 12) {
        px(ctx, pxX, py, 2, 2, "#334155");
      }
    }
    drawShelf(ctx, 390, 144, 72, pal, accent);
    // Spare RGB keyboard on right shelf
    px(ctx, 398, 134, 54, 10, "#0B1120");
    px(ctx, 400, 136, 50, 2, accent);
    px(ctx, 400, 139, 50, 2, "#38BDF8");
  } else if (theme === "trader") {
    // Wall ticker monitors with green/red candlesticks
    drawChartMonitor(ctx, 24, 30, 108, 66, accent);
    drawChartMonitor(ctx, 146, 26, 188, 76, "#22C55E");
    drawChartMonitor(ctx, 348, 30, 108, 66, accent);
    // Ticker tape bar
    px(ctx, 24, 108, 432, 16, "#090612");
    px(ctx, 30, 114, 42, 4, "#22C55E");
    px(ctx, 84, 114, 36, 4, "#EF4444");
    px(ctx, 134, 114, 48, 4, accent);
    px(ctx, 294, 114, 46, 4, "#22C55E");
    px(ctx, 354, 114, 42, 4, "#EF4444");
    px(ctx, 408, 114, 38, 4, accent);
    // Golden bull statue on side pedestal
    px(ctx, 398, 152, 48, 48, pal.panel);
    px(ctx, 408, 136, 28, 16, "#F59E0B");
    px(ctx, 404, 134, 10, 10, "#FBBF24");
    px(ctx, 402, 130, 6, 4, "#FEF3C7");
    px(ctx, 434, 142, 6, 4, "#D97706");
    // Side shelves with finance binders
    drawShelf(ctx, 26, 156, 86, pal, accent);
    px(ctx, 34, 136, 8, 20, "#22C55E");
    px(ctx, 44, 134, 8, 22, "#1E293B");
    px(ctx, 54, 138, 8, 18, accent);
  } else if (theme === "medical") {
    // Clean clinic wall stripe
    px(ctx, 0, 144, W, 6, accent);
    // Medical cross light box
    px(ctx, 38, 36, 56, 56, "#E2E8F0");
    px(ctx, 58, 46, 16, 36, "#EF4444");
    px(ctx, 48, 56, 36, 16, "#EF4444");
    // Framed diploma in center-left background
    px(ctx, 130, 30, 82, 58, "#0B1520");
    px(ctx, 135, 35, 72, 48, "#F8FAFC");
    px(ctx, 144, 46, 54, 4, "#334155");
    px(ctx, 144, 56, 44, 3, "#64748B");
    px(ctx, 144, 64, 48, 3, "#64748B");
    px(ctx, 182, 70, 12, 10, "#F59E0B");
    // Anatomical chart poster
    px(ctx, 266, 26, 84, 106, "#0B1520");
    px(ctx, 270, 30, 76, 98, "#163042");
    px(ctx, 302, 44, 12, 12, "#E2E8F0");
    px(ctx, 294, 60, 28, 36, "#38BDF8");
    px(ctx, 302, 68, 12, 12, "#EF4444"); // heart
    // Medicine shelves on right
    drawShelf(ctx, 382, 68, 76, pal, accent);
    drawShelf(ctx, 382, 118, 76, pal, accent);
    px(ctx, 392, 52, 10, 16, "#38BDF8");
    px(ctx, 406, 54, 10, 14, "#F8FAFC");
    px(ctx, 420, 50, 12, 18, "#F59E0B");
    px(ctx, 436, 55, 10, 13, "#34D399");
  } else if (theme === "academic") {
    // Large green/dark chalkboard with pixel equations & diagram
    px(ctx, 102, 24, 276, 124, "#4A2E2B");
    px(ctx, 108, 30, 264, 112, "#183329");
    px(ctx, 118, 44, 68, 3, "#E2E8F0");
    px(ctx, 118, 54, 92, 2, "#FDE68A");
    px(ctx, 118, 64, 54, 2, "#A7F3D0");
    px(ctx, 118, 78, 84, 2, "#E2E8F0");
    // Triangle geometry diagram on right of board
    px(ctx, 292, 46, 3, 56, "#FDE68A");
    px(ctx, 292, 100, 56, 3, "#FDE68A");
    px(ctx, 306, 78, 28, 3, accent);
    // Tall bookcases left and right
    const bookColors = ["#7C3AED", "#D97706", "#059669", "#DC2626", "#2563EB", "#9333EA"];
    [20, 392].forEach((bx) => {
      px(ctx, bx, 26, 68, 174, pal.shelfShade);
      for (let sy = 44; sy <= 156; sy += 36) {
        px(ctx, bx + 4, sy + 20, 60, 4, pal.shelf);
        for (let k = 0; k < 6; k++) {
          px(
            ctx,
            bx + 8 + k * 9,
            sy + (k % 2) * 3,
            7,
            20 - (k % 2) * 3,
            bookColors[(k + sy) % bookColors.length]
          );
        }
      }
    });
  } else {
    // Office / Executive studio
    drawNightWindow(ctx, 128, 24, 224, 118, accent);
    // Wall paneling
    px(ctx, 16, 26, 94, 168, pal.panel);
    px(ctx, 370, 26, 94, 168, pal.panel);
    drawShelf(ctx, 26, 72, 74, pal, accent);
    drawShelf(ctx, 380, 72, 74, pal, accent);
    px(ctx, 36, 52, 8, 20, accent);
    px(ctx, 46, 54, 8, 18, "#64748B");
    px(ctx, 394, 46, 44, 26, "#0F0A1A");
    px(ctx, 398, 50, 36, 18, primaryHex);
  }

  // Floor & baseboard
  px(ctx, 0, 198, W, 6, "#07040F");
  px(ctx, 0, 204, W, 2, accent);
  for (let y = 206; y < H; y += 8) {
    px(ctx, 0, y, W, 8, (y / 8) % 2 === 0 ? pal.floorTop : pal.floorDark);
  }

  // Soft floor ambient bounce
  const grad = ctx.createRadialGradient(W / 2, 238, 16, W / 2, 238, 175);
  grad.addColorStop(0, "rgba(139, 92, 246, 0.22)");
  grad.addColorStop(0.6, "rgba(245, 158, 11, 0.08)");
  grad.addColorStop(1, "rgba(15, 10, 26, 0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 166, W, 104);

  // Foreground dynamic desk props flanking the gorilla desk (left & right corners so center stays clear)
  deskProps.slice(0, 3).forEach((prop, idx) => {
    const slotX = idx === 0 ? 54 : idx === 1 ? 406 : 108;
    const slotY = idx === 2 ? 194 : 186;
    drawDeskProp(ctx, prop, slotX, slotY, accent);
  });

  bgCache.set(key, canvas);
  return canvas;
}

function drawNightWindow(
  ctx: CanvasRenderingContext2D,
  winX: number,
  winY: number,
  winW: number,
  winH: number,
  accent: string
) {
  px(ctx, winX - 5, winY - 5, winW + 10, winH + 10, "#0E081C");
  px(ctx, winX - 2, winY - 2, winW + 4, winH + 4, "#2F1D4E");
  px(ctx, winX - 2, winY + winH, winW + 4, 2, accent);

  const skyBands = ["#110824", "#1B0D36", "#25114A", "#321661", "#411B73", "#52217D"];
  skyBands.forEach((col, i) => px(ctx, winX, winY + i * 19, winW, 19, col));

  const stars = [
    [winX + 18, winY + 12],
    [winX + 46, winY + 22],
    [winX + 82, winY + 10],
    [winX + 114, winY + 24],
    [winX + 150, winY + 14],
    [winX + 182, winY + 26],
  ];
  stars.forEach(([sx, sy], i) => px(ctx, sx, sy, i % 2 === 0 ? 2 : 1, 2, "#FEF3C7"));

  px(ctx, winX + winW - 44, winY + 12, 12, 12, "#FBBF24");
  px(ctx, winX + winW - 40, winY + 12, 8, 10, "#25114A");

  for (let bx = winX; bx < winX + winW; bx += 22) {
    const bh = 30 + ((bx * 17) % 44);
    px(ctx, bx, winY + winH - bh, 20, bh, "#120926");
    for (let wy = winY + winH - bh + 6; wy < winY + winH - 6; wy += 8) {
      if ((bx + wy) % 3 === 0) px(ctx, bx + 4, wy, 3, 4, accent);
      if ((bx + wy) % 4 === 0) px(ctx, bx + 11, wy, 3, 4, "#C4B5FD");
    }
  }
  px(ctx, winX + Math.round(winW / 3), winY, 4, winH, "#1A1030");
  px(ctx, winX + Math.round((winW * 2) / 3), winY, 4, winH, "#1A1030");
}

function drawSpeaker(ctx: CanvasRenderingContext2D, x: number, y: number, accent: string) {
  px(ctx, x, y, 36, 52, "#120B21");
  px(ctx, x + 3, y + 3, 30, 46, "#1E1436");
  px(ctx, x + 10, y + 9, 16, 12, "#0B0617");
  px(ctx, x + 14, y + 12, 8, 6, "#5B21B6");
  px(ctx, x + 8, y + 26, 20, 18, "#0B0617");
  px(ctx, x + 12, y + 30, 12, 10, accent);
  px(ctx, x + 15, y + 33, 6, 4, "#120B21");
}

function drawCodeMonitor(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  c1: string,
  c2: string
) {
  px(ctx, x - 3, y - 3, w + 6, h + 6, "#090D16");
  px(ctx, x, y, w, h, "#0F172A");
  px(ctx, x, y, w, 8, "#1E293B");
  px(ctx, x + 6, y + 2, 4, 4, "#EF4444");
  px(ctx, x + 14, y + 2, 4, 4, "#F59E0B");
  px(ctx, x + 22, y + 2, 4, 4, "#22C55E");
  for (let row = 0; row < 7; row++) {
    const indent = (row % 3) * 8;
    const len = 34 + ((row * 29) % 58);
    px(ctx, x + 10 + indent, y + 16 + row * 8, len, 3, row % 2 === 0 ? c1 : c2);
  }
}

function drawChartMonitor(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  accent: string
) {
  px(ctx, x - 3, y - 3, w + 6, h + 6, "#090612");
  px(ctx, x, y, w, h, "#110B22");
  // Subtle grid lines
  for (let gy = y + 12; gy < y + h - 8; gy += 14) {
    px(ctx, x + 4, gy, w - 8, 1, "rgba(255,255,255,0.08)");
  }
  const count = Math.floor((w - 16) / 10);
  for (let i = 0; i < count; i++) {
    const bh = 10 + ((i * 19 + 7) % (h - 28));
    const up = i % 3 !== 1;
    px(ctx, x + 10 + i * 10, y + h - 10 - bh, 6, bh, up ? "#22C55E" : "#EF4444");
    px(ctx, x + 12 + i * 10, y + h - 14 - bh, 2, bh + 8, up ? "#4ADE80" : "#F87171");
  }
  px(ctx, x, y, w, 3, accent);
}

function drawDeskProp(
  ctx: CanvasRenderingContext2D,
  prop: DeskProp,
  x: number,
  y: number,
  accent: string
) {
  switch (prop) {
    case "coffee":
      px(ctx, x, y + 2, 16, 16, accent);
      px(ctx, x + 16, y + 6, 4, 8, accent);
      px(ctx, x + 4, y - 6, 2, 6, "rgba(255,255,255,0.4)");
      px(ctx, x + 10, y - 8, 2, 8, "rgba(255,255,255,0.4)");
      break;
    case "plant":
      px(ctx, x, y + 6, 16, 14, "#B45309");
      px(ctx, x - 2, y + 4, 20, 4, "#D97706");
      px(ctx, x - 2, y - 6, 8, 10, "#10B981");
      px(ctx, x + 8, y - 10, 10, 14, "#059669");
      break;
    case "books":
      px(ctx, x, y + 10, 26, 8, "#7C3AED");
      px(ctx, x + 2, y + 2, 22, 8, accent);
      px(ctx, x + 4, y - 6, 18, 8, "#38BDF8");
      break;
    case "beaker":
      px(ctx, x + 4, y - 4, 8, 8, "#CBD5E1");
      px(ctx, x, y + 4, 16, 14, "#22C55E");
      px(ctx, x + 4, y + 8, 8, 6, "#86EFAC");
      break;
    case "cupcake":
      px(ctx, x + 2, y + 8, 16, 10, "#D97706");
      px(ctx, x, y + 2, 20, 8, "#F472B6");
      px(ctx, x + 8, y - 4, 4, 6, "#EF4444");
      break;
    case "lamp":
      px(ctx, x + 6, y - 2, 6, 18, "#334155");
      px(ctx, x, y - 10, 20, 10, accent);
      px(ctx, x + 2, y + 14, 14, 4, "#1E293B");
      break;
    case "bull":
      px(ctx, x, y + 4, 22, 12, "#F59E0B");
      px(ctx, x - 4, y, 8, 8, "#FBBF24");
      px(ctx, x - 6, y - 4, 4, 4, "#FEF3C7");
      break;
    case "mic":
      px(ctx, x + 6, y - 10, 8, 14, "#1E293B");
      px(ctx, x + 8, y - 8, 4, 10, accent);
      px(ctx, x + 9, y + 4, 2, 12, "#475569");
      px(ctx, x + 4, y + 14, 12, 4, "#334155");
      break;
    case "camera":
      px(ctx, x, y + 2, 22, 14, "#1E293B");
      px(ctx, x + 6, y + 5, 10, 8, "#38BDF8");
      px(ctx, x + 16, y - 2, 6, 4, accent);
      break;
    default:
      px(ctx, x, y + 4, 18, 14, accent);
      px(ctx, x + 2, y + 6, 14, 10, "#0F0A1A");
      break;
  }
}

/**
 * Live animated pixel micro-overlays rendered each frame on top of the cached background
 * (scrolling code lines for coder, blinking server LEDs, pulsing chart bar for trader).
 */
export function drawAnimatedWorkspaceDetails(
  ctx: CanvasRenderingContext2D,
  theme: WorkspaceTheme,
  accent: string,
  now: number
) {
  const s = 2; // 480×270 scaled to 960×540
  if (theme === "coder") {
    // Blinking server rack LEDs
    const blink = Math.floor(now / 380) % 2;
    ctx.fillStyle = blink === 0 ? accent : "#22C55E";
    ctx.fillRect(64 * s, (44 + (Math.floor(now / 900) % 4) * 18) * s, 4 * s, 4 * s);
    // Subtle moving code cursor
    const lineY = 56 + (Math.floor(now / 260) % 7) * 8;
    ctx.fillStyle = accent;
    ctx.fillRect(216 * s, lineY * s, 6 * s, 3 * s);
  } else if (theme === "trader") {
    // Subtle live pulsing green ticker highlight
    const h = 10 + Math.round((Math.sin(now * 0.005) * 0.5 + 0.5) * 18);
    ctx.fillStyle = "#4ADE80";
    ctx.fillRect(300 * s, (92 - h) * s, 6 * s, h * s);
  } else if (theme === "creator") {
    // Subtle pulsing ring light shimmer
    const alpha = 0.08 + 0.06 * Math.sin(now * 0.004);
    ctx.fillStyle = `rgba(245, 158, 11, ${alpha.toFixed(2)})`;
    ctx.fillRect(342 * s, 86 * s, 26 * s, 26 * s);
  }
}
