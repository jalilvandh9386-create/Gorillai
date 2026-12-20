import type {
  AccessorySlot,
  AccessoryTransform,
  AgentProfile,
  CustomAccessory,
} from "../types/workspace";

export interface BuiltInAccessory {
  id: string;
  name: string;
  slot: AccessorySlot;
  source: "sheet" | "matrix";
  sheetKey?: "headphones" | "sunglasses";
  palette?: Record<string, string>;
  pixels?: string[];
  defaultOffset: AccessoryTransform;
}

/**
 * 12 built-in crisp 16-bit pixel accessories covering Head/Face, Neck/Chest, and Desk Props.
 * Head & Face offsets are relative to the tilted `headBlank` origin.
 * Neck offsets are relative to the breathing `torsoHoodie` origin.
 * Desk offsets are relative to the `deskAndLaptop` origin.
 */
export const BUILT_IN_ACCESSORIES: BuiltInAccessory[] = [
  // ── Head / Face Slot ──────────────────────────────────────────────
  {
    id: "headphones",
    name: "Purple-Gold Headphones",
    slot: "head",
    source: "sheet",
    sheetKey: "headphones",
    defaultOffset: { x: -16, y: -10, scale: 0.98 },
  },
  {
    id: "sunglasses",
    name: "Black Pixel Sunglasses",
    slot: "face",
    source: "sheet",
    sheetKey: "sunglasses",
    defaultOffset: { x: 25, y: 43, scale: 0.84 },
  },
  {
    id: "crown",
    name: "Golden Pixel Crown",
    slot: "head",
    source: "matrix",
    defaultOffset: { x: 32, y: -38, scale: 3.1 },
    palette: {
      k: "#140C1C",
      g: "#F59E0B",
      y: "#FDE047",
      o: "#B45309",
      r: "#EF4444",
      c: "#38BDF8",
    },
    pixels: [
      "........................",
      "........................",
      "........................",
      "...........kk...........",
      "..........kyyk..........",
      "...kk.....kyyk.....kk...",
      "..kyyk...kgyygk...kyyk..",
      "..kgyk...kgyygk...kygk..",
      "..kgyyk.kgyggygk.kyygk..",
      "..kggyykgyggggygkyyggk..",
      "..kggggggygrrgyggggggk..",
      "..kgggggggrrrggggggggk..",
      "..kgoooogggcggggoooogk..",
      "..kgyyyygyyyyyygyyyygk..",
      "..kggggggggggggggggggk..",
      "..kgooooooocoooooooogk..",
      "..kggogggogggogggogggk..",
      "...kkkkkkkkkkkkkkkkkk...",
      "........................",
      "........................",
      "........................",
      "........................",
      "........................",
      "........................",
    ],
  },
  {
    id: "chefHat",
    name: "Chef Toque Hat",
    slot: "head",
    source: "matrix",
    defaultOffset: { x: 18, y: -56, scale: 4.1 },
    palette: {
      k: "#140C1C",
      w: "#F8FAFC",
      l: "#E2E8F0",
      s: "#CBD5E1",
      a: "#F59E0B",
    },
    pixels: [
      "........................",
      "........kkkkkkkk........",
      "......kkwwwwwwwwkk......",
      "....kkwwwwwwwwwwwwkk....",
      "...kwwwwwwwllwwwwwwwk...",
      "..kwwwlwwwwllwwwwlwwwk..",
      "..kwwwlwwwwllwwwwlwwwk..",
      ".kwwwwlwwwwllwwwwlwwwwk.",
      ".kwwwwlwwwwllwwwwlwwwwk.",
      ".kwwwwwlwwwllwwwlwwwwwk.",
      ".kwwlwwlwwwllwwwlwwlwwk.",
      "..kslwwlwwwsswwwlwwlsk..",
      "..kssllssssssssssllssk..",
      "...kksssssssssssssskk...",
      "....kwwwwwwwwwwwwwwk....",
      "....kwwwwwwllwwwwwwk....",
      "....kwwwwwwllwwwwwwk....",
      "....kllllllllllllllk....",
      "....kaaaaaaaaaaaaaak....",
      "....kkkkkkkkkkkkkkkk....",
      "........................",
      "........................",
      "........................",
      "........................",
    ],
  },
  {
    id: "vrVisor",
    name: "Neon VR Visor",
    slot: "face",
    source: "matrix",
    defaultOffset: { x: 24, y: 26, scale: 3.9 },
    palette: {
      k: "#140C1C",
      d: "#1E1B4B",
      s: "#312E81",
      c: "#22D3EE",
      g: "#A855F7",
      w: "#E0F2FE",
    },
    pixels: [
      "........................",
      "........................",
      "........................",
      "........................",
      "........................",
      "........................",
      "........................",
      "...kkkkkkkkkkkkkkkkkk...",
      "..kddddddddddddddddddk..",
      ".kdssggggggggggggggssdk.",
      ".kdsgccccccccccccccgsdk.",
      "kkdsgcwwccccccccwccgsdkk",
      "kkdsgccwwccccccwwccgsdkk",
      ".kdsgccccccccccccccgsdk.",
      ".kdssggggggkkggggggssdk.",
      "..kdddddddssssdddddddk..",
      "...kkkkkkk....kkkkkkk...",
      "........................",
      "........................",
      "........................",
      "........................",
      "........................",
      "........................",
      "........................",
    ],
  },
  {
    id: "readingGlasses",
    name: "Smart Reading Glasses",
    slot: "face",
    source: "matrix",
    defaultOffset: { x: 28, y: 28, scale: 3.5 },
    palette: {
      k: "#140C1C",
      f: "#F59E0B",
      g: "#BAE6FD",
      w: "#F0F9FF",
      t: "#7DD3FC",
    },
    pixels: [
      "........................",
      "........................",
      "........................",
      "........................",
      "........................",
      "........................",
      "........................",
      "........................",
      "..kkkkkkkk....kkkkkkkk..",
      ".kffffffffk..kffffffffk.",
      "kkfwwgggttfkffkgwwggttfk",
      ".kfwggggggfkkfkgwggggtfk",
      ".kfgggtgggf..kfgggtggtfk",
      ".kfggttttgk..kfgttttgtfk",
      ".kffffffffk..kffffffffk.",
      "..kkkkkkkk....kkkkkkkk..",
      "........................",
      "........................",
      "........................",
      "........................",
      "........................",
      "........................",
      "........................",
      "........................",
    ],
  },

  // ── Neck / Chest Slot ─────────────────────────────────────────────
  {
    id: "goldChain",
    name: "Gold 'G' Chain",
    slot: "neck",
    source: "matrix",
    defaultOffset: { x: 64, y: 34, scale: 3.8 },
    palette: {
      k: "#140C1C",
      y: "#FDE047",
      g: "#F59E0B",
      o: "#B45309",
    },
    pixels: [
      "........................",
      "...kk..............kk...",
      "...kyk............kyk...",
      "....kgk..........kgk....",
      "....kgyk........kygk....",
      ".....kgok......kogk.....",
      "......kgyk....kygk......",
      ".......kgok..kogk.......",
      "........kgykkgyk........",
      ".........kggggk.........",
      "........kkgyygkk........",
      ".......kgyyyyyygk.......",
      ".......kgyokkoygk.......",
      ".......kgyk..kkkk.......",
      ".......kgyk.kyyyk.......",
      ".......kgyk..kgyk.......",
      ".......kgyokkkgyk.......",
      ".......kgyyyyyygk.......",
      "........kgoooogk........",
      ".........kkkkkk.........",
      "........................",
      "........................",
      "........................",
      "........................",
    ],
  },
  {
    id: "redTie",
    name: "Red Executive Tie",
    slot: "neck",
    source: "matrix",
    defaultOffset: { x: 68, y: 40, scale: 3.6 },
    palette: {
      k: "#140C1C",
      w: "#F8FAFC",
      r: "#EF4444",
      d: "#991B1B",
      h: "#FCA5A5",
    },
    pixels: [
      "....kkkkk......kkkkk....",
      "...kwwwwwkkkkkkwwwwwk...",
      "....kwwwwkrrrrkwwwwk....",
      ".....kwwkkrhrrkkwwk.....",
      "......kk.krrrrk.kk......",
      "..........kddk..........",
      ".........krrhrk.........",
      ".........krrrrk.........",
      ".........krrrrk.........",
      "........krrhrrdk........",
      "........krrrrrdk........",
      "........krrrrrdk........",
      ".......krrhrrrddk.......",
      ".......krrrrrrddk.......",
      ".......krrrrrrddk.......",
      ".......krrrrrrddk.......",
      "......krrhrdrrrddk......",
      "......krrrrrrrrddk......",
      ".......krrrrrrddk.......",
      "........krrrrddk........",
      ".........krrddk.........",
      "..........kddk..........",
      "...........kk...........",
      "........................",
    ],
  },
  {
    id: "stethoscope",
    name: "Medical Stethoscope",
    slot: "neck",
    source: "matrix",
    defaultOffset: { x: 58, y: 36, scale: 4.1 },
    palette: {
      k: "#140C1C",
      t: "#1E293B",
      s: "#94A3B8",
      w: "#E2E8F0",
      b: "#38BDF8",
    },
    pixels: [
      "....kk............kk....",
      "...ksskk........kkssk...",
      "...kttkk........kkttk...",
      "...kttk..........kttk...",
      "...kttk..........kttk...",
      "...kttk..........kttk...",
      "...kttk..........kttk...",
      "....kttk........kttk....",
      "....kttk........kttk....",
      ".....kttk......kttk.....",
      ".....ktttk....ktttk.....",
      "......ktttkkkktttk......",
      ".......kttttttttk.......",
      "........kkttttkk........",
      "..........kttk..........",
      "..........kttk..........",
      ".........kksskk.........",
      "........kswwwwsk........",
      "........kswbbwsk........",
      "........kswbbwsk........",
      "........kswwwwsk........",
      ".........kksskk.........",
      "...........kk...........",
      "........................",
    ],
  },

  // ── Desk Prop Slot ────────────────────────────────────────────────
  {
    id: "coffeeMug",
    name: "Purple 'G' Coffee Mug",
    slot: "desk",
    source: "matrix",
    defaultOffset: { x: 24, y: 24, scale: 2.2 },
    palette: {
      k: "#140C1C",
      p: "#7C3AED",
      d: "#4C1D95",
      l: "#A78BFA",
      g: "#F59E0B",
      s: "#E2E8F0",
    },
    pixels: [
      "........................",
      ".......s....s...........",
      "......s....s............",
      ".......s....s...........",
      "........s....s..........",
      "........................",
      "...kkkkkkkkkkkkkk.......",
      "..kllllllllllllllk......",
      "..kppppppppppppppkkkk...",
      "..kplppppggpppppdkpppk..",
      "..kplpppg..gppppdk..pk..",
      "..kplpppgpppppppdk..pk..",
      "..kplpppg.ggppppdk..pk..",
      "..kplpppg..gppppdk..pk..",
      "..kplppppggpppppdkpppk..",
      "..kplpppppppppppdkkkk...",
      "..kplpppppppppppdk......",
      "..kplpppppppppppdk......",
      "..kppddddddddddppk......",
      "...kkkkkkkkkkkkkk.......",
      "........................",
      "........................",
      "........................",
      "........................",
    ],
  },
  {
    id: "podcastMic",
    name: "Podcast Boom Mic",
    slot: "desk",
    source: "matrix",
    defaultOffset: { x: 96, y: 4, scale: 2.6 },
    palette: {
      k: "#140C1C",
      d: "#1E293B",
      m: "#475569",
      s: "#94A3B8",
      a: "#F59E0B",
    },
    pixels: [
      "........................",
      ".........kkkkk..........",
      "........ksmmmskk........",
      ".......ksmsamsmsk.......",
      ".......ksmmmsmmmk.......",
      ".......ksmsamsmsk.......",
      ".......ksmmmsmmmk.......",
      ".......kddddddddk.......",
      ".......kddddddddk.......",
      "......kkdmmmmmmmdkk.....",
      "......k.kddddddddk.k....",
      "......kk.kkkkkkkk.kk....",
      ".......k...kddk...k.....",
      "........kkkkaakkkk......",
      "...........kddk.........",
      "...........kddk.........",
      "...........kddk.........",
      "...........kddk.........",
      "...........kddk.........",
      "........kkkmmmmkkk......",
      ".......kmmmmmmmmmmk.....",
      ".......kddddddddddk.....",
      "........kkkkkkkkkk......",
      "........................",
    ],
  },
  {
    id: "miniCompanion",
    name: "Pixel Cat Companion",
    slot: "desk",
    source: "matrix",
    defaultOffset: { x: 256, y: 20, scale: 2.4 },
    palette: {
      k: "#140C1C",
      o: "#F59E0B",
      l: "#FDE68A",
      p: "#F472B6",
      w: "#F8FAFC",
      d: "#B45309",
    },
    pixels: [
      "........................",
      "........................",
      "........................",
      ".....kk........kk.......",
      "....kpok......kopk......",
      "....koolkkkkkklook......",
      "....kooooooooooook......",
      "....kookkoookkookk......",
      "....kooowkoowkoook......",
      "....koolooppoolook......",
      ".....kollollllolk.......",
      "......kkoooooookk.......",
      ".....koollllllook.......",
      "....koollllllllook..kk..",
      "....kooollllllooook.kok.",
      "....kooooooooooooookkok.",
      "....kddoooooooooodokkok.",
      "....kddooloolloodookkok.",
      ".....kdoooooooooodookk..",
      ".....kklkkllllkklkk.....",
      "......kkk......kkk......",
      "........................",
      "........................",
      "........................",
    ],
  },
];

