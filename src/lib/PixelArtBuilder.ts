import type {
  AgentProfile,
  DeskDevice,
  DeskLeftProp,
  LeftWallFeature,
  OfficeBlueprint,
  OutfitBlueprint,
  RightWallFeature,
  RoomMood,
} from "../types/workspace";

const INK = "#140C1C";

interface RGB {
  r: number;
  g: number;
  b: number;
}

function clampByte(n: number): number {
  return Math.max(0, Math.min(255, Math.round(n)));
}

function hexToRgb(hex: string, fallback: RGB = { r: 91, g: 33, b: 182 }): RGB {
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
  const toH = (v: number) => clampByte(v).toString(16).padStart(2, "0");
  return `#${toH(r)}${toH(g)}${toH(b)}`;
}

function shadeHex(hex: string, factor: number): string {
  const c = hexToRgb(hex);
  return rgbToHex({ r: c.r * factor, g: c.g * factor, b: c.b * factor });
}

function mixHex(hexA: string, hexB: string, t: number): string {
  const a = hexToRgb(hexA);
  const b = hexToRgb(hexB);
  const k = Math.max(0, Math.min(1, t));
  return rgbToHex({
    r: a.r + (b.r - a.r) * k,
    g: a.g + (b.g - a.g) * k,
    b: a.b + (b.b - a.b) * k,
  });
}

