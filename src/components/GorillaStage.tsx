import { useEffect, useMemo, useRef, useState } from "react";
import { Backpack, Minus, Move, Plus, SlidersHorizontal, Sparkles } from "lucide-react";
import {
  BUILT_IN_ACCESSORIES,
  getDefaultAccessoryOffset,
  renderPixelMatrixToCanvas,
  resolveEquippedIds,
} from "../lib/accessories";
import { ARM_SHOULDER_MAP } from "../lib/calibration";
import { ALL_EMOTIONS, EMOTION_MAP, type ArmPose } from "../lib/emotions";
import { getCleanTorsoSprite, getMatchedArmSprite } from "../lib/GarmentRenderer";
import {
  deriveOfficeBlueprint,
  deriveOutfitBlueprint,
  drawAnimatedOfficeDetails,
  getPixelOfficeBackground,
} from "../lib/PixelArtBuilder";
import type {
  AccessorySlot,
  AccessoryTransform,
  AgentProfile,
  CalibrationConfig,
  CustomAccessory,
  EmotionTag,
  SpriteCanvasMap,
  SpriteKey,
  SpritePivotMap,
} from "../types/workspace";

export type StagePreviewMode = "auto" | "typing" | "thinking" | "thumbsUp" | EmotionTag;

export type EditableRigPart =
  | "leftShoulder"
  | "rightShoulder"
  | "head"
  | "eyes"
  | "mouth"
  | "desk"
  | "armThinking"
  | "armTyping"
  | "armThumbsUp"
  | `acc:${string}`;

interface GorillaStageProps {
  agent: AgentProfile;
  customAccessories: CustomAccessory[];
  sprites: SpriteCanvasMap;
  armPivots: SpritePivotMap;
  spritesReady: boolean;
  spriteError: string | null;
  calibration: CalibrationConfig;
  onCalibrationChange: (next: CalibrationConfig) => void;
  onUpdateAccessoryOffset: (accessoryId: string, next: AccessoryTransform) => void;
  activeEmotion: EmotionTag;
  isUserTyping: boolean;
  isThinking: boolean;
  isStreaming: boolean;
  previewState: StagePreviewMode;
  onPreviewChange: (next: StagePreviewMode) => void;
  onOpenCalibration: () => void;
  onOpenAccessories: () => void;
  editRigMode: boolean;
  onEditRigModeChange: (next: boolean) => void;
  selectedPart: EditableRigPart;
  onSelectPart: (next: EditableRigPart) => void;
}

const STAGE_W = 960;
const STAGE_H = 540;
const CHAR_SCALE = 1.42;
const CHAR_ORIGIN_X = Math.round((STAGE_W - 315 * CHAR_SCALE) / 2);
const CHAR_ORIGIN_Y = Math.round(STAGE_H - 336 * CHAR_SCALE + 8);

const BASE_EDIT_PARTS: Array<{ id: EditableRigPart; label: string; color: string }> = [
  { id: "leftShoulder", label: "L Shoulder", color: "#38BDF8" },
  { id: "rightShoulder", label: "R Shoulder", color: "#34D399" },
  { id: "head", label: "Head", color: "#A78BFA" },
  { id: "eyes", label: "Eyes", color: "#F59E0B" },
  { id: "mouth", label: "Mouth", color: "#F472B6" },
  { id: "desk", label: "Desk", color: "#FB923C" },
  { id: "armThinking", label: "Arm Think", color: "#FDE047" },
  { id: "armTyping", label: "Arm Type", color: "#FACC15" },
  { id: "armThumbsUp", label: "Arm Thumb", color: "#EAB308" },
];

const DUST_PARTICLES = Array.from({ length: 14 }, (_, i) => ({
  baseX: ((i * 71 + 23) % 920) + 20,
  baseY: ((i * 43 + 17) % 340) + 20,
  speed: 0.25 + (i % 4) * 0.12,
  size: i % 3 === 0 ? 4 : 2,
  phase: i * 1.13,
  amber: i % 3 === 0,
}));

interface ResolvedAccessoryItem {
  id: string;
  name: string;
  slot: AccessorySlot;
  canvas: HTMLCanvasElement;
  transform: AccessoryTransform;
}

function resolveAccessoryItems(
  agent: AgentProfile,
  customAccessories: CustomAccessory[],
  sprites: SpriteCanvasMap
): ResolvedAccessoryItem[] {
  const ids = resolveEquippedIds(agent);
  const out: ResolvedAccessoryItem[] = [];

  for (const id of ids) {
    const builtIn = BUILT_IN_ACCESSORIES.find((b) => b.id === id);
    const custom = !builtIn ? customAccessories.find((c) => c.id === id) : undefined;
    const override = agent.accessoryOffsets?.[id];

    if (builtIn) {
      let canvas: HTMLCanvasElement | undefined;
      if (builtIn.source === "sheet" && builtIn.sheetKey) {
        canvas = sprites[builtIn.sheetKey];
      } else if (builtIn.pixels && builtIn.palette) {
        canvas = renderPixelMatrixToCanvas(
          `builtin:${builtIn.id}`,
          builtIn.pixels,
          builtIn.palette,
          24,
          24
        );
      }
      if (canvas) {
        out.push({
          id: builtIn.id,
          name: builtIn.name,
          slot: builtIn.slot,
          canvas,
          transform: override ?? builtIn.defaultOffset,
        });
      }
    } else if (custom) {
      const canvas = renderPixelMatrixToCanvas(
        `custom:${custom.id}`,
        custom.pixels,
        custom.palette,
        custom.width,
        custom.height
      );
      out.push({
        id: custom.id,
        name: custom.name,
        slot: custom.slot,
        canvas,
        transform: override ?? getDefaultAccessoryOffset(custom.id, customAccessories),
      });
    }
  }
  return out;
}

