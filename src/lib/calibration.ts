import type { CalibrationConfig, SpriteKey, SpriteRect } from "../types/workspace";

/** Native dimensions of /public/gorilla-sheet.png */
export const SHEET_WIDTH = 1344;
export const SHEET_HEIGHT = 756;

/**
 * Exact connected-component pixel coordinates verified directly against /public/gorilla-sheet.png.
 * Each arm sprite is cleanly separated with zero cross-sprite overlap, then auto-trimmed tightly in useSpriteSheet.
 */
export const DEFAULT_SPRITE_RECTS: Record<SpriteKey, SpriteRect> = {
  baseFullSeated: { x: 37, y: 39, w: 315, h: 336 },
  deskAndLaptop: { x: 397, y: 229, w: 316, h: 146 },
  chairBack: { x: 37, y: 120, w: 108, h: 165 },
  torsoHoodie: { x: 794, y: 111, w: 250, h: 234 },
  headBlank: { x: 1135, y: 131, w: 137, h: 160 },

  headphones: { x: 57, y: 428, w: 152, h: 120 },
  sunglasses: { x: 255, y: 477, w: 123, h: 37 },
  armThinkingLeft: { x: 431, y: 418, w: 112, h: 141 },
  armThinking: { x: 547, y: 423, w: 105, h: 131 },
  armTyping1: { x: 698, y: 418, w: 168, h: 136 },
  armTyping2: { x: 911, y: 418, w: 167, h: 136 },
  armThumbsUp: { x: 1129, y: 425, w: 154, h: 127 },

  eyesNormal: { x: 56, y: 635, w: 86, h: 43 },
  eyesBlink: { x: 178, y: 635, w: 86, h: 42 },
  eyesHappy: { x: 302, y: 635, w: 84, h: 43 },
  eyesSurprised: { x: 424, y: 631, w: 85, h: 47 },
  eyesAngry: { x: 547, y: 637, w: 84, h: 41 },

  mouthNeutral: { x: 669, y: 622, w: 81, h: 68 },
  mouthTalk: { x: 789, y: 623, w: 72, h: 66 },
  mouthLaugh: { x: 899, y: 620, w: 73, h: 73 },
  mouthSurprised: { x: 1010, y: 618, w: 58, h: 76 },

  fxSparks: { x: 1108, y: 608, w: 54, h: 46 },
  fxDots: { x: 1180, y: 608, w: 50, h: 43 },
  fxCrown: { x: 1245, y: 608, w: 47, h: 38 },
  fxAnger: { x: 1106, y: 665, w: 38, h: 39 },
  fxSweat: { x: 1157, y: 666, w: 26, h: 40 },
  fxHearts: { x: 1195, y: 661, w: 47, h: 45 },
  fxZzz: { x: 1247, y: 661, w: 53, h: 45 },
};

/**
 * Default normalized rig coordinates inside the virtual 315×336 character space.
 * Arm offsets are RELATIVE to their assigned shoulder pivot:
 *   - armThinking → rightShoulder
 *   - armTyping1 / armTyping2 → leftShoulder
 *   - armThumbsUp → leftShoulder
 */
export const DEFAULT_CALIBRATION: CalibrationConfig = {
  chromaTolerance: 38,
  despillStrength: 0.9,
  showPivotGuides: false,
  leftShoulder: { x: 76, y: 132 },
  rightShoulder: { x: 204, y: 142 },
  torso: { x: 34, y: 82, scale: 0.88 },
  head: { x: 88, y: 4, scale: 0.99 },
  eyes: { x: 40, y: 44, scale: 0.86 },
  mouth: { x: 52, y: 74, scale: 0.82 },
  headphones: { x: -16, y: -10, scale: 0.98 },
  sunglasses: { x: 25, y: 43, scale: 0.84 },
  desk: { x: 0, y: 191, scale: 1.0 },
  // Offsets relative to assigned shoulder pivot (dx, dy from shoulder joint)
  armThinking: { x: 2, y: 44, scale: 0.84 },
  armTyping: { x: -2, y: 0, scale: 0.84 },
  armThumbsUp: { x: 108, y: 2, scale: 0.78 },
};

/** Which shoulder pivot owns each arm pose */
export const ARM_SHOULDER_MAP = {
  armThinking: "rightShoulder",
  armTyping1: "leftShoulder",
  armTyping2: "leftShoulder",
  armThumbsUp: "leftShoulder",
} as const;

/** Normalized fallback local pivots (0..1 within tightly trimmed arm sprite) */
export const ARM_NORMALIZED_PIVOTS = {
  armThinking: { rx: 0.65, ry: 0.84 },
  armTyping1: { rx: 0.24, ry: 0.16 },
  armTyping2: { rx: 0.24, ry: 0.16 },
  armThumbsUp: { rx: 0.22, ry: 0.18 },
} as const;

export const SPRITE_DISPLAY_ORDER: Array<{ key: SpriteKey; label: string }> = [
  { key: "torsoHoodie", label: "Hoodie Torso" },
  { key: "headBlank", label: "Blank Head" },
  { key: "deskAndLaptop", label: "Desk & Laptop" },
  { key: "headphones", label: "Headphones" },
  { key: "sunglasses", label: "Sunglasses" },
  { key: "armThinking", label: "Arm Thinking" },
  { key: "armTyping1", label: "Arm Typing 1" },
  { key: "armTyping2", label: "Arm Typing 2" },
  { key: "armThumbsUp", label: "Thumbs Up" },
  { key: "eyesNormal", label: "Eyes Normal" },
  { key: "eyesBlink", label: "Eyes Blink" },
  { key: "eyesHappy", label: "Eyes Happy" },
  { key: "eyesSurprised", label: "Eyes Surprised" },
  { key: "eyesAngry", label: "Eyes Angry" },
  { key: "mouthNeutral", label: "Mouth Neutral" },
  { key: "mouthTalk", label: "Mouth Talk" },
  { key: "mouthLaugh", label: "Mouth Laugh" },
  { key: "mouthSurprised", label: "Mouth Surprised" },
  { key: "fxSparks", label: "FX Sparks" },
  { key: "fxDots", label: "FX Dots" },
  { key: "fxCrown", label: "FX Crown" },
  { key: "fxAnger", label: "FX Anger" },
  { key: "fxSweat", label: "FX Sweat" },
  { key: "fxHearts", label: "FX Hearts" },
  { key: "fxZzz", label: "FX Zzz" },
];