function rgbaHex(hex: string, alpha: number): string {
  const { r, g, b } = hexToRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${Math.max(0, Math.min(1, alpha)).toFixed(3)})`;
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
  ctx.fillRect(Math.floor(x), Math.floor(y), Math.max(1, Math.floor(w)), Math.max(1, Math.floor(h)));
}

function outlinedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  fill: string,
  outline = INK
) {
  px(ctx, x, y, w, h, outline);
  if (w > 2 && h > 2) px(ctx, x + 1, y + 1, w - 2, h - 2, fill);
}

/** Derives a complete OutfitBlueprint for any legacy agent lacking one */
export function deriveOutfitBlueprint(agent: AgentProfile): OutfitBlueprint {
  if (agent.outfitBlueprint) return agent.outfitBlueprint;
  switch (agent.outfitType) {
    case "suit":
      return {
        baseGarment: "suit_tie",
        primaryColor: agent.primaryColor || "#1E293B",
        secondaryColor: "#F1F5F9",
        accentColor: agent.accentColor || "#DC2626",
        chestDetail: "tie",
      };
    case "labcoat":
      return {
        baseGarment: "lab_coat",
        primaryColor: agent.primaryColor || "#E2E8F0",
        secondaryColor: "#38BDF8",
        accentColor: agent.accentColor || "#0EA5E9",
        chestDetail: "stethoscope",
      };
    case "chef":
      return {
        baseGarment: "chef_uniform",
        primaryColor: agent.primaryColor || "#F1F5F9",
        secondaryColor: "#E2E8F0",
        accentColor: agent.accentColor || "#F59E0B",
        chestDetail: "none",
      };
    case "cyber":
      return {
        baseGarment: "cyber_jacket",
        primaryColor: agent.primaryColor || "#0F172A",
        secondaryColor: "#1E293B",
        accentColor: agent.accentColor || "#22C55E",
        chestDetail: "none",
      };
    case "hoodie":
    default:
      return {
        baseGarment: "hoodie",
        primaryColor: agent.primaryColor || "#5B21B6",
        secondaryColor: "#7C3AED",
        accentColor: agent.accentColor || "#F59E0B",
        chestDetail: "none",
      };
  }
}

/** Derives a complete OfficeBlueprint for any legacy agent lacking one */
export function deriveOfficeBlueprint(agent: AgentProfile): OfficeBlueprint {
  if (agent.officeBlueprint) return agent.officeBlueprint;
  const theme = agent.workspaceTheme;
  switch (theme) {
    case "coder":
      return {
        roomMood: "cyber_tech",
        wallColor: "#0F172A",
        ambientGlowColor: agent.accentColor || "#22C55E",
        leftWallFeature: "server_rack",
        rightWallFeature: "neon_sign",
        deskLeftProp: "coffee_mug",
        deskDevice: "dual_monitors",
      };
    case "trader":
      return {
        roomMood: "modern_corporate",
        wallColor: "#141126",
        ambientGlowColor: agent.accentColor || "#22C55E",
        leftWallFeature: "whiteboard_charts",
        rightWallFeature: "wall_monitor_graphs",
        deskLeftProp: "calculator_ledger",
        deskDevice: "trading_terminal",
      };
    case "medical":
      return {
        roomMood: "clean_clinic",
        wallColor: "#122430",
        ambientGlowColor: agent.accentColor || "#38BDF8",
        leftWallFeature: "diploma_frames",
        rightWallFeature: "anatomical_poster",
        deskLeftProp: "microscope",
        deskDevice: "medical_monitor",
      };
    case "academic":
      return {
        roomMood: "cozy_library",
        wallColor: "#1F1726",
        ambientGlowColor: agent.accentColor || "#F59E0B",
        leftWallFeature: "bookshelf",
        rightWallFeature: "hanging_plants",
        deskLeftProp: "stacked_books",
        deskDevice: "open_manuscript",
      };
    case "office":
      return {
        roomMood: "modern_corporate",
        wallColor: "#18142C",
        ambientGlowColor: agent.accentColor || "#F59E0B",
        leftWallFeature: "diploma_frames",
        rightWallFeature: "wall_monitor_graphs",
        deskLeftProp: "coffee_mug",
        deskDevice: "dual_monitors",
      };
    case "creator":
    default:
      return {
        roomMood: "warm_studio",
        wallColor: "#1B1133",
        ambientGlowColor: agent.accentColor || "#F59E0B",
        leftWallFeature: "acoustic_panels",
        rightWallFeature: "ring_light_camera",
        deskLeftProp: "podcast_mic",
        deskDevice: "purple_laptop",
      };
  }
}

// ═══════════════════════════════════════════════════════════════════════
// PART 1: TAILORED 16-BIT GORILLA OUTFIT RENDERER (TORSO + ARMS)
// ═══════════════════════════════════════════════════════════════════════

const outfitCache = new Map<string, HTMLCanvasElement>();

function isLightGarment(hex: string): boolean {
  const c = hexToRgb(hex);
  return 0.299 * c.r + 0.587 * c.g + 0.114 * c.b > 170;
}

function getFabricSourceHex(blueprint: OutfitBlueprint, isTorso: boolean): string {
  // Sleeveless vests show the inner shirt color on the Gorilla's arms!
  if (!isTorso && (blueprint.baseGarment === "tactical_vest" || blueprint.baseGarment === "sweater_vest")) {
    return blueprint.secondaryColor;
  }
  return blueprint.primaryColor;
}

/**
 * Cleanly recolors the hoodie torso & sleeve fabric and strips yellow hoodie logos/chains
 * for tailored non-hoodie garments so silhouettes always look crisp and intentional.
 */
function buildTailoredSprite(
  spriteKey: string,
  src: HTMLCanvasElement,
  blueprint: OutfitBlueprint,
  isTorso: boolean
): HTMLCanvasElement {
  const out = document.createElement("canvas");
  out.width = src.width;
  out.height = src.height;
  const ctx = out.getContext("2d", { willReadFrequently: true })!;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(src, 0, 0);

  const img = ctx.getImageData(0, 0, out.width, out.height);
  const d = img.data;

  const targetHex = getFabricSourceHex(blueprint, isTorso);
  const targetRgb = hexToRgb(targetHex);
  const lightFabric = isLightGarment(targetHex);
  const stripGoldLogo =
    blueprint.baseGarment !== "hoodie" || blueprint.chestDetail !== "gold_chain";
  const stripSleeveLogo = blueprint.baseGarment !== "hoodie";

  const baseLuma = 88;
  const isDefaultPurpleHoodie =
    blueprint.baseGarment === "hoodie" &&
    ["#5b21b6", "#6d28d9", "#4c1d95", "#5f3287"].includes(targetHex.toLowerCase());

  for (let y = 0; y < out.height; y++) {
    for (let x = 0; x < out.width; x++) {
      const i = (y * out.width + x) * 4;
      if (d[i + 3] < 40) continue;

      const r = d[i];
      const g = d[i + 1];
      const b = d[i + 2];

      const isPurpleFabric = b > r + 4 && b - g > 14 && b > 48 && r < 152 && g < 120;
      const isYellowLogo =
        r > 165 && g > 105 && b < 120 && r - b > 78 && g - b > 35;

      // Remove baked-in yellow 'G' shoulder logo & chest chain on non-hoodie garments
      const inTorsoLogoZone =
        isTorso &&
        ((x < out.width * 0.32 && y > out.height * 0.28 && y < out.height * 0.62) ||
          (stripGoldLogo && x > out.width * 0.34 && x < out.width * 0.74 && y > out.height * 0.22 && y < out.height * 0.76));
      const inSleeveLogoZone =
        !isTorso && stripSleeveLogo && y < out.height * 0.68;

      if (
        (isPurpleFabric && !isDefaultPurpleHoodie) ||
        (isYellowLogo && ((stripGoldLogo && inTorsoLogoZone) || inSleeveLogoZone))
      ) {
        const luma = isYellowLogo ? 105 : 0.299 * r + 0.587 * g + 0.114 * b;
        if (lightFabric) {
          // Crisp cel-shaded white/cream garment shading without muddy gray blowout
          const ratio = Math.max(0.45, Math.min(1.18, luma / baseLuma));
          const shade = 0.64 + ratio * 0.32;
          d[i] = clampByte(targetRgb.r * Math.min(1.04, shade));
          d[i + 1] = clampByte(targetRgb.g * Math.min(1.04, shade + 0.01));
          d[i + 2] = clampByte(targetRgb.b * Math.min(1.06, shade + 0.03));
        } else {
          const ratio = Math.max(0.32, Math.min(1.48, luma / baseLuma));
          d[i] = clampByte(targetRgb.r * ratio);
          d[i + 1] = clampByte(targetRgb.g * ratio);
          d[i + 2] = clampByte(targetRgb.b * ratio);
        }
      }
    }
  }

  ctx.putImageData(img, 0, 0);

  if (isTorso) {
    drawGarmentOverlay(ctx, out.width, out.height, blueprint);
    drawChestDetailOverlay(ctx, out.width, out.height, blueprint);
  } else {
    drawSleeveCuffOverlay(ctx, out.width, out.height, spriteKey, blueprint);
  }

  return out;
}

function drawGarmentOverlay(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  bp: OutfitBlueprint
) {
  const cx = Math.round(w * 0.53);
  const p = bp.primaryColor;
  const pDark = shadeHex(p, 0.72);
  const pLight = mixHex(p, "#FFFFFF", 0.2);
  const sec = bp.secondaryColor;
  const secShade = shadeHex(sec, 0.8);
  const acc = bp.accentColor;

  switch (bp.baseGarment) {
    case "suit_tie": {
      // Crisp shirt V-front
      for (let row = 0; row < 12; row++) {
        const half = Math.max(6, 38 - row * 3);
        px(ctx, cx - half, 60 + row * 6, half * 2, 6, sec);
        px(ctx, cx - half, 60 + row * 6, 4, 6, secShade);
        px(ctx, cx + half - 4, 60 + row * 6, 4, 6, secShade);
      }
      // Structured notched lapels with dark #140C1C outline
      for (let row = 0; row < 12; row++) {
        const inset = Math.round(36 - row * 2.4);
        outlinedRect(ctx, cx - inset - 14, 58 + row * 6, 16, 8, pDark);
        outlinedRect(ctx, cx + inset - 2, 58 + row * 6, 16, 8, pDark);
        px(ctx, cx - inset - 10, 60 + row * 6, 4, 4, pLight);
        px(ctx, cx + inset + 6, 60 + row * 6, 4, 4, pLight);
      }
      // Suit buttons & center seam
      px(ctx, cx - 2, 132, 4, Math.max(20, h - 142), INK);
      outlinedRect(ctx, cx - 6, 144, 8, 8, shadeHex(acc, 0.9));
      outlinedRect(ctx, cx - 6, 166, 8, 8, shadeHex(acc, 0.9));
      // Breast pocket trim
      outlinedRect(ctx, cx + 38, 118, 30, 6, pDark);
      break;
    }

    case "lab_coat": {
      // Inner scrub / dress shirt V-neck
      for (let row = 0; row < 9; row++) {
        const half = Math.max(6, 32 - row * 3);
        px(ctx, cx - half, 58 + row * 6, half * 2, 6, sec);
        px(ctx, cx - half, 58 + row * 6, 3, 6, shadeHex(sec, 0.8));
      }
      // Coat crisp lapels
      for (let row = 0; row < 10; row++) {
        const inset = Math.round(32 - row * 2.4);
        outlinedRect(ctx, cx - inset - 12, 58 + row * 6, 14, 8, p);
        outlinedRect(ctx, cx + inset - 2, 58 + row * 6, 14, 8, p);
      }
      // Vertical button placket
      px(ctx, cx - 3, 112, 6, h - 126, secShade);
      outlinedRect(ctx, cx - 4, 122, 8, 8, "#334155");
      outlinedRect(ctx, cx - 4, 146, 8, 8, "#334155");
      outlinedRect(ctx, cx - 4, 170, 8, 8, "#334155");
      // Chest pocket with pens
      outlinedRect(ctx, cx + 32, 116, 28, 26, "#F8FAFC");
      px(ctx, cx + 34, 118, 24, 4, secShade);
      px(ctx, cx + 38, 106, 4, 14, acc);
      px(ctx, cx + 45, 108, 4, 12, "#EF4444");
      break;
    }

    case "chef_uniform": {
      // Double-breasted crisp panel
      outlinedRect(ctx, cx - 38, 66, 76, 130, p);
      px(ctx, cx - 36, 68, 4, 126, pDark);
      px(ctx, cx + 32, 68, 4, 126, pDark);
      // Mandarin collar band
      outlinedRect(ctx, cx - 42, 56, 84, 14, sec);
      // Neckerchief scarf in accentColor
      outlinedRect(ctx, cx - 30, 62, 60, 14, acc);
      outlinedRect(ctx, cx - 10, 74, 20, 18, acc);
      px(ctx, cx - 6, 76, 6, 10, mixHex(acc, "#FFFFFF", 0.35));
      // Two neat columns of dark chef buttons
      for (let i = 0; i < 4; i++) {
        outlinedRect(ctx, cx - 22, 100 + i * 22, 8, 8, "#1E293B");
        outlinedRect(ctx, cx + 14, 100 + i * 22, 8, 8, "#1E293B");
      }
      break;
    }

    case "tactical_vest": {
      // Utility vest shoulders & torso plate
      outlinedRect(ctx, cx - 50, 62, 100, 128, p);
      px(ctx, cx - 48, 64, 96, 10, pLight);
      // Side buckle straps
      outlinedRect(ctx, cx - 54, 102, 16, 10, INK);
      px(ctx, cx - 48, 104, 6, 6, acc);
      outlinedRect(ctx, cx + 38, 102, 16, 10, INK);
      px(ctx, cx + 42, 104, 6, 6, acc);
      // MOLLE webbing & cargo chest pouches
      for (let ry = 120; ry <= 148; ry += 12) {
        px(ctx, cx - 42, ry, 84, 4, pDark);
      }
      outlinedRect(ctx, cx - 40, 134, 32, 34, shadeHex(p, 0.85));
      px(ctx, cx - 38, 136, 28, 6, acc);
      outlinedRect(ctx, cx + 8, 134, 32, 34, shadeHex(p, 0.85));
      px(ctx, cx + 10, 136, 28, 6, acc);
      // Center zip strip
      px(ctx, cx - 3, 68, 6, 118, INK);
      px(ctx, cx - 1, 70, 2, 114, sec);
      break;
    }

    case "sweater_vest": {
      // Crisp collared dress shirt showing at V-neck
      for (let row = 0; row < 10; row++) {
        const half = Math.max(8, 36 - row * 3);
        px(ctx, cx - half, 58 + row * 6, half * 2, 6, sec);
        px(ctx, cx - half, 58 + row * 6, 3, 6, secShade);
      }
      // Knit vest ribbed V-trim in accentColor
      for (let row = 0; row < 10; row++) {
        const inset = Math.round(36 - row * 3);
        outlinedRect(ctx, cx - inset - 8, 58 + row * 6, 10, 8, acc);
        outlinedRect(ctx, cx + inset - 2, 58 + row * 6, 10, 8, acc);
      }
      // Subtle pixel argyle diamonds across lower chest
      const drawDiamond = (dx: number, dy: number, col: string) => {
        px(ctx, dx - 2, dy - 8, 4, 4, col);
        px(ctx, dx - 6, dy - 4, 12, 8, col);
        px(ctx, dx - 2, dy + 4, 4, 4, col);
      };
      drawDiamond(cx - 28, 146, pLight);
      drawDiamond(cx + 28, 146, pLight);
      drawDiamond(cx, 166, mixHex(acc, p, 0.35));
      drawDiamond(cx - 28, 166, pDark);
      drawDiamond(cx + 28, 166, pDark);
      break;
    }

    case "cyber_jacket": {
      // High techwear collar
      outlinedRect(ctx, cx - 44, 54, 88, 18, pDark);
      px(ctx, cx - 40, 56, 80, 4, acc);
      // Angular shoulder neon piping
      px(ctx, 26, 76, 32, 6, INK);
      px(ctx, 28, 78, 28, 2, acc);
      px(ctx, w - 58, 76, 32, 6, INK);
      px(ctx, w - 56, 78, 28, 2, acc);
      // Diagonal jacket seam & luminous core
      outlinedRect(ctx, cx - 4, 72, 8, 118, INK);
      px(ctx, cx - 1, 74, 2, 114, acc);
      outlinedRect(ctx, cx - 16, 112, 32, 32, "#0B1120");
      px(ctx, cx - 12, 116, 24, 24, sec);
      px(ctx, cx - 6, 122, 12, 12, acc);
      px(ctx, cx - 3, 125, 4, 4, "#FFFFFF");
      // Vertical trim rails
      px(ctx, cx - 42, 82, 4, 58, acc);
      px(ctx, cx + 38, 82, 4, 58, acc);
      break;
    }

    case "tshirt_blazer": {
      // Casual crew-neck tee inside open blazer
      outlinedRect(ctx, cx - 32, 62, 64, 128, sec);
      px(ctx, cx - 28, 64, 56, 6, secShade);
      // Tailored blazer lapels framing the tee
      for (let row = 0; row < 14; row++) {
        const lapelX = 32 - Math.min(10, Math.floor(row / 2));
        outlinedRect(ctx, cx - lapelX - 16, 58 + row * 8, 18, 10, pDark);
        outlinedRect(ctx, cx + lapelX - 2, 58 + row * 8, 18, 10, pDark);
        if (row < 8) {
          px(ctx, cx - lapelX - 12, 60 + row * 8, 4, 6, pLight);
          px(ctx, cx + lapelX + 8, 60 + row * 8, 4, 6, pLight);
        }
      }
      // Subtle graphic stripe across tee
      px(ctx, cx - 20, 118, 40, 6, acc);
      px(ctx, cx - 14, 128, 28, 4, mixHex(acc, sec, 0.45));
      break;
    }

    case "hoodie":
    default: {
      // Crisp drawstrings & pocket edge accent
      outlinedRect(ctx, cx - 22, 68, 6, 36, sec);
      outlinedRect(ctx, cx + 16, 68, 6, 36, sec);
      px(ctx, cx - 21, 102, 4, 4, acc);
      px(ctx, cx + 17, 102, 4, 4, acc);
      break;
    }
  }
}

function drawChestDetailOverlay(
  ctx: CanvasRenderingContext2D,
  w: number,
  _h: number,
  bp: OutfitBlueprint
) {
  const cx = Math.round(w * 0.53);
  const acc = bp.accentColor;
  const accDark = shadeHex(acc, 0.72);
  const accLight = mixHex(acc, "#FFFFFF", 0.32);

  switch (bp.chestDetail) {
    case "tie": {
      // Crisp pixel necktie with #140C1C outline & highlight
      outlinedRect(ctx, cx - 9, 60, 18, 14, acc);
      px(ctx, cx - 5, 62, 6, 4, accLight);
      outlinedRect(ctx, cx - 7, 72, 14, 54, acc);
      px(ctx, cx - 4, 74, 4, 48, accLight);
      px(ctx, cx + 2, 74, 3, 48, accDark);
      outlinedRect(ctx, cx - 10, 122, 20, 14, acc);
      outlinedRect(ctx, cx - 6, 134, 12, 8, accDark);
      break;
    }

    case "bowtie": {
      outlinedRect(ctx, cx - 26, 60, 20, 16, acc);
      outlinedRect(ctx, cx + 6, 60, 20, 16, acc);
      px(ctx, cx - 22, 62, 8, 4, accLight);
      px(ctx, cx + 12, 62, 8, 4, accLight);
      outlinedRect(ctx, cx - 8, 62, 16, 12, accDark);
      px(ctx, cx - 4, 64, 4, 4, accLight);
      break;
    }

    case "stethoscope": {
      // Draped tubing with metallic diaphragm
      outlinedRect(ctx, cx - 38, 60, 8, 44, "#1E293B");
      outlinedRect(ctx, cx + 30, 60, 8, 40, "#1E293B");
      outlinedRect(ctx, cx - 36, 100, 14, 10, "#1E293B");
      outlinedRect(ctx, cx - 30, 106, 18, 18, "#475569");
      outlinedRect(ctx, cx - 26, 110, 10, 10, "#E2E8F0");
      px(ctx, cx - 24, 112, 4, 4, "#38BDF8");
      outlinedRect(ctx, cx + 26, 96, 14, 14, "#94A3B8");
      px(ctx, cx + 30, 100, 6, 6, "#E2E8F0");
      break;
    }

    case "id_badge": {
      // Lanyard straps + crisp ID card
      px(ctx, cx - 22, 60, 4, 48, acc);
      px(ctx, cx + 18, 60, 4, 48, acc);
      px(ctx, cx - 18, 104, 36, 4, acc);
      outlinedRect(ctx, cx - 14, 110, 28, 36, "#F8FAFC");
      px(ctx, cx - 12, 112, 24, 8, acc);
      outlinedRect(ctx, cx - 10, 124, 10, 12, "#CBD5E1");
      px(ctx, cx + 2, 124, 8, 3, "#475569");
      px(ctx, cx + 2, 130, 10, 3, "#94A3B8");
      px(ctx, cx + 2, 136, 8, 3, "#94A3B8");
      break;
    }

    case "pocket_square": {
      // Crisp folded triangle peeking out of breast pocket
      outlinedRect(ctx, cx + 38, 108, 28, 14, acc);
      px(ctx, cx + 44, 102, 16, 8, acc);
      px(ctx, cx + 48, 104, 6, 4, accLight);
      outlinedRect(ctx, cx + 36, 118, 32, 8, shadeHex(bp.primaryColor, 0.72));
      break;
    }

    case "lapel_mic": {
      // Clipped condenser lapel mic on left lapel + subtle LED
      outlinedRect(ctx, cx + 16, 94, 10, 18, "#1E293B");
      px(ctx, cx + 18, 96, 6, 8, "#475569");
      px(ctx, cx + 19, 106, 4, 4, acc);
      px(ctx, cx + 20, 112, 2, 28, INK);
      break;
    }

    case "gold_chain": {
      if (bp.baseGarment !== "hoodie") {
        // Draw crisp pixel gold chain onto custom garment
        px(ctx, cx - 26, 64, 6, 16, INK);
        px(ctx, cx + 20, 64, 6, 16, INK);
        outlinedRect(ctx, cx - 22, 78, 44, 8, "#F59E0B");
        outlinedRect(ctx, cx - 10, 86, 20, 20, "#F59E0B");
        px(ctx, cx - 6, 90, 12, 12, "#FDE047");
        px(ctx, cx - 4, 92, 6, 6, "#B45309");
      }
      break;
    }

    case "none":
    default:
      break;
  }
}

function drawSleeveCuffOverlay(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  spriteKey: string,
  bp: OutfitBlueprint
) {
  const sec = bp.secondaryColor;
  const acc = bp.accentColor;

  if (bp.baseGarment === "cyber_jacket") {
    px(ctx, w * 0.24, h * 0.26, 18, 6, INK);
    px(ctx, w * 0.25, h * 0.28, 16, 2, acc);
    px(ctx, w * 0.44, h * 0.54, 22, 6, INK);
    px(ctx, w * 0.45, h * 0.56, 20, 2, acc);
  } else if (bp.baseGarment === "suit_tie" || bp.baseGarment === "tshirt_blazer") {
    if (spriteKey === "armThinking") {
      outlinedRect(ctx, w * 0.42, h * 0.28, 22, 8, sec);
    } else if (spriteKey === "armThumbsUp") {
      outlinedRect(ctx, w * 0.48, h * 0.58, 12, 22, sec);
    } else {
      outlinedRect(ctx, w * 0.46, h * 0.56, 22, 8, sec);
    }
  } else if (bp.baseGarment === "chef_uniform") {
    if (spriteKey !== "armThinking") {
      outlinedRect(ctx, w * 0.44, h * 0.58, 24, 9, mixHex(bp.primaryColor, "#FFFFFF", 0.25));
      px(ctx, w * 0.46, h * 0.62, 20, 3, acc);
    }
  } else if (bp.baseGarment === "tactical_vest") {
    if (spriteKey !== "armThinking") {
      outlinedRect(ctx, w * 0.45, h * 0.58, 22, 8, INK);
      px(ctx, w * 0.47, h * 0.60, 18, 4, acc);
    }
  }
}

/** Cached tailored outfit sprite (torso + sleeves) — zero per-frame shader overhead */
export function getTailoredOutfitSprite(
  spriteKey: string,
  src: HTMLCanvasElement | undefined,
  blueprint: OutfitBlueprint,
  isTorso: boolean
): HTMLCanvasElement | undefined {
  if (!src) return undefined;
  const key = [
    spriteKey,
    blueprint.baseGarment,
    blueprint.primaryColor,
    blueprint.secondaryColor,
    blueprint.accentColor,
    blueprint.chestDetail,
    isTorso ? "T" : "A",
    `${src.width}x${src.height}`,
  ].join("|");

  const cached = outfitCache.get(key);
  if (cached) return cached;
  if (outfitCache.size > 200) outfitCache.clear();

  const built = buildTailoredSprite(spriteKey, src, blueprint, isTorso);
  outfitCache.set(key, built);
  return built;
}

// ═══════════════════════════════════════════════════════════════════════
// PART 2: CLEAN, DEPTH-LAYERED 320×180 PIXEL-ART OFFICE RENDERER
// ═══════════════════════════════════════════════════════════════════════

const OFFICE_W = 320;
const OFFICE_H = 180;
const officeCache = new Map<string, HTMLCanvasElement>();

const BAYER_4X4 = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
];

function fillDitheredRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  colA: string,
  colB: string,
  ratio: number
) {
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const x1 = x0 + Math.floor(w);
  const y1 = y0 + Math.floor(h);
  for (let py = y0; py < y1; py++) {
    const row = BAYER_4X4[((py % 4) + 4) % 4];
    for (let pxX = x0; pxX < x1; pxX++) {
      const thresh = row[((pxX % 4) + 4) % 4] / 16;
      ctx.fillStyle = ratio > thresh ? colB : colA;
      ctx.fillRect(pxX, py, 1, 1);
    }
  }
}

function getMoodAccents(mood: RoomMood, wallHex: string, glowHex: string) {
  const wallDark = shadeHex(wallHex, 0.72);
  const wallMid = wallHex;
  const wallLight = mixHex(wallHex, "#FFFFFF", 0.08);
  const trim = shadeHex(wallHex, 0.52);
  switch (mood) {
    case "clean_clinic":
      return {
        wallDark,
        wallMid,
        wallLight: mixHex(wallHex, "#E0F2FE", 0.14),
        trim: "#0B1520",
        floorTop: shadeHex(wallHex, 0.88),
        floorDark: shadeHex(wallHex, 0.65),
        glow: glowHex,
        wood: "#64748B",
        woodDark: "#334155",
      };
    case "cozy_library":
      return {
        wallDark,
        wallMid,
        wallLight,
        trim: "#140C1C",
        floorTop: "#33201C",
        floorDark: "#1C1110",
        glow: glowHex,
        wood: "#5C3A2E",
        woodDark: "#342019",
      };
    case "modern_corporate":
      return {
        wallDark,
        wallMid,
        wallLight,
        trim: "#0B0D17",
        floorTop: shadeHex(wallHex, 0.78),
        floorDark: shadeHex(wallHex, 0.52),
        glow: glowHex,
        wood: "#3B314A",
        woodDark: "#1E1928",
      };
    case "cyber_tech":
      return {
        wallDark: shadeHex(wallHex, 0.68),
        wallMid,
        wallLight,
        trim: "#070912",
        floorTop: "#111626",
        floorDark: "#090C16",
        glow: glowHex,
        wood: "#1E293B",
        woodDark: "#0F172A",
      };
    case "creative_workshop":
      return {
        wallDark,
        wallMid,
        wallLight: mixHex(wallHex, glowHex, 0.08),
        trim: "#140C1C",
        floorTop: "#2C2029",
        floorDark: "#1A1219",
        glow: glowHex,
        wood: "#5A3D31",
        woodDark: "#33221B",
      };
    case "warm_studio":
    default:
      return {
        wallDark,
        wallMid,
        wallLight,
        trim: "#0D0817",
        floorTop: "#1D132F",
        floorDark: "#110B1E",
        glow: glowHex,
        wood: "#422A4F",
        woodDark: "#24162D",
      };
  }
}

export function getPixelOfficeBackground(
  office: OfficeBlueprint,
  primaryHex: string,
  accentHex: string
): HTMLCanvasElement {
  const key = [
    office.roomMood,
    office.wallColor,
    office.ambientGlowColor,
    office.leftWallFeature,
    office.rightWallFeature,
    office.deskLeftProp,
    office.deskDevice,
    primaryHex,
    accentHex,
  ].join("|");

  const cached = officeCache.get(key);
  if (cached) return cached;
  if (officeCache.size > 60) officeCache.clear();

  const canvas = document.createElement("canvas");
  canvas.width = OFFICE_W;
  canvas.height = OFFICE_H;
  const ctx = canvas.getContext("2d")!;
  ctx.imageSmoothingEnabled = false;

  const m = getMoodAccents(office.roomMood, office.wallColor, office.ambientGlowColor);
  const accent = accentHex || office.ambientGlowColor;

  // 1. Atmospheric Bayer-dithered wall depth gradient (16-bit retro shading)
  px(ctx, 0, 0, OFFICE_W, 134, m.wallMid);
  fillDitheredRect(ctx, 0, 0, OFFICE_W, 20, m.wallDark, m.wallMid, 0.25);
  fillDitheredRect(ctx, 0, 20, OFFICE_W, 18, m.wallDark, m.wallMid, 0.65);
  fillDitheredRect(ctx, 0, 38, OFFICE_W, 14, m.wallDark, m.wallMid, 0.9);
  px(ctx, 0, 34, OFFICE_W, 2, m.wallLight);
  // Subtle lower wainscotting panel rhythm
  fillDitheredRect(ctx, 0, 106, OFFICE_W, 28, m.wallMid, m.wallDark, 0.48);
  px(ctx, 0, 105, OFFICE_W, 2, m.wallLight);
  for (let wx = 12; wx < OFFICE_W; wx += 28) {
    px(ctx, wx, 109, 1, 20, m.trim);
    px(ctx, wx + 1, 109, 1, 20, rgbaHex(m.wallLight, 0.35));
  }

  // Molded architectural pilaster bays framing center cleanly
  for (const bx of [99, 218]) {
    px(ctx, bx, 10, 4, 124, m.trim);
    px(ctx, bx + 1, 10, 2, 124, shadeHex(m.wallMid, 0.85));
    px(ctx, bx + 3, 10, 1, 124, m.wallLight);
  }

  // Ceiling crown molding + soft dithered LED cove wash
  px(ctx, 0, 0, OFFICE_W, 9, INK);
  px(ctx, 22, 8, OFFICE_W - 44, 2, m.glow);
  fillDitheredRect(ctx, 22, 10, OFFICE_W - 44, 6, m.wallDark, mixHex(m.wallDark, m.glow, 0.42), 0.38);

  // Flanking vertical ambient rim-light LED tubes
  px(ctx, 4, 14, 3, 114, INK);
  px(ctx, 5, 16, 1, 110, primaryHex || m.glow);
  px(ctx, OFFICE_W - 7, 14, 3, 114, INK);
  px(ctx, OFFICE_W - 6, 16, 1, 110, accent);

  // Clean subtly shaded center bay behind the Gorilla so silhouette pops effortlessly
  fillDitheredRect(ctx, 105, 18, 110, 84, shadeHex(m.wallMid, 0.88), shadeHex(m.wallMid, 0.96), 0.4);
  px(ctx, 105, 18, 110, 1, m.trim);
  px(ctx, 105, 101, 110, 1, m.wallLight);

  // 2. Left & Right Profession-Specific Wall Features
  drawLeftWallFeature(ctx, office.leftWallFeature, m, primaryHex, accent);
  drawRightWallFeature(ctx, office.rightWallFeature, m, primaryHex, accent);

  // 3. Soft radial center ambient vignette
  const centerGrad = ctx.createRadialGradient(160, 96, 20, 160, 96, 118);
  centerGrad.addColorStop(0, rgbaHex(m.glow, 0.11));
  centerGrad.addColorStop(0.55, "rgba(10, 6, 18, 0.16)");
  centerGrad.addColorStop(1, "rgba(8, 4, 14, 0.46)");
  ctx.fillStyle = centerGrad;
  ctx.fillRect(0, 0, OFFICE_W, 136);

  // 4. Baseboard + crisp wood-grain plank floor
  px(ctx, 0, 130, OFFICE_W, 4, INK);
  px(ctx, 0, 134, OFFICE_W, 1, m.glow);
  for (let y = 135; y < OFFICE_H; y += 6) {
    const even = ((y - 135) / 6) % 2 === 0;
    px(ctx, 0, y, OFFICE_W, 6, even ? m.floorTop : m.floorDark);
    px(ctx, 0, y, OFFICE_W, 1, "rgba(255,255,255,0.04)");
    // Subtle vertical plank joints
    const offset = even ? 12 : 34;
    for (let jx = offset; jx < OFFICE_W; jx += 44) {
      px(ctx, jx, y, 1, 6, "rgba(0,0,0,0.28)");
    }
  }
  fillDitheredRect(ctx, 0, 135, OFFICE_W, 8, m.floorDark, shadeHex(m.floorTop, 1.12), 0.25);

  // Floor bounce glow
  const floorBounce = ctx.createRadialGradient(160, 162, 12, 160, 162, 120);
  floorBounce.addColorStop(0, rgbaHex(m.glow, 0.24));
  floorBounce.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = floorBounce;
  ctx.fillRect(0, 122, OFFICE_W, 58);

  // 5. Flanking Desk Side Counters (keeps center Gorilla desk clean)
  drawDeskSideLeft(ctx, office.deskLeftProp, m, accent);
  drawDeskSideRight(ctx, office.deskDevice, m, primaryHex, accent);

  officeCache.set(key, canvas);
  return canvas;
}

type MoodPalette = ReturnType<typeof getMoodAccents>;

function drawLeftWallFeature(
  ctx: CanvasRenderingContext2D,
  feature: LeftWallFeature,
  m: MoodPalette,
  primary: string,
  accent: string
) {
  switch (feature) {
    case "window_cityscape": {
      const x = 14,
        y = 20,
        w = 80,
        h = 66;
      outlinedRect(ctx, x - 2, y - 2, w + 4, h + 4, m.woodDark);
      const sky = ["#100921", "#1B1136", "#27174F", "#3A2066"];
      sky.forEach((c, i) => px(ctx, x, y + i * 16, w, 17, c));
      fillDitheredRect(ctx, x, y + 12, w, 8, sky[0], sky[1], 0.5);
      fillDitheredRect(ctx, x, y + 28, w, 8, sky[1], sky[2], 0.5);
      fillDitheredRect(ctx, x, y + 44, w, 8, sky[2], sky[3], 0.5);
      // Subtle pixel stars + crescent moon
      px(ctx, x + 12, y + 7, 1, 1, "#E9D5FF");
      px(ctx, x + 28, y + 11, 1, 1, "#FDE68A");
      px(ctx, x + 46, y + 6, 1, 1, "#E9D5FF");
      px(ctx, x + 60, y + 8, 8, 8, "#FDE68A");
      px(ctx, x + 62, y + 8, 6, 7, sky[0]);
      // Distant skyline silhouettes
      const towers = [
        [0, 30, 14],
        [14, 22, 12],
        [26, 38, 16],
        [42, 26, 14],
        [56, 34, 12],
        [68, 24, 12],
      ];
      for (const [ox, th, tw] of towers) {
        px(ctx, x + ox, y + h - th, tw, th, "#0D0819");
        for (let wy = y + h - th + 4; wy < y + h - 4; wy += 6) {
          if ((ox + wy) % 3 === 0) px(ctx, x + ox + 3, wy, 2, 3, accent);
          if ((ox + wy) % 4 === 0) px(ctx, x + ox + tw - 5, wy, 2, 3, "#C4B5FD");
        }
      }
      // Subtle diagonal glass reflection sheen
      for (let ry = 0; ry < h; ry += 2) {
        const rx = x + 6 + Math.floor(ry * 0.45);
        if (rx < x + w - 4) {
          px(ctx, rx, y + ry, 2, 2, "rgba(255,255,255,0.08)");
          px(ctx, rx + 5, y + ry, 1, 2, "rgba(255,255,255,0.05)");
        }
      }
      // Mullions & sill
      px(ctx, x + 39, y, 2, h, m.woodDark);
      px(ctx, x, y + 34, w, 2, m.woodDark);
      outlinedRect(ctx, x - 4, y + h + 1, w + 8, 5, m.wood);
      break;
    }

    case "bookshelf": {
      const x = 16,
        y = 18,
        w = 74,
        h = 98;
      outlinedRect(ctx, x, y, w, h, m.woodDark);
      const spines = ["#7C3AED", "#D97706", "#059669", "#DC2626", "#2563EB", "#EC4899"];
      for (let shelf = 0; shelf < 3; shelf++) {
        const sy = y + 26 + shelf * 28;
        outlinedRect(ctx, x + 2, sy, w - 4, 4, m.wood);
        for (let k = 0; k < 8; k++) {
          const bh = 14 + ((k + shelf) % 3) * 3;
          outlinedRect(
            ctx,
            x + 5 + k * 8,
            sy - bh,
            7,
            bh,
            spines[(k + shelf * 2) % spines.length]
          );
          px(ctx, x + 7 + k * 8, sy - bh + 3, 3, 1, "rgba(255,255,255,0.45)");
        }
      }
      // Top decorative pixel globe
      outlinedRect(ctx, x + 30, y + 6, 12, 12, "#38BDF8");
      px(ctx, x + 34, y + 18, 4, 6, m.wood);
      break;
    }

    case "whiteboard_charts": {
      const x = 14,
        y = 22,
        w = 80,
        h = 56;
      outlinedRect(ctx, x, y, w, h, "#F1F5F9");
      px(ctx, x + 2, y + 2, w - 4, h - 4, "#FFFFFF");
      // Trend chart line
      px(ctx, x + 8, y + 40, 38, 1, "#94A3B8");
      px(ctx, x + 8, y + 14, 1, 27, "#94A3B8");
      const pts = [36, 30, 32, 24, 26, 18];
      pts.forEach((py, idx) => {
        px(ctx, x + 11 + idx * 6, y + py, 5, 3, "#22C55E");
      });
      // Pie widget
      outlinedRect(ctx, x + 52, y + 14, 18, 18, primary);
      px(ctx, x + 61, y + 15, 8, 8, accent);
      // Sticky notes along bottom
      outlinedRect(ctx, x + 50, y + 36, 10, 10, "#FDE047");
      outlinedRect(ctx, x + 62, y + 36, 10, 10, "#FDA4AF");
      // Marker tray
      outlinedRect(ctx, x + 12, y + h - 1, 56, 4, "#475569");
      break;
    }

    case "diploma_frames": {
      // Two crisp framed diplomas with gold seals
      const frames = [
        [18, 22, 34, 42],
        [58, 28, 34, 42],
      ];
      for (const [fx, fy, fw, fh] of frames) {
        outlinedRect(ctx, fx, fy, fw, fh, m.wood);
        outlinedRect(ctx, fx + 3, fy + 3, fw - 6, fh - 6, "#F8FAFC");
        px(ctx, fx + 7, fy + 9, fw - 14, 2, "#334155");
        px(ctx, fx + 9, fy + 15, fw - 18, 2, "#64748B");
        px(ctx, fx + 7, fy + 21, fw - 14, 2, "#94A3B8");
        px(ctx, fx + fw - 13, fy + fh - 13, 6, 6, "#F59E0B");
        px(ctx, fx + fw - 11, fy + fh - 15, 2, 2, "#EF4444");
      }
      // Subtle warm wall sconce below
      outlinedRect(ctx, 48, 80, 12, 10, "#1E1928");
      px(ctx, 50, 82, 8, 6, accent);
      break;
    }

    case "acoustic_panels": {
      // Clean geometric acoustic studio foam tiles
      for (let row = 0; row < 3; row++) {
        for (let col = 0; col < 3; col++) {
          const pxX = 16 + col * 24;
          const pxY = 22 + row * 24;
          const tint = (row + col) % 2 === 0 ? shadeHex(m.wallMid, 1.32) : shadeHex(m.wallMid, 0.8);
          outlinedRect(ctx, pxX, pxY, 20, 20, tint);
          px(ctx, pxX + 4, pxY + 4, 12, 2, (row + col) % 2 === 0 ? m.glow : m.wallLight);
          px(ctx, pxX + 4, pxY + 10, 12, 2, m.trim);
        }
      }
      // Compact studio speaker mounted below
      outlinedRect(ctx, 20, 98, 24, 30, "#1A1228");
      outlinedRect(ctx, 26, 103, 12, 8, primary);
      outlinedRect(ctx, 25, 113, 14, 12, accent);
      px(ctx, 29, 117, 6, 4, INK);
      break;
    }

    case "server_rack": {
      outlinedRect(ctx, 18, 18, 52, 110, "#0F172A");
      for (let ry = 24; ry < 118; ry += 14) {
        outlinedRect(ctx, 22, ry, 44, 10, "#1E293B");
        px(ctx, 25, ry + 4, 18, 2, "#475569");
        px(ctx, 50, ry + 3, 3, 3, "#22C55E");
        px(ctx, 56, ry + 3, 3, 3, accent);
      }
      // Clean cable conduit on side
      px(ctx, 72, 22, 4, 106, "#1E293B");
      px(ctx, 73, 24, 2, 102, primary);
      break;
    }
  }
}

function drawRightWallFeature(
  ctx: CanvasRenderingContext2D,
  feature: RightWallFeature,
  m: MoodPalette,
  primary: string,
  accent: string
) {
  switch (feature) {
    case "wall_monitor_graphs": {
      const x = 228,
        y = 22,
        w = 78,
        h = 54;
      outlinedRect(ctx, x, y, w, h, "#0B1120");
      px(ctx, x + 2, y + 2, w - 4, 6, "#1E293B");
      px(ctx, x + 5, y + 4, 3, 2, "#EF4444");
      px(ctx, x + 10, y + 4, 3, 2, "#F59E0B");
      px(ctx, x + 15, y + 4, 3, 2, "#22C55E");
      // Candlestick bars
      const heights = [12, 18, 10, 22, 28, 19, 30];
      heights.forEach((bh, i) => {
        const up = i % 3 !== 2;
        const col = up ? "#22C55E" : "#EF4444";
        px(ctx, x + 9 + i * 9, y + h - 8 - bh, 5, bh, col);
        px(ctx, x + 11 + i * 9, y + h - 11 - bh, 1, bh + 6, up ? "#86EFAC" : "#FCA5A5");
      });
      // Wall ticker tape beneath
      outlinedRect(ctx, x, y + h + 6, w, 10, "#090612");
      px(ctx, x + 4, y + h + 10, 18, 2, "#22C55E");
      px(ctx, x + 28, y + h + 10, 14, 2, "#EF4444");
      px(ctx, x + 48, y + h + 10, 24, 2, accent);
      break;
    }

    case "ring_light_camera": {
      // Soft radial glow behind ring light
      const g = ctx.createRadialGradient(268, 52, 6, 268, 52, 34);
      g.addColorStop(0, rgbaHex(accent, 0.34));
      g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = g;
      ctx.fillRect(230, 14, 76, 76);
      // Tripod stand
      px(ctx, 267, 68, 3, 62, INK);
      px(ctx, 256, 122, 25, 3, "#1E293B");
      // Crisp pixel ring light
      outlinedRect(ctx, 250, 34, 36, 36, accent);
      outlinedRect(ctx, 255, 39, 26, 26, "#FEF3C7");
      outlinedRect(ctx, 259, 43, 18, 18, m.wallMid);
      // Mini shelf camera beside it
      outlinedRect(ctx, 232, 92, 24, 14, "#1E293B");
      outlinedRect(ctx, 238, 95, 10, 8, "#38BDF8");
      px(ctx, 250, 90, 4, 3, "#EF4444");
      break;
    }

    case "neon_sign": {
      outlinedRect(ctx, 228, 24, 76, 46, "#0B0714");
      const g = ctx.createRadialGradient(266, 47, 4, 266, 47, 44);
      g.addColorStop(0, rgbaHex(accent, 0.28));
      g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = g;
      ctx.fillRect(220, 16, 92, 62);
      // Clean pixel crown / bolt neon emblem
      px(ctx, 232, 28, 68, 2, primary);
      px(ctx, 232, 64, 68, 2, accent);
      px(ctx, 232, 28, 2, 38, primary);
      px(ctx, 298, 28, 2, 38, accent);
      // Glowing pixel bolt + bars
      px(ctx, 244, 38, 6, 16, accent);
      px(ctx, 250, 44, 6, 4, accent);
      px(ctx, 256, 38, 6, 16, accent);
      px(ctx, 268, 38, 22, 4, primary);
      px(ctx, 268, 46, 18, 4, "#38BDF8");
      px(ctx, 268, 54, 14, 4, accent);
      break;
    }

    case "anatomical_poster": {
      outlinedRect(ctx, 236, 18, 64, 86, "#0B1520");
      outlinedRect(ctx, 239, 21, 58, 80, "#173245");
      // Stylized clean silhouette diagram
      outlinedRect(ctx, 262, 28, 12, 12, "#E2E8F0");
      outlinedRect(ctx, 254, 42, 28, 34, "#38BDF8");
      outlinedRect(ctx, 263, 49, 10, 10, "#EF4444");
      px(ctx, 258, 78, 8, 16, "#94A3B8");
      px(ctx, 270, 78, 8, 16, "#94A3B8");
      // Header bar
      px(ctx, 244, 24, 24, 2, "#F8FAFC");
      break;
    }

    case "hanging_plants": {
      // Wood floating shelf
      outlinedRect(ctx, 230, 38, 74, 6, m.wood);
      // Three cozy terracotta / ceramic pots + cascading pixel vines
      const pots = [
        [236, 24, 16, "#B45309", 26],
        [258, 26, 14, "#F8FAFC", 16],
        [280, 22, 18, "#C2410C", 32],
      ] as const;
      for (const [pxX, py, size, potCol, vineLen] of pots) {
        outlinedRect(ctx, pxX, py, size, 14, potCol);
        px(ctx, pxX + 2, py - 8, size - 4, 8, "#10B981");
        px(ctx, pxX + 4, py - 12, size - 8, 6, "#34D399");
        // Cascading vine leaves
        px(ctx, pxX + 3, 44, 3, vineLen, "#059669");
        px(ctx, pxX + size - 6, 44, 3, Math.round(vineLen * 0.72), "#10B981");
      }
      break;
    }

    case "pegboard_tools": {
      outlinedRect(ctx, 228, 20, 76, 72, shadeHex(m.wood, 0.92));
      // Peg holes
      for (let hy = 26; hy < 86; hy += 8) {
        for (let hx = 234; hx < 298; hx += 8) {
          px(ctx, hx, hy, 2, 2, m.trim);
        }
      }
      // Crisp tools: T-square ruler, wrench/knife, brush, calipers
      outlinedRect(ctx, 236, 30, 6, 42, "#FDE68A");
      outlinedRect(ctx, 232, 30, 14, 5, "#F59E0B");
      outlinedRect(ctx, 254, 34, 6, 34, "#CBD5E1");
      outlinedRect(ctx, 252, 28, 10, 8, "#94A3B8");
      outlinedRect(ctx, 270, 32, 6, 30, accent);
      px(ctx, 271, 62, 4, 12, "#F8FAFC");
      outlinedRect(ctx, 284, 34, 10, 18, primary);
      break;
    }
  }
}

function drawDeskSideLeft(
  ctx: CanvasRenderingContext2D,
  prop: DeskLeftProp,
  m: MoodPalette,
  accent: string
) {
  // Subtle wood/slate side ledge framing left edge
  outlinedRect(ctx, 6, 134, 58, 10, m.wood);
  px(ctx, 8, 136, 54, 2, mixHex(m.wood, "#FFFFFF", 0.2));
  px(ctx, 10, 144, 50, 34, m.woodDark);

  const x = 22,
    y = 114;
  switch (prop) {
    case "coffee_mug":
      outlinedRect(ctx, x + 2, y + 6, 14, 14, accent);
      outlinedRect(ctx, x + 15, y + 9, 5, 8, accent);
      px(ctx, x + 5, y + 8, 2, 10, "rgba(255,255,255,0.3)");
      break;
    case "microscope":
      outlinedRect(ctx, x + 4, y + 16, 16, 4, "#334155");
      outlinedRect(ctx, x + 14, y + 4, 4, 14, "#CBD5E1");
      outlinedRect(ctx, x + 6, y, 8, 12, "#E2E8F0");
      px(ctx, x + 4, y + 10, 12, 3, "#38BDF8");
      break;
    case "stacked_books":
      outlinedRect(ctx, x, y + 13, 24, 7, "#7C3AED");
      outlinedRect(ctx, x + 2, y + 6, 20, 7, accent);
      outlinedRect(ctx, x + 4, y, 16, 6, "#38BDF8");
      break;
    case "podcast_mic":
      outlinedRect(ctx, x + 6, y + 16, 12, 4, "#334155");
      px(ctx, x + 11, y + 8, 2, 9, "#94A3B8");
      outlinedRect(ctx, x + 7, y - 2, 10, 12, "#1E293B");
      px(ctx, x + 9, y, 6, 6, accent);
      break;
    case "mini_plant":
      outlinedRect(ctx, x + 4, y + 10, 14, 10, "#B45309");
      outlinedRect(ctx, x + 2, y + 8, 18, 4, "#D97706");
      outlinedRect(ctx, x + 2, y, 8, 9, "#10B981");
      outlinedRect(ctx, x + 10, y - 3, 10, 12, "#059669");
      break;
    case "calculator_ledger":
      outlinedRect(ctx, x, y + 4, 22, 16, "#1E293B");
      outlinedRect(ctx, x + 3, y + 7, 16, 5, "#86EFAC");
      for (let r = 0; r < 2; r++) {
        for (let c = 0; c < 4; c++) {
          px(ctx, x + 3 + c * 4, y + 14 + r * 3, 3, 2, c === 3 ? accent : "#CBD5E1");
        }
      }
      break;
  }
}

function drawDeskSideRight(
  ctx: CanvasRenderingContext2D,
  device: DeskDevice,
  m: MoodPalette,
  primary: string,
  accent: string
) {
  // Subtle wood/slate side ledge framing right edge
  outlinedRect(ctx, OFFICE_W - 64, 134, 58, 10, m.wood);
  px(ctx, OFFICE_W - 62, 136, 54, 2, mixHex(m.wood, "#FFFFFF", 0.2));
  px(ctx, OFFICE_W - 60, 144, 50, 34, m.woodDark);

  const x = OFFICE_W - 52,
    y = 108;
  switch (device) {
    case "dual_monitors":
      outlinedRect(ctx, x, y + 2, 22, 18, "#0F172A");
      px(ctx, x + 2, y + 4, 18, 14, "#1E293B");
      px(ctx, x + 4, y + 7, 10, 2, accent);
      px(ctx, x + 4, y + 11, 14, 2, "#38BDF8");
      outlinedRect(ctx, x + 24, y + 2, 22, 18, "#0F172A");
      px(ctx, x + 26, y + 4, 18, 14, "#1E293B");
      px(ctx, x + 28, y + 7, 12, 2, "#22C55E");
      px(ctx, x + 28, y + 11, 10, 2, primary);
      px(ctx, x + 20, y + 20, 6, 6, "#475569");
      break;
    case "trading_terminal":
      outlinedRect(ctx, x + 2, y, 42, 22, "#0B1120");
      px(ctx, x + 5, y + 14, 5, 5, "#EF4444");
      px(ctx, x + 12, y + 10, 5, 9, "#22C55E");
      px(ctx, x + 19, y + 12, 5, 7, "#22C55E");
      px(ctx, x + 26, y + 6, 5, 13, "#22C55E");
      px(ctx, x + 33, y + 4, 5, 15, "#4ADE80");
      px(ctx, x + 20, y + 22, 6, 4, "#334155");
      break;
    case "drawing_tablet":
      outlinedRect(ctx, x + 4, y + 12, 36, 14, "#1E293B");
      px(ctx, x + 7, y + 14, 30, 10, "#38BDF8");
      px(ctx, x + 10, y + 17, 12, 4, accent);
      px(ctx, x + 34, y + 8, 2, 12, "#F8FAFC");
      break;
    case "medical_monitor":
      outlinedRect(ctx, x + 4, y + 2, 38, 20, "#0F172A");
      px(ctx, x + 6, y + 4, 34, 16, "#062A30");
      px(ctx, x + 8, y + 12, 8, 2, "#22C55E");
      px(ctx, x + 16, y + 6, 2, 10, "#4ADE80");
      px(ctx, x + 18, y + 12, 10, 2, "#22C55E");
      px(ctx, x + 28, y + 8, 2, 8, "#38BDF8");
      px(ctx, x + 30, y + 12, 8, 2, "#22C55E");
      px(ctx, x + 20, y + 22, 6, 4, "#64748B");
      break;
    case "open_manuscript":
      outlinedRect(ctx, x + 4, y + 12, 38, 14, m.wood);
      outlinedRect(ctx, x + 6, y + 10, 16, 14, "#FEF3C7");
      outlinedRect(ctx, x + 24, y + 10, 16, 14, "#FDE68A");
      px(ctx, x + 9, y + 14, 10, 2, "#64748B");
      px(ctx, x + 9, y + 18, 8, 2, "#94A3B8");
      px(ctx, x + 27, y + 14, 10, 2, "#64748B");
      break;
    case "purple_laptop":
    default:
      outlinedRect(ctx, x + 6, y + 8, 34, 18, primary || "#5B21B6");
      px(ctx, x + 9, y + 11, 28, 12, "#1E1B4B");
      px(ctx, x + 21, y + 15, 4, 4, accent);
      break;
  }
}

/**
 * Live subtle 60fps micro-animations rendered at exact 320×180→960×540 (3× pixel scale).
 */
export function drawAnimatedOfficeDetails(
  ctx: CanvasRenderingContext2D,
  office: OfficeBlueprint,
  accentHex: string,
  now: number,
  stageScale = 3
) {
  const s = stageScale;
  const accent = accentHex || office.ambientGlowColor;

  if (office.leftWallFeature === "server_rack") {
    const blink = Math.floor(now / 360) % 2;
    const row = Math.floor(now / 850) % 6;
    ctx.fillStyle = blink === 0 ? "#22C55E" : accent;
    ctx.fillRect(50 * s, (27 + row * 14) * s, 3 * s, 3 * s);
  }
  if (office.leftWallFeature === "window_cityscape") {
    const twinkle = Math.floor(now / 650) % 3;
    ctx.fillStyle = twinkle === 0 ? "#FEF3C7" : "rgba(254, 243, 199, 0.35)";
    ctx.fillRect(28 * s, 28 * s, 2 * s, 2 * s);
    ctx.fillStyle = twinkle === 1 ? "#FFFFFF" : "rgba(255, 255, 255, 0.3)";
    ctx.fillRect(54 * s, 32 * s, 1 * s, 1 * s);
  }
  if (office.rightWallFeature === "wall_monitor_graphs") {
    const barH = 10 + Math.round((Math.sin(now * 0.0045) * 0.5 + 0.5) * 16);
    ctx.fillStyle = "#4ADE80";
    ctx.fillRect((228 + 63) * s, (22 + 54 - 8 - barH) * s, 5 * s, barH * s);
  }
  if (office.rightWallFeature === "ring_light_camera" || office.rightWallFeature === "neon_sign") {
    const pulse = 0.05 + 0.05 * Math.sin(now * 0.004);
    ctx.fillStyle = rgbaHex(accent, pulse);
    if (office.rightWallFeature === "ring_light_camera") {
      ctx.fillRect(250 * s, 34 * s, 36 * s, 36 * s);
    } else {
      ctx.fillRect(232 * s, 28 * s, 68 * s, 38 * s);
    }
  }
  if (office.deskLeftProp === "coffee_mug") {
    const rise = Math.floor(now / 260) % 4;
    ctx.fillStyle = "rgba(255,255,255,0.28)";
    ctx.fillRect(28 * s, (116 - rise * 2) * s, 1 * s, 2 * s);
    ctx.fillRect(32 * s, (115 - ((rise + 2) % 4) * 2) * s, 1 * s, 2 * s);
  }
}