function drawSpriteCrisp(
  ctx: CanvasRenderingContext2D,
  sprite: HTMLCanvasElement | undefined,
  dx: number,
  dy: number,
  scale: number
) {
  if (!sprite) return;
  const dw = Math.round(sprite.width * scale);
  const dh = Math.round(sprite.height * scale);
  ctx.drawImage(sprite, Math.round(dx), Math.round(dy), dw, dh);
}

function drawCrosshair(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  color: string,
  label: string,
  selected: boolean
) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = selected ? 2.2 : 1.4;
  const r = selected ? 10 : 7;
  ctx.beginPath();
  ctx.moveTo(x - r, y);
  ctx.lineTo(x + r, y);
  ctx.moveTo(x, y - r);
  ctx.lineTo(x, y + r);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(x, y, selected ? 4 : 2.5, 0, Math.PI * 2);
  ctx.fill();

  if (selected) {
    ctx.beginPath();
    ctx.arc(x, y, 13, 0, Math.PI * 2);
    ctx.strokeStyle = "rgba(255,255,255,0.85)";
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  ctx.font = "bold 9px JetBrains Mono, monospace";
  const tw = ctx.measureText(label).width;
  ctx.fillStyle = "rgba(15, 10, 26, 0.85)";
  ctx.fillRect(x + 8, y - 15, tw + 6, 12);
  ctx.fillStyle = color;
  ctx.fillText(label, x + 11, y - 6);
  ctx.restore();
}

function drawArmAtShoulder(
  ctx: CanvasRenderingContext2D,
  sprite: HTMLCanvasElement | undefined,
  pivotLocalX: number,
  pivotLocalY: number,
  anchorX: number,
  anchorY: number,
  scale: number,
  rotationDeg: number
) {
  if (!sprite) return;
  ctx.save();
  ctx.translate(Math.round(anchorX), Math.round(anchorY));
  ctx.rotate((rotationDeg * Math.PI) / 180);
  const dw = Math.round(sprite.width * scale);
  const dh = Math.round(sprite.height * scale);
  ctx.drawImage(sprite, Math.round(-pivotLocalX * scale), Math.round(-pivotLocalY * scale), dw, dh);
  ctx.restore();
}

function clientToCharSpace(canvas: HTMLCanvasElement, clientX: number, clientY: number) {
  const rect = canvas.getBoundingClientRect();
  const stageX = ((clientX - rect.left) / rect.width) * STAGE_W;
  const stageY = ((clientY - rect.top) / rect.height) * STAGE_H;
  return {
    x: (stageX - CHAR_ORIGIN_X) / CHAR_SCALE,
    y: (stageY - CHAR_ORIGIN_Y) / CHAR_SCALE,
  };
}

function getAccessoryCharCenter(
  item: ResolvedAccessoryItem,
  cal: CalibrationConfig
): { x: number; y: number } {
  const halfW = (item.canvas.width * item.transform.scale) / 2;
  const halfH = (item.canvas.height * item.transform.scale) / 2;
  if (item.slot === "head" || item.slot === "face") {
    return {
      x: cal.head.x + (item.transform.x + halfW) * cal.head.scale,
      y: cal.head.y + (item.transform.y + halfH) * cal.head.scale,
    };
  }
  if (item.slot === "neck") {
    return {
      x: cal.torso.x + (item.transform.x + halfW) * cal.torso.scale,
      y: cal.torso.y + (item.transform.y + halfH) * cal.torso.scale,
    };
  }
  return {
    x: cal.desk.x + (item.transform.x + halfW) * cal.desk.scale,
    y: cal.desk.y + (item.transform.y + halfH) * cal.desk.scale,
  };
}

function getPartHandlePos(
  cal: CalibrationConfig,
  part: EditableRigPart,
  equippedItems: ResolvedAccessoryItem[]
): { x: number; y: number } {
  if (part.startsWith("acc:")) {
    const id = part.slice(4);
    const found = equippedItems.find((i) => i.id === id);
    if (found) return getAccessoryCharCenter(found, cal);
    return { x: 160, y: 120 };
  }
  switch (part) {
    case "leftShoulder":
      return { x: cal.leftShoulder.x, y: cal.leftShoulder.y };
    case "rightShoulder":
      return { x: cal.rightShoulder.x, y: cal.rightShoulder.y };
    case "head":
      return { x: cal.head.x, y: cal.head.y };
    case "eyes":
      return {
        x: cal.head.x + cal.eyes.x * cal.head.scale,
        y: cal.head.y + cal.eyes.y * cal.head.scale,
      };
    case "mouth":
      return {
        x: cal.head.x + cal.mouth.x * cal.head.scale,
        y: cal.head.y + cal.mouth.y * cal.head.scale,
      };
    case "desk":
      return { x: cal.desk.x + 150, y: cal.desk.y + 18 };
    case "armThinking":
      return {
        x: cal.rightShoulder.x + cal.armThinking.x,
        y: cal.rightShoulder.y + cal.armThinking.y,
      };
    case "armTyping":
      return {
        x: cal.leftShoulder.x + cal.armTyping.x,
        y: cal.leftShoulder.y + cal.armTyping.y,
      };
    case "armThumbsUp":
      return {
        x: cal.leftShoulder.x + cal.armThumbsUp.x,
        y: cal.leftShoulder.y + cal.armThumbsUp.y,
      };
    default:
      return { x: 160, y: 120 };
  }
}