const matrixCache = new Map<string, HTMLCanvasElement>();

/** Renders any 24×24 (or NxM) pixel matrix onto a cached crisp offscreen canvas */
export function renderPixelMatrixToCanvas(
  cacheKey: string,
  pixels: string[],
  palette: Record<string, string>,
  width = 24,
  height = 24
): HTMLCanvasElement {
  const existing = matrixCache.get(cacheKey);
  if (existing) return existing;
  if (matrixCache.size > 120) matrixCache.clear();

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d")!;
  ctx.imageSmoothingEnabled = false;

  for (let y = 0; y < Math.min(height, pixels.length); y++) {
    const row = pixels[y] ?? "";
    for (let x = 0; x < Math.min(width, row.length); x++) {
      const ch = row[x];
      if (!ch || ch === ".") continue;
      const color = palette[ch];
      if (!color) continue;
      ctx.fillStyle = color;
      ctx.fillRect(x, y, 1, 1);
    }
  }

  matrixCache.set(cacheKey, canvas);
  return canvas;
}

/** Returns the default (x, y, scale) offset for any built-in or custom accessory */
export function getDefaultAccessoryOffset(
  id: string,
  customAccessories: CustomAccessory[]
): AccessoryTransform {
  const builtIn = BUILT_IN_ACCESSORIES.find((a) => a.id === id);
  if (builtIn) return builtIn.defaultOffset;
  const custom = customAccessories.find((c) => c.id === id);
  if (custom) {
    if (custom.slot === "head") return { x: 26, y: -42, scale: 3.4 };
    if (custom.slot === "face") return { x: 26, y: 26, scale: 3.6 };
    return { x: 248, y: 22, scale: 2.3 };
  }
  return { x: 30, y: 0, scale: 2.5 };
}

/** Resolves effective equipped accessory ID list for an agent (never auto-equips anything) */
export function resolveEquippedIds(agent: AgentProfile): string[] {
  if (Array.isArray(agent.equippedAccessories)) {
    return agent.equippedAccessories;
  }
  return [];
}
