import type { EmotionTag, SpriteKey } from "../types/workspace";

export const ALL_EMOTIONS: EmotionTag[] = [
  "NEUTRAL",
  "HAPPY",
  "EXCITED",
  "LAUGH",
  "SURPRISED",
  "THINKING",
  "APPROVE",
  "CONFIDENT",
  "FOCUSED",
  "CONFUSED",
  "WORRIED",
  "SAD",
  "ANGRY",
  "TIRED",
  "PROUD",
  "LOVE",
];

export type ArmPose = "resting" | "thinking" | "typing" | "thumbsUp";
export type FxAnimStyle = "bob" | "floatUp" | "pulse" | "sparkle" | "shake" | "drip" | "drift";

export interface EmotionSpec {
  id: EmotionTag;
  label: string;
  eyes: SpriteKey;
  mouth: SpriteKey;
  arm: ArmPose;
  fx: SpriteKey | null;
  fxAnim: FxAnimStyle;
  headTiltDeg: number;
  bodyBobPx: number;
  accent: string;
  /** Optional subtle visual tint on muzzle/cheeks or stage rim */
  rimGlow: string;
}

export const EMOTION_MAP: Record<EmotionTag, EmotionSpec> = {
  NEUTRAL: {
    id: "NEUTRAL",
    label: "Neutral",
    eyes: "eyesNormal",
    mouth: "mouthNeutral",
    arm: "resting",
    fx: null,
    fxAnim: "bob",
    headTiltDeg: 0,
    bodyBobPx: 0,
    accent: "#8B5CF6",
    rimGlow: "rgba(139, 92, 246, 0.25)",
  },
  HAPPY: {
    id: "HAPPY",
    label: "Happy",
    eyes: "eyesHappy",
    mouth: "mouthTalk",
    arm: "resting",
    fx: "fxSparks",
    fxAnim: "sparkle",
    headTiltDeg: -1.5,
    bodyBobPx: -1,
    accent: "#F59E0B",
    rimGlow: "rgba(245, 158, 11, 0.28)",
  },
  EXCITED: {
    id: "EXCITED",
    label: "Excited",
    eyes: "eyesSurprised",
    mouth: "mouthLaugh",
    arm: "thumbsUp",
    fx: "fxSparks",
    fxAnim: "sparkle",
    headTiltDeg: -2,
    bodyBobPx: -2,
    accent: "#F59E0B",
    rimGlow: "rgba(245, 158, 11, 0.36)",
  },
  LAUGH: {
    id: "LAUGH",
    label: "Laugh",
    eyes: "eyesHappy",
    mouth: "mouthLaugh",
    arm: "resting",
    fx: "fxSparks",
    fxAnim: "bob",
    headTiltDeg: -3,
    bodyBobPx: -2,
    accent: "#FBBF24",
    rimGlow: "rgba(251, 191, 36, 0.32)",
  },
  SURPRISED: {
    id: "SURPRISED",
    label: "Surprised",
    eyes: "eyesSurprised",
    mouth: "mouthSurprised",
    arm: "resting",
    fx: "fxSparks",
    fxAnim: "pulse",
    headTiltDeg: 1.5,
    bodyBobPx: -2,
    accent: "#38BDF8",
    rimGlow: "rgba(56, 189, 248, 0.32)",
  },
  THINKING: {
    id: "THINKING",
    label: "Thinking",
    eyes: "eyesNormal",
    mouth: "mouthNeutral",
    arm: "thinking",
    fx: "fxDots",
    fxAnim: "bob",
    headTiltDeg: -2.2,
    bodyBobPx: 0,
    accent: "#A78BFA",
    rimGlow: "rgba(167, 139, 250, 0.3)",
  },
  APPROVE: {
    id: "APPROVE",
    label: "Approve",
    eyes: "eyesHappy",
    mouth: "mouthNeutral",
    arm: "thumbsUp",
    fx: "fxSparks",
    fxAnim: "sparkle",
    headTiltDeg: -1,
    bodyBobPx: -1,
    accent: "#34D399",
    rimGlow: "rgba(52, 211, 153, 0.28)",
  },
  CONFIDENT: {
    id: "CONFIDENT",
    label: "Confident",
    eyes: "eyesNormal",
    mouth: "mouthNeutral",
    arm: "thumbsUp",
    fx: "fxCrown",
    fxAnim: "bob",
    headTiltDeg: 1.8,
    bodyBobPx: -1,
    accent: "#F59E0B",
    rimGlow: "rgba(245, 158, 11, 0.34)",
  },
  FOCUSED: {
    id: "FOCUSED",
    label: "Focused",
    eyes: "eyesAngry",
    mouth: "mouthNeutral",
    arm: "typing",
    fx: "fxDots",
    fxAnim: "pulse",
    headTiltDeg: 2.0,
    bodyBobPx: 1,
    accent: "#8B5CF6",
    rimGlow: "rgba(139, 92, 246, 0.36)",
  },
  CONFUSED: {
    id: "CONFUSED",
    label: "Confused",
    eyes: "eyesSurprised",
    mouth: "mouthNeutral",
    arm: "thinking",
    fx: "fxDots",
    fxAnim: "shake",
    headTiltDeg: 4.0,
    bodyBobPx: 0,
    accent: "#C084FC",
    rimGlow: "rgba(192, 132, 252, 0.28)",
  },
  WORRIED: {
    id: "WORRIED",
    label: "Worried",
    eyes: "eyesSurprised",
    mouth: "mouthSurprised",
    arm: "thinking",
    fx: "fxSweat",
    fxAnim: "drip",
    headTiltDeg: 2.0,
    bodyBobPx: 1,
    accent: "#38BDF8",
    rimGlow: "rgba(56, 189, 248, 0.28)",
  },
  SAD: {
    id: "SAD",
    label: "Sad",
    eyes: "eyesBlink",
    mouth: "mouthNeutral",
    arm: "resting",
    fx: "fxSweat",
    fxAnim: "drip",
    headTiltDeg: 3.5,
    bodyBobPx: 2,
    accent: "#60A5FA",
    rimGlow: "rgba(96, 165, 250, 0.25)",
  },
  ANGRY: {
    id: "ANGRY",
    label: "Angry",
    eyes: "eyesAngry",
    mouth: "mouthSurprised",
    arm: "typing",
    fx: "fxAnger",
    fxAnim: "shake",
    headTiltDeg: -1.5,
    bodyBobPx: 1,
    accent: "#F43F5E",
    rimGlow: "rgba(244, 63, 94, 0.35)",
  },
  TIRED: {
    id: "TIRED",
    label: "Tired",
    eyes: "eyesBlink",
    mouth: "mouthNeutral",
    arm: "resting",
    fx: "fxZzz",
    fxAnim: "drift",
    headTiltDeg: 4.2,
    bodyBobPx: 2,
    accent: "#818CF8",
    rimGlow: "rgba(129, 140, 248, 0.22)",
  },
  PROUD: {
    id: "PROUD",
    label: "Proud",
    eyes: "eyesHappy",
    mouth: "mouthLaugh",
    arm: "thumbsUp",
    fx: "fxCrown",
    fxAnim: "bob",
    headTiltDeg: -1.2,
    bodyBobPx: -2,
    accent: "#FBBF24",
    rimGlow: "rgba(251, 191, 36, 0.38)",
  },
  LOVE: {
    id: "LOVE",
    label: "Love",
    eyes: "eyesHappy",
    mouth: "mouthTalk",
    arm: "thumbsUp",
    fx: "fxHearts",
    fxAnim: "floatUp",
    headTiltDeg: -2.0,
    bodyBobPx: -1,
    accent: "#F472B6",
    rimGlow: "rgba(244, 114, 182, 0.34)",
  },
};