export function GorillaStage({
  agent,
  customAccessories,
  sprites,
  armPivots,
  spritesReady,
  spriteError,
  calibration,
  onCalibrationChange,
  onUpdateAccessoryOffset,
  activeEmotion,
  isUserTyping,
  isThinking,
  isStreaming,
  previewState,
  onPreviewChange,
  onOpenCalibration,
  onOpenAccessories,
  editRigMode,
  onEditRigModeChange,
  selectedPart,
  onSelectPart,
}: GorillaStageProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [showEmoteBar, setShowEmoteBar] = useState(true);

  const equippedItems = useMemo(
    () => resolveAccessoryItems(agent, customAccessories, sprites),
    [agent, customAccessories, sprites]
  );

  const editParts = useMemo(
    () => [
      ...BASE_EDIT_PARTS,
      ...equippedItems.map((item) => ({
        id: `acc:${item.id}` as EditableRigPart,
        label: item.name.length > 12 ? item.name.slice(0, 11) + "…" : item.name,
        color: "#22D3EE",
      })),
    ],
    [equippedItems]
  );

  const dragRef = useRef<{
    part: EditableRigPart;
    startPointerX: number;
    startPointerY: number;
    startValX: number;
    startValY: number;
  } | null>(null);

  const stateRef = useRef({
    agent,
    equippedItems,
    editParts,
    sprites,
    armPivots,
    spritesReady,
    calibration,
    activeEmotion,
    isUserTyping,
    isThinking,
    isStreaming,
    previewState,
    editRigMode,
    selectedPart,
  });
  stateRef.current = {
    agent,
    equippedItems,
    editParts,
    sprites,
    armPivots,
    spritesReady,
    calibration,
    activeEmotion,
    isUserTyping,
    isThinking,
    isStreaming,
    previewState,
    editRigMode,
    selectedPart,
  };

  const selectPart = (part: EditableRigPart) => {
    onSelectPart(part);
    if (part === "armThinking") onPreviewChange("thinking");
    else if (part === "armTyping") onPreviewChange("typing");
    else if (part === "armThumbsUp") onPreviewChange("thumbsUp");
  };

  // Scale +/- helper for selected accessory or scalable rig part
  const adjustSelectedScale = (delta: number) => {
    if (selectedPart.startsWith("acc:")) {
      const id = selectedPart.slice(4);
      const item = equippedItems.find((i) => i.id === id);
      if (!item) return;
      const nextScale = Math.max(0.4, Math.min(8.0, Number((item.transform.scale + delta).toFixed(2))));
      onUpdateAccessoryOffset(id, { ...item.transform, scale: nextScale });
      return;
    }
    if (
      selectedPart === "head" ||
      selectedPart === "desk" ||
      selectedPart === "armThinking" ||
      selectedPart === "armTyping" ||
      selectedPart === "armThumbsUp"
    ) {
      const cur = calibration[selectedPart];
      onCalibrationChange({
        ...calibration,
        [selectedPart]: {
          ...cur,
          scale: Math.max(0.4, Math.min(1.6, Number((cur.scale + delta).toFixed(2)))),
        },
      });
    }
  };

  const canScaleSelected =
    selectedPart.startsWith("acc:") ||
    selectedPart === "head" ||
    selectedPart === "desk" ||
    selectedPart === "armThinking" ||
    selectedPart === "armTyping" ||
    selectedPart === "armThumbsUp";

  // Arrow-key 1px precision nudging while Edit Rig Mode is active
  useEffect(() => {
    if (!editRigMode) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA")) return;
      const step = e.shiftKey ? 5 : 1;
      let dx = 0,
        dy = 0;
      if (e.key === "ArrowLeft") dx = -step;
      else if (e.key === "ArrowRight") dx = step;
      else if (e.key === "ArrowUp") dy = -step;
      else if (e.key === "ArrowDown") dy = step;
      else return;
      e.preventDefault();

      const s = stateRef.current;
      const part = s.selectedPart;
      if (part.startsWith("acc:")) {
        const id = part.slice(4);
        const item = s.equippedItems.find((i) => i.id === id);
        if (item) {
          onUpdateAccessoryOffset(id, {
            ...item.transform,
            x: Math.round(item.transform.x + dx),
            y: Math.round(item.transform.y + dy),
          });
        }
        return;
      }
      if (part === "leftShoulder" || part === "rightShoulder") {
        onCalibrationChange({
          ...s.calibration,
          [part]: { x: s.calibration[part].x + dx, y: s.calibration[part].y + dy },
        });
      } else if (
        part === "head" ||
        part === "eyes" ||
        part === "mouth" ||
        part === "desk" ||
        part === "armThinking" ||
        part === "armTyping" ||
        part === "armThumbsUp"
      ) {
        onCalibrationChange({
          ...s.calibration,
          [part]: {
            ...s.calibration[part],
            x: Math.round(s.calibration[part].x + dx),
            y: Math.round(s.calibration[part].y + dy),
          },
        });
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [editRigMode, onCalibrationChange, onUpdateAccessoryOffset]);

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!editRigMode || !canvasRef.current) return;
    const pt = clientToCharSpace(canvasRef.current, e.clientX, e.clientY);

    let targetPart: EditableRigPart = selectedPart;
    let bestDist = 26;
    for (const p of editParts) {
      const pos = getPartHandlePos(calibration, p.id, equippedItems);
      const d = Math.hypot(pt.x - pos.x, pt.y - pos.y);
      if (d < bestDist) {
        bestDist = d;
        targetPart = p.id;
      }
    }

    selectPart(targetPart);
    let startX = 0,
      startY = 0;
    if (targetPart.startsWith("acc:")) {
      const item = equippedItems.find((i) => i.id === targetPart.slice(4));
      startX = item?.transform.x ?? 0;
      startY = item?.transform.y ?? 0;
    } else if (targetPart === "leftShoulder" || targetPart === "rightShoulder") {
      startX = calibration[targetPart].x;
      startY = calibration[targetPart].y;
    } else if (
      targetPart === "head" ||
      targetPart === "eyes" ||
      targetPart === "mouth" ||
      targetPart === "desk" ||
      targetPart === "armThinking" ||
      targetPart === "armTyping" ||
      targetPart === "armThumbsUp"
    ) {
      startX = calibration[targetPart].x;
      startY = calibration[targetPart].y;
    }

    dragRef.current = {
      part: targetPart,
      startPointerX: pt.x,
      startPointerY: pt.y,
      startValX: startX,
      startValY: startY,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!dragRef.current || !canvasRef.current) return;
    const pt = clientToCharSpace(canvasRef.current, e.clientX, e.clientY);
    const dx = Math.round(pt.x - dragRef.current.startPointerX);
    const dy = Math.round(pt.y - dragRef.current.startPointerY);
    const part = dragRef.current.part;
    const s = stateRef.current;

    if (part.startsWith("acc:")) {
      const id = part.slice(4);
      const item = s.equippedItems.find((i) => i.id === id);
      if (!item) return;
      const parentScale =
        item.slot === "head" || item.slot === "face"
          ? s.calibration.head.scale
          : item.slot === "neck"
          ? s.calibration.torso.scale
          : s.calibration.desk.scale;
      onUpdateAccessoryOffset(id, {
        ...item.transform,
        x: Math.round(dragRef.current.startValX + dx / parentScale),
        y: Math.round(dragRef.current.startValY + dy / parentScale),
      });
      return;
    }

    if (part === "leftShoulder" || part === "rightShoulder") {
      onCalibrationChange({
        ...s.calibration,
        [part]: {
          x: dragRef.current.startValX + dx,
          y: dragRef.current.startValY + dy,
        },
      });
    } else if (part === "eyes" || part === "mouth") {
      onCalibrationChange({
        ...s.calibration,
        [part]: {
          ...s.calibration[part],
          x: Math.round(dragRef.current.startValX + dx / s.calibration.head.scale),
          y: Math.round(dragRef.current.startValY + dy / s.calibration.head.scale),
        },
      });
    } else if (
      part === "head" ||
      part === "desk" ||
      part === "armThinking" ||
      part === "armTyping" ||
      part === "armThumbsUp"
    ) {
      onCalibrationChange({
        ...s.calibration,
        [part]: {
          ...s.calibration[part],
          x: dragRef.current.startValX + dx,
          y: dragRef.current.startValY + dy,
        },
      });
    }
  };

  const handlePointerUp = () => {
    dragRef.current = null;
  };

  // 60fps 5-layer + dynamic accessory pixel-art compositor
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let rafId = 0;
    let nextBlinkAt = performance.now() + 2600 + Math.random() * 2000;
    let blinkUntil = 0;

    const renderFrame = (now: number) => {
      const s = stateRef.current;
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, STAGE_W, STAGE_H);

      // LAYER 1: Deterministic 320×180 16-bit Pixel Office Background (3× crisp scale to 960×540)
      const outfitBP = deriveOutfitBlueprint(s.agent);
      const officeBP = deriveOfficeBlueprint(s.agent);
      const bgCanvas = getPixelOfficeBackground(
        officeBP,
        outfitBP.primaryColor,
        outfitBP.accentColor
      );
      ctx.drawImage(bgCanvas, 0, 0, STAGE_W, STAGE_H);
      drawAnimatedOfficeDetails(ctx, officeBP, outfitBP.accentColor, now, 3);

      const effectiveThinking =
        s.previewState === "thinking" || (s.previewState === "auto" && s.isThinking);
      const effectiveStreaming =
        s.previewState === "typing" || (s.previewState === "auto" && s.isStreaming);
      const effectiveThumbsUp = s.previewState === "thumbsUp";
      const effectiveEmotion: EmotionTag =
        s.previewState !== "auto" &&
        s.previewState !== "typing" &&
        s.previewState !== "thinking" &&
        s.previewState !== "thumbsUp"
          ? s.previewState
          : effectiveThinking
          ? "THINKING"
          : effectiveStreaming
          ? "FOCUSED"
          : effectiveThumbsUp
          ? "APPROVE"
          : s.activeEmotion;

      const spec = EMOTION_MAP[effectiveEmotion] || EMOTION_MAP.NEUTRAL;

      const rim = ctx.createRadialGradient(
        STAGE_W * 0.5,
        STAGE_H * 0.56,
        30,
        STAGE_W * 0.5,
        STAGE_H * 0.56,
        290
      );
      rim.addColorStop(0, spec.rimGlow);
      rim.addColorStop(1, "rgba(15, 10, 26, 0)");
      ctx.fillStyle = rim;
      ctx.fillRect(0, 0, STAGE_W, STAGE_H);

      for (const p of DUST_PARTICLES) {
        const px = Math.round(p.baseX + Math.sin(now * 0.0005 * p.speed + p.phase) * 14);
        const py = Math.round(((p.baseY - now * 0.012 * p.speed) % 340 + 340) % 340 + 20);
        const alpha = 0.14 + 0.14 * Math.sin(now * 0.002 + p.phase);
        ctx.fillStyle = p.amber
          ? `rgba(245, 158, 11, ${alpha.toFixed(2)})`
          : `rgba(196, 181, 253, ${alpha.toFixed(2)})`;
        ctx.fillRect(px, py, p.size, p.size);
      }

      if (s.spritesReady) {
        const cal = s.calibration;
        const pauseMotion = s.editRigMode;
        const breatheStep = pauseMotion ? 0 : Math.floor(now / 1500) % 2 === 0 ? 0 : 1;
        const emotionBob = pauseMotion ? 0 : spec.bodyBobPx;
        const typingLeanX = !pauseMotion && s.isUserTyping ? 3 : 0;
        const typingLeanY = !pauseMotion && s.isUserTyping ? 3 : 0;

        if (now >= nextBlinkAt) {
          blinkUntil = now + 140;
          nextBlinkAt = now + 3000 + Math.random() * 2000;
        }
        const isBlinking =
          !pauseMotion && now < blinkUntil && !effectiveStreaming && spec.eyes === "eyesNormal";
        const typingFrame = pauseMotion ? 0 : Math.floor(now / 120) % 2;
        const mouthTalkFrame = pauseMotion ? 0 : Math.floor(now / 135) % 2;

        let armPose: ArmPose = spec.arm;
        if (effectiveThinking) armPose = "thinking";
        else if (effectiveStreaming) armPose = "typing";
        else if (effectiveThumbsUp) armPose = "thumbsUp";

        ctx.fillStyle = "rgba(7, 3, 14, 0.56)";
        ctx.fillRect(CHAR_ORIGIN_X + 18, STAGE_H - 18, 315 * CHAR_SCALE - 26, 20);

        ctx.save();
        ctx.translate(CHAR_ORIGIN_X, CHAR_ORIGIN_Y);
        ctx.scale(CHAR_SCALE, CHAR_SCALE);

        // LAYER 2: Clean Torso (hides torsoHoodie completely for non-default-hoodie outfits!) + Neck Accessories
        const torsoX = cal.torso.x + typingLeanX * 0.5;
        const torsoY = cal.torso.y + breatheStep + emotionBob + typingLeanY * 0.5;
        const torsoSprite = getCleanTorsoSprite(
          s.sprites.torsoHoodie,
          outfitBP,
          s.agent.jobEmblem
        );
        drawSpriteCrisp(ctx, torsoSprite, torsoX, torsoY, cal.torso.scale);

        for (const item of s.equippedItems) {
          if (item.slot === "neck") {
            drawSpriteCrisp(
              ctx,
              item.canvas,
              torsoX + item.transform.x * cal.torso.scale,
              torsoY + item.transform.y * cal.torso.scale,
              item.transform.scale * cal.torso.scale
            );
          }
        }

        // LAYER 3: headBlank + activeEyes + activeMouth + Face & Head Accessories
        const headCenterX = cal.head.x + 68 * cal.head.scale + typingLeanX;
        const headCenterY =
          cal.head.y + 80 * cal.head.scale + breatheStep + emotionBob + typingLeanY * 0.6;
        const tiltRad = pauseMotion
          ? 0
          : ((spec.headTiltDeg +
              (s.isUserTyping ? 2.4 : 0) +
              (effectiveStreaming ? Math.sin(now * 0.01) * 1.1 : 0)) *
              Math.PI) /
            180;

        ctx.save();
        ctx.translate(headCenterX, headCenterY);
        ctx.rotate(tiltRad);
        ctx.translate(-68 * cal.head.scale, -80 * cal.head.scale);

        drawSpriteCrisp(ctx, s.sprites.headBlank, 0, 0, cal.head.scale);

        const eyeKey: SpriteKey = isBlinking ? "eyesBlink" : spec.eyes;
        drawSpriteCrisp(
          ctx,
          s.sprites[eyeKey],
          cal.eyes.x * cal.head.scale,
          cal.eyes.y * cal.head.scale,
          cal.eyes.scale * cal.head.scale
        );

        const mouthKey: SpriteKey = effectiveStreaming
          ? mouthTalkFrame === 0
            ? "mouthTalk"
            : "mouthNeutral"
          : spec.mouth;
        drawSpriteCrisp(
          ctx,
          s.sprites[mouthKey],
          cal.mouth.x * cal.head.scale,
          cal.mouth.y * cal.head.scale,
          cal.mouth.scale * cal.head.scale
        );

        // Render face accessories first, then head hats/headphones on top
        for (const item of s.equippedItems) {
          if (item.slot === "face") {
            drawSpriteCrisp(
              ctx,
              item.canvas,
              item.transform.x * cal.head.scale,
              item.transform.y * cal.head.scale,
              item.transform.scale * cal.head.scale
            );
          }
        }
        for (const item of s.equippedItems) {
          if (item.slot === "head") {
            drawSpriteCrisp(
              ctx,
              item.canvas,
              item.transform.x * cal.head.scale,
              item.transform.y * cal.head.scale,
              item.transform.scale * cal.head.scale
            );
          }
        }

        ctx.restore();

        // LAYER 4: deskAndLaptop + Desk Accessories
        drawSpriteCrisp(ctx, s.sprites.deskAndLaptop, cal.desk.x, cal.desk.y, cal.desk.scale);

        if (s.agent.jobEmblem && s.agent.jobEmblem.placement === "desk") {
          const emb = s.agent.jobEmblem;
          const sig = `${emb.name}:${emb.pixels.join("").slice(0, 32)}:${emb.pixels.length}`;
          const embCanvas = renderPixelMatrixToCanvas(
            `emblem:${s.agent.id}:${sig}`,
            emb.pixels,
            emb.palette,
            emb.width || 24,
            emb.height || 24
          );
          drawSpriteCrisp(
            ctx,
            embCanvas,
            cal.desk.x + 246 * cal.desk.scale,
            cal.desk.y + 18 * cal.desk.scale,
            2.2 * cal.desk.scale
          );
        }

        for (const item of s.equippedItems) {
          if (item.slot === "desk") {
            drawSpriteCrisp(
              ctx,
              item.canvas,
              cal.desk.x + item.transform.x * cal.desk.scale,
              cal.desk.y + item.transform.y * cal.desk.scale,
              item.transform.scale * cal.desk.scale
            );
          }
        }

        if (effectiveStreaming || effectiveThinking) {
          const pulse = 0.22 + 0.14 * Math.sin(now * 0.012);
          const screenGlow = ctx.createRadialGradient(210, 232, 6, 210, 232, 74);
          screenGlow.addColorStop(
            0,
            effectiveStreaming
              ? `rgba(245, 158, 11, ${pulse.toFixed(2)})`
              : `rgba(139, 92, 246, ${pulse.toFixed(2)})`
          );
          screenGlow.addColorStop(1, "rgba(0,0,0,0)");
          ctx.fillStyle = screenGlow;
          ctx.fillRect(130, 160, 160, 130);
        }

        // LAYER 5: activeArm anchored strictly to Shoulder Pivot
        if (armPose === "thinking") {
          const sh = cal[ARM_SHOULDER_MAP.armThinking];
          const piv = s.armPivots.armThinking ?? { x: 64, y: 108 };
          const armSprite = getMatchedArmSprite(
            "armThinking",
            s.sprites.armThinking,
            outfitBP
          );
          const rot = pauseMotion ? 0 : Math.sin(now * 0.0038) * 3.0;
          const bob = pauseMotion ? 0 : Math.round(Math.sin(now * 0.0038) * 1.4);
          drawArmAtShoulder(
            ctx,
            armSprite,
            piv.x,
            piv.y,
            sh.x + cal.armThinking.x + typingLeanX * 0.4,
            sh.y + cal.armThinking.y + breatheStep + emotionBob + bob,
            cal.armThinking.scale,
            rot
          );
        } else if (armPose === "typing") {
          const key: "armTyping1" | "armTyping2" = typingFrame === 0 ? "armTyping1" : "armTyping2";
          const sh = cal[ARM_SHOULDER_MAP[key]];
          const piv = s.armPivots[key] ?? { x: 40, y: 22 };
          const armSprite = getMatchedArmSprite(key, s.sprites[key], outfitBP);
          const rot = pauseMotion ? 0 : typingFrame === 0 ? -2.4 : 2.0;
          const bob = pauseMotion ? 0 : typingFrame === 0 ? -1 : 1.5;
          drawArmAtShoulder(
            ctx,
            armSprite,
            piv.x,
            piv.y,
            sh.x + cal.armTyping.x + typingLeanX * 0.5,
            sh.y + cal.armTyping.y + breatheStep + emotionBob + bob,
            cal.armTyping.scale,
            rot
          );
        } else if (armPose === "thumbsUp") {
          const sh = cal[ARM_SHOULDER_MAP.armThumbsUp];
          const piv = s.armPivots.armThumbsUp ?? { x: 34, y: 22 };
          const armSprite = getMatchedArmSprite(
            "armThumbsUp",
            s.sprites.armThumbsUp,
            outfitBP
          );
          const rot = pauseMotion ? 0 : Math.sin(now * 0.0065) * 4.2 - 2;
          const bob = pauseMotion ? 0 : Math.round(Math.sin(now * 0.0065) * 2.2);
          drawArmAtShoulder(
            ctx,
            armSprite,
            piv.x,
            piv.y,
            sh.x + cal.armThumbsUp.x + typingLeanX * 0.3,
            sh.y + cal.armThumbsUp.y + breatheStep + emotionBob + bob,
            cal.armThumbsUp.scale,
            rot
          );
        }

        // Floating Pixel FX
        const fxKey = effectiveThinking ? "fxDots" : effectiveStreaming ? "fxSparks" : spec.fx;
        if (!pauseMotion && fxKey && s.sprites[fxKey]) {
          const fxSprite = s.sprites[fxKey]!;
          let fxX = 228;
          let fxY = 26;
          let fxScale = 1.05;
          let fxAlpha = 1;
          const t = now * 0.004;
          switch (spec.fxAnim) {
            case "bob":
              fxY += Math.round(Math.sin(t * 1.2) * 5);
              break;
            case "floatUp":
              fxY += Math.round(-((now * 0.025) % 24));
              fxAlpha = 1 - Math.max(0, (((now * 0.025) % 24) - 16) / 8);
              break;
            case "pulse":
              fxScale = 0.96 + 0.14 * Math.abs(Math.sin(t * 1.6));
              break;
            case "sparkle":
              fxAlpha = 0.72 + 0.28 * Math.sin(t * 3.2);
              fxY += Math.round(Math.sin(t * 2) * 3);
              break;
            case "shake":
              fxX += Math.round(Math.sin(t * 6.5) * 3);
              fxY += Math.round(Math.cos(t * 5.2) * 2);
              break;
            case "drip":
              fxY += Math.round((now * 0.03) % 22);
              fxAlpha = 1 - Math.max(0, (((now * 0.03) % 22) - 14) / 8);
              break;
            case "drift":
              fxX += Math.round(Math.sin(t * 0.8) * 6);
              fxY += Math.round(-((now * 0.018) % 20));
              fxAlpha = 0.9 - Math.max(0, (((now * 0.018) % 20) - 12) / 10);
              break;
          }
          ctx.save();
          ctx.globalAlpha = Math.max(0, Math.min(1, fxAlpha));
          drawSpriteCrisp(ctx, fxSprite, fxX, fxY, fxScale);
          ctx.restore();
        }

        // Colored Crosshairs for Edit Rig Mode / Pivot Guides
        if (s.editRigMode || cal.showPivotGuides) {
          const toDraw = s.editRigMode
            ? s.editParts
            : BASE_EDIT_PARTS.filter(
                (p) =>
                  p.id === "leftShoulder" ||
                  p.id === "rightShoulder" ||
                  p.id === "armThinking" ||
                  p.id === "armTyping" ||
                  p.id === "armThumbsUp"
              );
          for (const part of toDraw) {
            const pos = getPartHandlePos(cal, part.id, s.equippedItems);
            drawCrosshair(
              ctx,
              pos.x,
              pos.y,
              part.color,
              part.label,
              s.editRigMode && s.selectedPart === part.id
            );
          }
        }

        ctx.restore();
      }

      rafId = requestAnimationFrame(renderFrame);
    };

    rafId = requestAnimationFrame(renderFrame);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const currentDisplayEmotion: EmotionTag =
    previewState !== "auto" &&
    previewState !== "typing" &&
    previewState !== "thinking" &&
    previewState !== "thumbsUp"
      ? previewState
      : previewState === "thinking" || (previewState === "auto" && isThinking)
      ? "THINKING"
      : previewState === "typing" || (previewState === "auto" && isStreaming)
      ? "FOCUSED"
      : previewState === "thumbsUp"
      ? "APPROVE"
      : activeEmotion;

  const currentLabel =
    previewState === "typing" || (previewState === "auto" && isStreaming)
      ? "Typing & Replying"
      : previewState === "thinking" || (previewState === "auto" && isThinking)
      ? "Thinking"
      : previewState === "thumbsUp"
      ? "Thumbs Up"
      : isUserTyping && previewState === "auto"
      ? "Listening"
      : EMOTION_MAP[currentDisplayEmotion].label;

  return (
    <section className="w-full flex flex-col gap-2">
      <div className="relative w-full max-w-[min(780px,calc(45vh*16/9))] mx-auto aspect-video rounded-xl overflow-hidden bg-[#0B0617] border border-[#8B5CF6]/25 shadow-[0_20px_60px_-24px_rgba(139,92,246,0.35)]">
        <canvas
          ref={canvasRef}
          width={STAGE_W}
          height={STAGE_H}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          className={`w-full h-full block pixelated ${
            editRigMode ? "cursor-crosshair touch-none" : ""
          }`}
        />
        <div className="pointer-events-none absolute inset-0 stage-scanlines opacity-50" />

        {/* Stage Toolbar */}
        <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2 pointer-events-none">
          <div className="px-3 py-1.5 rounded-lg bg-[#0F0A1A]/80 backdrop-blur-sm border border-[#8B5CF6]/25 text-xs flex items-center gap-2 min-w-0">
            <span className="font-semibold text-[#F3EEFF] truncate max-w-[160px]" dir="auto">
              {agent.name}
            </span>
            <span className="text-[#8B5CF6]/60" aria-hidden="true">
              ·
            </span>
            <span className="text-[#F59E0B] font-medium whitespace-nowrap">
              {editRigMode ? "Align Mode" : currentLabel}
            </span>
          </div>

          <div className="flex items-center gap-1.5 pointer-events-auto">
            <button
              type="button"
              onClick={onOpenAccessories}
              className="px-2.5 py-1.5 rounded-lg bg-[#0F0A1A]/80 backdrop-blur-sm border border-[#8B5CF6]/25 text-xs text-[#FDE68A] hover:text-white hover:border-[#F59E0B]/60 transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              title="Open Accessories Manager & Generator"
            >
              <Backpack className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Accessories</span>
            </button>
            <button
              type="button"
              onClick={() => onEditRigModeChange(!editRigMode)}
              className={`px-2.5 py-1.5 rounded-lg backdrop-blur-sm border text-xs font-medium transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                editRigMode
                  ? "bg-[#F59E0B] text-[#0F0A1A] border-[#F59E0B]"
                  : "bg-[#0F0A1A]/80 border-[#8B5CF6]/25 text-[#C4B5FD] hover:text-white hover:border-[#8B5CF6]/55"
              }`}
              title="Toggle drag-to-align body parts and accessories"
            >
              <Move className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Align Body Parts</span>
            </button>
            <button
              type="button"
              onClick={() => setShowEmoteBar((v) => !v)}
              className="px-2 py-1.5 rounded-lg bg-[#0F0A1A]/80 backdrop-blur-sm border border-[#8B5CF6]/25 text-xs text-[#C4B5FD] hover:text-white hover:border-[#8B5CF6]/55 transition-colors flex items-center gap-1 cursor-pointer whitespace-nowrap"
              title="Toggle Emote Preview Bar"
            >
              <Sparkles className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={onOpenCalibration}
              className="px-2 py-1.5 rounded-lg bg-[#0F0A1A]/80 backdrop-blur-sm border border-[#8B5CF6]/25 text-xs text-[#C4B5FD] hover:text-white hover:border-[#8B5CF6]/55 transition-colors flex items-center gap-1 cursor-pointer whitespace-nowrap"
              title="Open Rig Calibration Drawer"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {!spritesReady && !spriteError && (
          <div className="absolute inset-0 flex items-center justify-center bg-[#0F0A1A]/85 text-xs text-[#C4B5FD]">
            Slicing sprite sheet...
          </div>
        )}
        {spriteError && (
          <div className="absolute inset-0 flex items-center justify-center bg-[#0F0A1A]/90 text-sm text-rose-400 px-6 text-center">
            {spriteError}
          </div>
        )}
      </div>

      {/* Inline Align Rig + Scale Controls */}
      {editRigMode && (
        <div className="w-full max-w-[820px] mx-auto px-3 py-2 rounded-lg bg-[#1A122B] border border-[#F59E0B]/40 flex items-center gap-2 overflow-x-auto studio-scroll">
          {canScaleSelected && (
            <div className="flex items-center gap-1 pr-2 border-r border-[#8B5CF6]/25 shrink-0">
              <button
                type="button"
                onClick={() => adjustSelectedScale(selectedPart.startsWith("acc:") ? -0.2 : -0.05)}
                className="w-6 h-6 rounded bg-[#0F0A1A] border border-[#8B5CF6]/30 hover:border-[#F59E0B] text-[#F3EEFF] flex items-center justify-center cursor-pointer"
                title="Decrease scale"
                aria-label="Decrease scale"
              >
                <Minus className="w-3 h-3" />
              </button>
              <span className="text-[10px] font-mono text-[#FDE68A] px-1 whitespace-nowrap">
                Scale
              </span>
              <button
                type="button"
                onClick={() => adjustSelectedScale(selectedPart.startsWith("acc:") ? 0.2 : 0.05)}
                className="w-6 h-6 rounded bg-[#0F0A1A] border border-[#8B5CF6]/30 hover:border-[#F59E0B] text-[#F3EEFF] flex items-center justify-center cursor-pointer"
                title="Increase scale"
                aria-label="Increase scale"
              >
                <Plus className="w-3 h-3" />
              </button>
            </div>
          )}

          {editParts.map((part) => (
            <button
              key={part.id}
              type="button"
              onClick={() => selectPart(part.id)}
              className={`px-2 py-1 rounded text-[11px] font-medium whitespace-nowrap shrink-0 cursor-pointer border transition-colors ${
                selectedPart === part.id
                  ? "bg-[#2C1F4A] text-white border-[#F59E0B]"
                  : "bg-[#0F0A1A] text-[#C4B5FD] border-[#8B5CF6]/20 hover:border-[#8B5CF6]/50"
              }`}
              style={{
                borderBottomColor: selectedPart === part.id ? part.color : undefined,
                borderBottomWidth: selectedPart === part.id ? 2 : 1,
              }}
            >
              {part.label}
            </button>
          ))}
        </div>
      )}

      {/* Compact Emote Preview Bar */}
      {showEmoteBar && !editRigMode && (
        <div className="w-full max-w-[820px] mx-auto flex items-center gap-1.5 overflow-x-auto studio-scroll pb-0.5">
          <button
            type="button"
            onClick={() => onPreviewChange("auto")}
            className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer border ${
              previewState === "auto"
                ? "bg-[#8B5CF6] text-white border-[#8B5CF6]"
                : "bg-[#1A122B] text-[#C4B5FD] border-[#8B5CF6]/20 hover:border-[#8B5CF6]/50"
            }`}
          >
            Auto
          </button>
          <button
            type="button"
            onClick={() => onPreviewChange("thinking")}
            className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer border ${
              previewState === "thinking"
                ? "bg-[#F59E0B] text-[#0F0A1A] border-[#F59E0B]"
                : "bg-[#1A122B] text-[#C4B5FD] border-[#8B5CF6]/20 hover:border-[#8B5CF6]/50"
            }`}
          >
            Think Loop
          </button>
          <button
            type="button"
            onClick={() => onPreviewChange("typing")}
            className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer border ${
              previewState === "typing"
                ? "bg-[#F59E0B] text-[#0F0A1A] border-[#F59E0B]"
                : "bg-[#1A122B] text-[#C4B5FD] border-[#8B5CF6]/20 hover:border-[#8B5CF6]/50"
            }`}
          >
            Type Loop
          </button>
          <button
            type="button"
            onClick={() => onPreviewChange("thumbsUp")}
            className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer border ${
              previewState === "thumbsUp"
                ? "bg-[#F59E0B] text-[#0F0A1A] border-[#F59E0B]"
                : "bg-[#1A122B] text-[#C4B5FD] border-[#8B5CF6]/20 hover:border-[#8B5CF6]/50"
            }`}
          >
            Thumbs Up
          </button>
          <span className="h-3.5 w-px bg-[#8B5CF6]/25 mx-0.5 shrink-0" aria-hidden="true" />
          {ALL_EMOTIONS.map((em) => {
            const active = previewState === em;
            return (
              <button
                key={em}
                type="button"
                onClick={() => onPreviewChange(em)}
                className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer border ${
                  active
                    ? "bg-[#8B5CF6]/25 text-[#FDE68A] border-[#F59E0B]/70"
                    : "bg-[#1A122B] text-[#A99BD1] border-[#8B5CF6]/15 hover:text-white hover:border-[#8B5CF6]/45"
                }`}
              >
                {EMOTION_MAP[em].label}
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}