const EMOTION_SET = new Set<string>(ALL_EMOTIONS);

export interface ParsedEmotionStream {
  emotion: EmotionTag | null;
  cleanText: string;
  /** True while we are still waiting to see if the prefix is a `[TAG]|` header */
  bufferingTag: boolean;
}

/**
 * Parses and strips leading `[EMOTION]|` tag from a streaming or completed response.
 * Tolerates optional whitespace around `|` and handles split chunks safely.
 */
export function parseEmotionPrefix(raw: string, isDone: boolean): ParsedEmotionStream {
  if (!raw) {
    return { emotion: null, cleanText: "", bufferingTag: false };
  }

  const leadingTrimmed = raw.trimStart();
  if (!leadingTrimmed.startsWith("[")) {
    return { emotion: null, cleanText: raw, bufferingTag: false };
  }

  const match = leadingTrimmed.match(/^\[\s*([A-Za-z]+)\s*\]\s*\|?\s*/);
  if (match) {
    const tag = match[1].toUpperCase();
    // If stream isn't done yet and `|` hasn't arrived right after `]`, wait briefly for pipe/space
    if (!isDone && !match[0].includes("|") && leadingTrimmed.length < match[0].length + 2) {
      return { emotion: null, cleanText: "", bufferingTag: true };
    }
    if (EMOTION_SET.has(tag)) {
      return {
        emotion: tag as EmotionTag,
        cleanText: leadingTrimmed.slice(match[0].length),
        bufferingTag: false,
      };
    }
    // Unknown bracketed header: strip only if it had a pipe
    if (match[0].includes("|")) {
      return {
        emotion: "NEUTRAL",
        cleanText: leadingTrimmed.slice(match[0].length),
        bufferingTag: false,
      };
    }
    return { emotion: null, cleanText: raw, bufferingTag: false };
  }

  // Still accumulating inside `[` before `]` arrives
  if (!isDone && leadingTrimmed.length < 22 && !leadingTrimmed.includes("\n") && !leadingTrimmed.includes("]")) {
    return { emotion: null, cleanText: "", bufferingTag: true };
  }

  return { emotion: null, cleanText: raw, bufferingTag: false };
}

/** Detect if a text chunk begins with Persian/Arabic script characters */
export function detectTextDirection(text: string): "rtl" | "ltr" {
  const rtlRegex = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/;
  const ltrRegex = /[A-Za-z]/;
  for (const ch of text) {
    if (rtlRegex.test(ch)) return "rtl";
    if (ltrRegex.test(ch)) return "ltr";
  }
  return "ltr";
}
