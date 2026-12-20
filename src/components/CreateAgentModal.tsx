import { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  Check,
  Dices,
  Loader2,
  Sparkles,
  X,
} from "lucide-react";
import { renderPixelMatrixToCanvas } from "../lib/accessories";
import { ARM_SHOULDER_MAP } from "../lib/calibration";
import { getCleanTorsoSprite, getMatchedArmSprite } from "../lib/GarmentRenderer";
import {
  drawAnimatedOfficeDetails,
  getPixelOfficeBackground,
} from "../lib/PixelArtBuilder";
import type {
  AgentProfile,
  BaseGarment,
  CalibrationConfig,
  ChestDetail,
  DeskDevice,
  DeskLeftProp,
  JobEmblemMatrix,
  LeftWallFeature,
  OfficeBlueprint,
  OutfitBlueprint,
  OutfitType,
  RightWallFeature,
  RoomMood,
  SpriteCanvasMap,
  SpritePivotMap,
  WorkspaceTheme,
} from "../types/workspace";

interface CreateAgentModalProps {
  open: boolean;
  onClose: () => void;
  onCreate: (agent: AgentProfile) => void;
  sprites: SpriteCanvasMap;
  armPivots: SpritePivotMap;
  spritesReady: boolean;
  calibration: CalibrationConfig;
}

const GARMENT_OPTIONS: Array<{ value: BaseGarment; label: string }> = [
  { value: "hoodie", label: "Hoodie" },
  { value: "suit_tie", label: "Suit & Tie" },
  { value: "academic_blazer", label: "Academic Blazer" },
  { value: "royal_robe", label: "Royal Robe" },
  { value: "lab_coat", label: "Lab Coat" },
  { value: "chef_uniform", label: "Chef Coat" },
  { value: "tactical_vest", label: "Tactical Vest" },
  { value: "sweater_vest", label: "Sweater Vest" },
  { value: "cyber_jacket", label: "Cyber Jacket" },
  { value: "cyber_hacker", label: "Cyber Hacker" },
  { value: "tshirt_blazer", label: "Tee & Blazer" },
];

const CHEST_OPTIONS: Array<{ value: ChestDetail; label: string }> = [
  { value: "none", label: "None" },
  { value: "gold_chain", label: "Gold Chain" },
  { value: "tie", label: "Tie" },
  { value: "bowtie", label: "Bowtie" },
  { value: "stethoscope", label: "Stethoscope" },
  { value: "id_badge", label: "ID Badge" },
  { value: "pocket_square", label: "Pocket Square" },
  { value: "lapel_mic", label: "Lapel Mic" },
];

const MOOD_OPTIONS: Array<{ value: RoomMood; label: string }> = [
  { value: "warm_studio", label: "Warm Studio" },
  { value: "modern_corporate", label: "Corporate" },
  { value: "cyber_tech", label: "Cyber Tech" },
  { value: "clean_clinic", label: "Clean Clinic" },
  { value: "cozy_library", label: "Cozy Library" },
  { value: "creative_workshop", label: "Workshop" },
];

const LEFT_WALL_OPTIONS: Array<{ value: LeftWallFeature; label: string }> = [
  { value: "acoustic_panels", label: "Acoustic Panels" },
  { value: "window_cityscape", label: "City Window" },
  { value: "bookshelf", label: "Bookshelf" },
  { value: "whiteboard_charts", label: "Whiteboard" },
  { value: "diploma_frames", label: "Diplomas" },
  { value: "server_rack", label: "Server Rack" },
];

const RIGHT_WALL_OPTIONS: Array<{ value: RightWallFeature; label: string }> = [
  { value: "ring_light_camera", label: "Ring Light" },
  { value: "wall_monitor_graphs", label: "Chart Monitor" },
  { value: "neon_sign", label: "Neon Sign" },
  { value: "anatomical_poster", label: "Anatomy Chart" },
  { value: "hanging_plants", label: "Plants Shelf" },
  { value: "pegboard_tools", label: "Tool Pegboard" },
];

const DESK_PROP_OPTIONS: Array<{ value: DeskLeftProp; label: string }> = [
  { value: "coffee_mug", label: "Coffee Mug" },
  { value: "podcast_mic", label: "Podcast Mic" },
  { value: "stacked_books", label: "Books" },
  { value: "microscope", label: "Microscope" },
  { value: "mini_plant", label: "Mini Plant" },
  { value: "calculator_ledger", label: "Calculator" },
];

const DESK_DEVICE_OPTIONS: Array<{ value: DeskDevice; label: string }> = [
  { value: "purple_laptop", label: "Laptop" },
  { value: "dual_monitors", label: "Dual Monitors" },
  { value: "trading_terminal", label: "Trading Screen" },
  { value: "drawing_tablet", label: "Drawing Tablet" },
  { value: "medical_monitor", label: "ECG Monitor" },
  { value: "open_manuscript", label: "Manuscript" },
];

const DEFAULT_OUTFIT: OutfitBlueprint = {
  baseGarment: "hoodie",
  primaryColor: "#5B21B6",
  secondaryColor: "#7C3AED",
  accentColor: "#F59E0B",
  chestDetail: "none",
};

const DEFAULT_OFFICE: OfficeBlueprint = {
  roomMood: "warm_studio",
  wallColor: "#1B1133",
  ambientGlowColor: "#8B5CF6",
  leftWallFeature: "acoustic_panels",
  rightWallFeature: "ring_light_camera",
  deskLeftProp: "podcast_mic",
  deskDevice: "purple_laptop",
};

const PRESETS: Array<{
  label: string;
  name: string;
  role: string;
  outfit: OutfitBlueprint;
  office: OfficeBlueprint;
}> = [
  {
    label: "Content Creator",
    name: "Creator Kong",
    role: "YouTube & Reels Strategist",
    outfit: {
      baseGarment: "hoodie",
      primaryColor: "#5B21B6",
      secondaryColor: "#A78BFA",
      accentColor: "#F59E0B",
      chestDetail: "none",
    },
    office: {
      roomMood: "warm_studio",
      wallColor: "#1B1133",
      ambientGlowColor: "#F59E0B",
      leftWallFeature: "acoustic_panels",
      rightWallFeature: "ring_light_camera",
      deskLeftProp: "podcast_mic",
      deskDevice: "purple_laptop",
    },
  },
  {
    label: "Lawyer",
    name: "Counselor Kong",
    role: "Corporate & Contract Lawyer",
    outfit: {
      baseGarment: "suit_tie",
      primaryColor: "#1E293B",
      secondaryColor: "#F1F5F9",
      accentColor: "#B91C1C",
      chestDetail: "tie",
    },
    office: {
      roomMood: "modern_corporate",
      wallColor: "#181426",
      ambientGlowColor: "#D97706",
      leftWallFeature: "diploma_frames",
      rightWallFeature: "hanging_plants",
      deskLeftProp: "stacked_books",
      deskDevice: "dual_monitors",
    },
  },
  {
    label: "Doctor",
    name: "Dr. Gorilla",
    role: "Physician & Health Advisor",
    outfit: {
      baseGarment: "lab_coat",
      primaryColor: "#E2E8F0",
      secondaryColor: "#0EA5E9",
      accentColor: "#38BDF8",
      chestDetail: "stethoscope",
    },
    office: {
      roomMood: "clean_clinic",
      wallColor: "#122430",
      ambientGlowColor: "#38BDF8",
      leftWallFeature: "diploma_frames",
      rightWallFeature: "anatomical_poster",
      deskLeftProp: "microscope",
      deskDevice: "medical_monitor",
    },
  },
  {
    label: "Crypto Trader",
    name: "Quant Kong",
    role: "Crypto & Markets Strategist",
    outfit: {
      baseGarment: "cyber_jacket",
      primaryColor: "#18181B",
      secondaryColor: "#27272A",
      accentColor: "#22C55E",
      chestDetail: "pocket_square",
    },
    office: {
      roomMood: "cyber_tech",
      wallColor: "#0E131F",
      ambientGlowColor: "#22C55E",
      leftWallFeature: "window_cityscape",
      rightWallFeature: "wall_monitor_graphs",
      deskLeftProp: "calculator_ledger",
      deskDevice: "trading_terminal",
    },
  },
  {
    label: "Architect",
    name: "Studio Architect",
    role: "Architect & Spatial Designer",
    outfit: {
      baseGarment: "tshirt_blazer",
      primaryColor: "#334155",
      secondaryColor: "#F8FAFC",
      accentColor: "#F59E0B",
      chestDetail: "id_badge",
    },
    office: {
      roomMood: "creative_workshop",
      wallColor: "#1D1B26",
      ambientGlowColor: "#F59E0B",
      leftWallFeature: "whiteboard_charts",
      rightWallFeature: "pegboard_tools",
      deskLeftProp: "mini_plant",
      deskDevice: "drawing_tablet",
    },
  },
  {
    label: "Chef",
    name: "Chef Kong",
    role: "Executive Culinary Chef",
    outfit: {
      baseGarment: "chef_uniform",
      primaryColor: "#F1F5F9",
      secondaryColor: "#E2E8F0",
      accentColor: "#EA580C",
      chestDetail: "none",
    },
    office: {
      roomMood: "creative_workshop",
      wallColor: "#24191F",
      ambientGlowColor: "#F97316",
      leftWallFeature: "bookshelf",
      rightWallFeature: "pegboard_tools",
      deskLeftProp: "coffee_mug",
      deskDevice: "open_manuscript",
    },
  },
  {
    label: "Gamer",
    name: "Apex Gamer",
    role: "Esports Coach & Streamer",
    outfit: {
      baseGarment: "cyber_hacker",
      primaryColor: "#0F172A",
      secondaryColor: "#1E1B4B",
      accentColor: "#06B6D4",
      chestDetail: "none",
    },
    office: {
      roomMood: "cyber_tech",
      wallColor: "#0F0C24",
      ambientGlowColor: "#A855F7",
      leftWallFeature: "server_rack",
      rightWallFeature: "neon_sign",
      deskLeftProp: "coffee_mug",
      deskDevice: "dual_monitors",
    },
  },
  {
    label: "Teacher",
    name: "Prof. Gorilla",
    role: "Educator & Psychologist",
    outfit: {
      baseGarment: "academic_blazer",
      primaryColor: "#3F4A3C",
      secondaryColor: "#F8FAFC",
      accentColor: "#D97706",
      chestDetail: "bowtie",
    },
    office: {
      roomMood: "cozy_library",
      wallColor: "#1F1724",
      ambientGlowColor: "#F59E0B",
      leftWallFeature: "bookshelf",
      rightWallFeature: "hanging_plants",
      deskLeftProp: "stacked_books",
      deskDevice: "open_manuscript",
    },
  },
  {
    label: "Royal Judge",
    name: "Justice Kong",
    role: "Supreme Judge & Arbitrator",
    outfit: {
      baseGarment: "royal_robe",
      primaryColor: "#3B0764",
      secondaryColor: "#F8FAFC",
      accentColor: "#F59E0B",
      chestDetail: "none",
    },
    office: {
      roomMood: "cozy_library",
      wallColor: "#1A1026",
      ambientGlowColor: "#F59E0B",
      leftWallFeature: "diploma_frames",
      rightWallFeature: "hanging_plants",
      deskLeftProp: "stacked_books",
      deskDevice: "open_manuscript",
    },
  },
];

function mapLegacyOutfit(g: BaseGarment): OutfitType {
  if (
    g === "suit_tie" ||
    g === "tshirt_blazer" ||
    g === "sweater_vest" ||
    g === "royal_robe" ||
    g === "academic_blazer"
  ) {
    return "suit";
  }
  if (g === "lab_coat") return "labcoat";
  if (g === "chef_uniform") return "chef";
  if (g === "cyber_jacket" || g === "cyber_hacker" || g === "tactical_vest") return "cyber";
  return "hoodie";
}

function mapLegacyTheme(mood: RoomMood): WorkspaceTheme {
  if (mood === "cyber_tech") return "coder";
  if (mood === "clean_clinic") return "medical";
  if (mood === "cozy_library") return "academic";
  if (mood === "modern_corporate") return "office";
  return "creator";
}

/** Compact 24x24 pixel-art thumbnail preview of the generated jobEmblem */
function JobEmblemBadge({ emblem }: { emblem: JobEmblemMatrix }) {
  const ref = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const sig = `${emblem.name}:${emblem.pixels.join("").slice(0, 32)}:${emblem.pixels.length}`;
    const src = renderPixelMatrixToCanvas(
      `preview-emblem:${sig}`,
      emblem.pixels,
      emblem.palette,
      emblem.width || 24,
      emblem.height || 24
    );
    ctx.drawImage(src, 0, 0, canvas.width, canvas.height);
  }, [emblem]);

  return (
    <div
      className="flex items-center gap-1.5 px-2 py-1 rounded bg-[#1A122B] border border-[#8B5CF6]/25 shrink-0"
      title={`${emblem.name} (${emblem.placement})`}
    >
      <canvas ref={ref} width={24} height={24} className="w-5 h-5 block pixelated" />
      <span className="text-[10px] text-[#FDE68A] max-w-[92px] truncate">{emblem.name}</span>
    </div>
  );
}

/** Compact live 16:9 canvas preview of the actual Gorilla wearing the draft blueprint */
function BlueprintLivePreview({
  outfit,
  office,
  jobEmblem,
  sprites,
  armPivots,
  spritesReady,
  calibration,
}: {
  outfit: OutfitBlueprint;
  office: OfficeBlueprint;
  jobEmblem?: JobEmblemMatrix;
  sprites: SpriteCanvasMap;
  armPivots: SpritePivotMap;
  spritesReady: boolean;
  calibration: CalibrationConfig;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef({
    outfit,
    office,
    jobEmblem,
    sprites,
    armPivots,
    spritesReady,
    calibration,
  });
  stateRef.current = {
    outfit,
    office,
    jobEmblem,
    sprites,
    armPivots,
    spritesReady,
    calibration,
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const W = 640;
    const H = 360;
    const scale = 0.95;
    const ox = Math.round((W - 315 * scale) / 2);
    const oy = Math.round(H - 336 * scale + 6);

    let rafId = 0;
    let nextBlink = performance.now() + 2400;
    let blinkUntil = 0;

    const draw = (now: number) => {
      const s = stateRef.current;
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, W, H);

      const bg = getPixelOfficeBackground(
        s.office,
        s.outfit.primaryColor,
        s.outfit.accentColor
      );
      ctx.drawImage(bg, 0, 0, W, H);
      drawAnimatedOfficeDetails(ctx, s.office, s.outfit.accentColor, now, 2);

      if (s.spritesReady) {
        const cal = s.calibration;
        const breathe = Math.floor(now / 1500) % 2 === 0 ? 0 : 1;
        if (now >= nextBlink) {
          blinkUntil = now + 140;
          nextBlink = now + 3100 + Math.random() * 1800;
        }
        const isBlink = now < blinkUntil;

        ctx.fillStyle = "rgba(7, 3, 14, 0.54)";
        ctx.fillRect(ox + 12, H - 12, 315 * scale - 18, 14);

        ctx.save();
        ctx.translate(ox, oy);
        ctx.scale(scale, scale);

        const torso = getCleanTorsoSprite(s.sprites.torsoHoodie, s.outfit, s.jobEmblem);
        if (torso) {
          ctx.drawImage(
            torso,
            Math.round(cal.torso.x),
            Math.round(cal.torso.y + breathe),
            Math.round(torso.width * cal.torso.scale),
            Math.round(torso.height * cal.torso.scale)
          );
        }

        // Head + eyes + mouth (clean & accessory-free by default)
        ctx.save();
        ctx.translate(
          Math.round(cal.head.x),
          Math.round(cal.head.y + breathe)
        );
        if (s.sprites.headBlank) {
          ctx.drawImage(
            s.sprites.headBlank,
            0,
            0,
            Math.round(s.sprites.headBlank.width * cal.head.scale),
            Math.round(s.sprites.headBlank.height * cal.head.scale)
          );
        }
        const eyes = isBlink ? s.sprites.eyesBlink : s.sprites.eyesNormal;
        if (eyes) {
          ctx.drawImage(
            eyes,
            Math.round(cal.eyes.x * cal.head.scale),
            Math.round(cal.eyes.y * cal.head.scale),
            Math.round(eyes.width * cal.eyes.scale * cal.head.scale),
            Math.round(eyes.height * cal.eyes.scale * cal.head.scale)
          );
        }
        if (s.sprites.mouthNeutral) {
          ctx.drawImage(
            s.sprites.mouthNeutral,
            Math.round(cal.mouth.x * cal.head.scale),
            Math.round(cal.mouth.y * cal.head.scale),
            Math.round(s.sprites.mouthNeutral.width * cal.mouth.scale * cal.head.scale),
            Math.round(s.sprites.mouthNeutral.height * cal.mouth.scale * cal.head.scale)
          );
        }
        ctx.restore();

        // Desk
        if (s.sprites.deskAndLaptop) {
          ctx.drawImage(
            s.sprites.deskAndLaptop,
            Math.round(cal.desk.x),
            Math.round(cal.desk.y),
            Math.round(s.sprites.deskAndLaptop.width * cal.desk.scale),
            Math.round(s.sprites.deskAndLaptop.height * cal.desk.scale)
          );
        }

        if (s.jobEmblem && s.jobEmblem.placement === "desk") {
          const emb = s.jobEmblem;
          const sig = `${emb.name}:${emb.pixels.join("").slice(0, 32)}:${emb.pixels.length}`;
          const embCanvas = renderPixelMatrixToCanvas(
            `preview-emblem:${sig}`,
            emb.pixels,
            emb.palette,
            emb.width || 24,
            emb.height || 24
          );
          const embScale = 2.2 * cal.desk.scale;
          ctx.drawImage(
            embCanvas,
            Math.round(cal.desk.x + 246 * cal.desk.scale),
            Math.round(cal.desk.y + 18 * cal.desk.scale),
            Math.round(embCanvas.width * embScale),
            Math.round(embCanvas.height * embScale)
          );
        }

        // Arm (armTyping1 resting pose with 3-tone matched sleeve + cuff!)
        const sh = cal[ARM_SHOULDER_MAP.armTyping1];
        const piv = s.armPivots.armTyping1 ?? { x: 40, y: 22 };
        const arm = getMatchedArmSprite("armTyping1", s.sprites.armTyping1, s.outfit);
        if (arm) {
          ctx.save();
          ctx.translate(
            Math.round(sh.x + cal.armTyping.x),
            Math.round(sh.y + cal.armTyping.y + breathe)
          );
          ctx.drawImage(
            arm,
            Math.round(-piv.x * cal.armTyping.scale),
            Math.round(-piv.y * cal.armTyping.scale),
            Math.round(arm.width * cal.armTyping.scale),
            Math.round(arm.height * cal.armTyping.scale)
          );
          ctx.restore();
        }

        ctx.restore();
      }

      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, []);

  return (
    <div className="relative w-full aspect-video rounded-lg overflow-hidden border border-[#8B5CF6]/30 bg-[#0B0617] shadow-lg">
      <canvas ref={canvasRef} width={640} height={360} className="w-full h-full block pixelated" />
      <div className="pointer-events-none absolute inset-0 stage-scanlines opacity-35" />
    </div>
  );
}

export function CreateAgentModal({
  open,
  onClose,
  onCreate,
  sprites,
  armPivots,
  spritesReady,
  calibration,
}: CreateAgentModalProps) {
  const [name, setName] = useState("");
  const [role, setRole] = useState("");
  const [description, setDescription] = useState("");
  const [systemPrompt, setSystemPrompt] = useState("");
  const [starterPrompts, setStarterPrompts] = useState<string[]>([]);
  const [outfit, setOutfit] = useState<OutfitBlueprint>(DEFAULT_OUTFIT);
  const [office, setOffice] = useState<OfficeBlueprint>(DEFAULT_OFFICE);
  const [jobEmblem, setJobEmblem] = useState<JobEmblemMatrix | undefined>(undefined);
  const [hasDesigned, setHasDesigned] = useState(false);
  const [designing, setDesigning] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const resetForm = () => {
    setName("");
    setRole("");
    setDescription("");
    setSystemPrompt("");
    setStarterPrompts([]);
    setOutfit(DEFAULT_OUTFIT);
    setOffice(DEFAULT_OFFICE);
    setJobEmblem(undefined);
    setHasDesigned(false);
    setDesigning(false);
    setError(null);
  };

  const applyPreset = (p: (typeof PRESETS)[number]) => {
    setName(p.name);
    setRole(p.role);
    setOutfit({ ...p.outfit });
    setOffice({ ...p.office });
    setJobEmblem(undefined);
    setHasDesigned(false);
    setError(null);
  };

  const runGeminiArchitect = async (isRestyle: boolean) => {
    const cleanName = name.trim();
    const cleanRole = role.trim();
    if (!cleanName || !cleanRole) {
      setError("Enter both an Agent Name and a Profession / Role first.");
      return;
    }

    setDesigning(true);
    setError(null);

    try {
      const resp = await fetch("/api/design-agent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: cleanName,
          role: cleanRole,
          description: description.trim(),
          restyle: isRestyle,
          previousPalette: isRestyle
            ? `${outfit.baseGarment} ${outfit.primaryColor}/${outfit.accentColor}, ${office.roomMood}`
            : undefined,
        }),
      });

      const data = (await resp.json()) as {
        error?: string;
        systemPrompt?: string;
        starterPrompts?: string[];
        outfitBlueprint?: OutfitBlueprint;
        officeBlueprint?: OfficeBlueprint;
        jobEmblem?: JobEmblemMatrix;
      };

      if (!resp.ok || !data.outfitBlueprint || !data.officeBlueprint) {
        setError(data.error || "Could not generate blueprint from Gemini.");
        setDesigning(false);
        return;
      }

      setOutfit(data.outfitBlueprint);
      setOffice(data.officeBlueprint);
      setJobEmblem(data.jobEmblem);
      if (data.systemPrompt) setSystemPrompt(data.systemPrompt);
      if (Array.isArray(data.starterPrompts)) setStarterPrompts(data.starterPrompts);
      setHasDesigned(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Network error contacting /api/design-agent.");
    } finally {
      setDesigning(false);
    }
  };

  const handleSave = () => {
    const cleanName = name.trim() || "Custom Agent";
    const cleanRole = role.trim() || "AI Specialist";
    const isPersian = /[\u0600-\u06FF]/.test(cleanName + cleanRole + description);

    const finalPrompt =
      systemPrompt.trim() ||
      description.trim() ||
      `You are ${cleanName}, an expert ${cleanRole}. Respond clearly and concisely in the exact language the user writes in (Persian or English).`;

    const finalStarters =
      starterPrompts.length > 0
        ? starterPrompts
        : isPersian
        ? [
            `به عنوان ${cleanRole} یک پیشنهاد کاربردی بده`,
            "یک برنامه عملیاتی ۳ مرحله‌ای بچین",
            "نکته کلیدی موفقیت در این حوزه چیه؟",
          ]
        : [
            `Give me a sharp first strategy as a ${cleanRole}`,
            "Outline a quick 3-step action plan for today",
            "What is the #1 mistake people make here?",
          ];

    const newAgent: AgentProfile = {
      id: `agent-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      name: cleanName,
      role: cleanRole,
      systemPrompt: finalPrompt,
      outfitType: mapLegacyOutfit(outfit.baseGarment),
      primaryColor: outfit.primaryColor,
      accentColor: outfit.accentColor,
      workspaceTheme: mapLegacyTheme(office.roomMood),
      deskProps: [],
      accessories: {
        headphones: false,
        sunglasses: false,
      },
      outfitBlueprint: { ...outfit },
      officeBlueprint: { ...office },
      jobEmblem: jobEmblem ? { ...jobEmblem } : undefined,
      equippedAccessories: [],
      accessoryOffsets: {},
      createdAt: Date.now(),
      starterPrompts: finalStarters,
    };

    onCreate(newAgent);
    resetForm();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5">
      <div
        className="fixed inset-0 bg-black/75 backdrop-blur-sm"
        onClick={() => !designing && onClose()}
        aria-hidden="true"
      />
      <div className="relative z-10 w-full max-w-4xl max-h-[92vh] rounded-xl bg-[#1A122B] border border-[#8B5CF6]/30 shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-[#8B5CF6]/15 flex items-center justify-between shrink-0">
          <div>
            <h2 className="text-base font-bold text-[#F3EEFF]">Create New Agent</h2>
            <p className="text-xs text-[#9F8EC9] mt-0.5">
              Cohesive 16-bit outfit &amp; layered pixel office tailored by Gemini.
            </p>
          </div>
          <button
            type="button"
            disabled={designing}
            onClick={() => {
              resetForm();
              onClose();
            }}
            className="p-1.5 rounded-lg text-[#9F8EC9] hover:text-white hover:bg-[#8B5CF6]/15 cursor-pointer disabled:opacity-40"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 min-h-0 overflow-y-auto studio-scroll p-5">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* LEFT: Identity + Architect + Manual Overrides */}
            <div className="lg:col-span-7 space-y-4">
              {/* Quick Presets */}
              <div>
                <span className="block text-[11px] font-medium text-[#9F8EC9] mb-1.5">
                  Quick profession presets
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {PRESETS.map((p) => (
                    <button
                      key={p.label}
                      type="button"
                      onClick={() => applyPreset(p)}
                      className="px-2.5 py-1 rounded-md bg-[#0F0A1A] border border-[#8B5CF6]/20 hover:border-[#F59E0B]/60 text-[11px] text-[#DDD6FE] cursor-pointer transition-colors"
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Name & Role */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#C4B5FD] mb-1">
                    Agent Name
                  </label>
                  <input
                    type="text"
                    dir="auto"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. وکیل هوشمند or Counselor Kong"
                    className="w-full px-3 py-2 rounded-lg bg-[#0F0A1A] border border-[#8B5CF6]/25 focus:border-[#8B5CF6] outline-none text-sm text-[#F3EEFF] placeholder:text-[#6B5B95]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#C4B5FD] mb-1">
                    Profession / Role
                  </label>
                  <input
                    type="text"
                    dir="auto"
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                    placeholder="e.g. Lawyer, Architect, Trader, Chef"
                    className="w-full px-3 py-2 rounded-lg bg-[#0F0A1A] border border-[#8B5CF6]/25 focus:border-[#8B5CF6] outline-none text-sm text-[#F3EEFF] placeholder:text-[#6B5B95]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#C4B5FD] mb-1">
                  Extra Notes (optional)
                </label>
                <textarea
                  rows={2}
                  dir="auto"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Tone, expertise, or aesthetic preferences..."
                  className="w-full px-3 py-2 rounded-lg bg-[#0F0A1A] border border-[#8B5CF6]/25 focus:border-[#8B5CF6] outline-none text-sm text-[#F3EEFF] placeholder:text-[#6B5B95] resize-none"
                />
              </div>

              {/* Architect Buttons */}
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={designing || !name.trim() || !role.trim()}
                  onClick={() => runGeminiArchitect(false)}
                  className="px-3.5 py-2 rounded-lg bg-[#8B5CF6] hover:bg-[#7C3AED] disabled:opacity-50 text-white text-xs font-semibold flex items-center gap-2 cursor-pointer transition-colors"
                >
                  {designing ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="w-3.5 h-3.5 text-[#FDE68A]" />
                  )}
                  <span>{designing ? "Designing Look..." : "Auto-Design Outfit & Office"}</span>
                </button>
                <button
                  type="button"
                  disabled={designing || !name.trim() || !role.trim()}
                  onClick={() => runGeminiArchitect(true)}
                  className="px-3.5 py-2 rounded-lg bg-[#0F0A1A] hover:bg-[#23183A] border border-[#F59E0B]/45 disabled:opacity-50 text-[#FDE68A] text-xs font-medium flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  <Dices className="w-3.5 h-3.5" />
                  <span>Re-style Outfit &amp; Office</span>
                </button>
              </div>

              {error && (
                <div className="p-2.5 rounded-lg bg-rose-500/10 border border-rose-500/35 text-xs text-rose-200 flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                  <p>{error}</p>
                </div>
              )}

              {/* Manual Outfit & Office Overrides */}
              <div className="p-3.5 rounded-lg bg-[#0F0A1A]/70 border border-[#8B5CF6]/15 space-y-3">
                <div className="text-[11px] font-semibold text-[#C4B5FD]">
                  Outfit &amp; Office Overrides
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  <div>
                    <label className="block text-[10px] text-[#9F8EC9] mb-1">Garment</label>
                    <select
                      value={outfit.baseGarment}
                      onChange={(e) =>
                        setOutfit((o) => ({ ...o, baseGarment: e.target.value as BaseGarment }))
                      }
                      className="w-full px-2 py-1.5 rounded bg-[#1A122B] border border-[#8B5CF6]/25 text-xs text-[#F3EEFF]"
                    >
                      {GARMENT_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] text-[#9F8EC9] mb-1">Chest Detail</label>
                    <select
                      value={outfit.chestDetail}
                      onChange={(e) =>
                        setOutfit((o) => ({ ...o, chestDetail: e.target.value as ChestDetail }))
                      }
                      className="w-full px-2 py-1.5 rounded bg-[#1A122B] border border-[#8B5CF6]/25 text-xs text-[#F3EEFF]"
                    >
                      {CHEST_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] text-[#9F8EC9] mb-1">Room Mood</label>
                    <select
                      value={office.roomMood}
                      onChange={(e) =>
                        setOffice((f) => ({ ...f, roomMood: e.target.value as RoomMood }))
                      }
                      className="w-full px-2 py-1.5 rounded bg-[#1A122B] border border-[#8B5CF6]/25 text-xs text-[#F3EEFF]"
                    >
                      {MOOD_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <div>
                    <label className="block text-[10px] text-[#9F8EC9] mb-1">Left Wall</label>
                    <select
                      value={office.leftWallFeature}
                      onChange={(e) =>
                        setOffice((f) => ({
                          ...f,
                          leftWallFeature: e.target.value as LeftWallFeature,
                        }))
                      }
                      className="w-full px-1.5 py-1.5 rounded bg-[#1A122B] border border-[#8B5CF6]/25 text-[11px] text-[#F3EEFF]"
                    >
                      {LEFT_WALL_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] text-[#9F8EC9] mb-1">Right Wall</label>
                    <select
                      value={office.rightWallFeature}
                      onChange={(e) =>
                        setOffice((f) => ({
                          ...f,
                          rightWallFeature: e.target.value as RightWallFeature,
                        }))
                      }
                      className="w-full px-1.5 py-1.5 rounded bg-[#1A122B] border border-[#8B5CF6]/25 text-[11px] text-[#F3EEFF]"
                    >
                      {RIGHT_WALL_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] text-[#9F8EC9] mb-1">Left Prop</label>
                    <select
                      value={office.deskLeftProp}
                      onChange={(e) =>
                        setOffice((f) => ({
                          ...f,
                          deskLeftProp: e.target.value as DeskLeftProp,
                        }))
                      }
                      className="w-full px-1.5 py-1.5 rounded bg-[#1A122B] border border-[#8B5CF6]/25 text-[11px] text-[#F3EEFF]"
                    >
                      {DESK_PROP_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] text-[#9F8EC9] mb-1">Desk Device</label>
                    <select
                      value={office.deskDevice}
                      onChange={(e) =>
                        setOffice((f) => ({
                          ...f,
                          deskDevice: e.target.value as DeskDevice,
                        }))
                      }
                      className="w-full px-1.5 py-1.5 rounded bg-[#1A122B] border border-[#8B5CF6]/25 text-[11px] text-[#F3EEFF]"
                    >
                      {DESK_DEVICE_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Color Palette Pickers */}
                <div className="grid grid-cols-5 gap-2">
                  <div>
                    <label className="block text-[10px] text-[#9F8EC9] mb-1">Primary</label>
                    <input
                      type="color"
                      value={outfit.primaryColor}
                      onChange={(e) => setOutfit((o) => ({ ...o, primaryColor: e.target.value }))}
                      className="w-full h-7 rounded bg-[#1A122B] border border-[#8B5CF6]/25 cursor-pointer"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-[#9F8EC9] mb-1">Secondary</label>
                    <input
                      type="color"
                      value={outfit.secondaryColor}
                      onChange={(e) =>
                        setOutfit((o) => ({ ...o, secondaryColor: e.target.value }))
                      }
                      className="w-full h-7 rounded bg-[#1A122B] border border-[#8B5CF6]/25 cursor-pointer"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-[#9F8EC9] mb-1">Accent</label>
                    <input
                      type="color"
                      value={outfit.accentColor}
                      onChange={(e) => setOutfit((o) => ({ ...o, accentColor: e.target.value }))}
                      className="w-full h-7 rounded bg-[#1A122B] border border-[#8B5CF6]/25 cursor-pointer"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-[#9F8EC9] mb-1">Wall</label>
                    <input
                      type="color"
                      value={office.wallColor}
                      onChange={(e) => setOffice((f) => ({ ...f, wallColor: e.target.value }))}
                      className="w-full h-7 rounded bg-[#1A122B] border border-[#8B5CF6]/25 cursor-pointer"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-[#9F8EC9] mb-1">Glow</label>
                    <input
                      type="color"
                      value={office.ambientGlowColor}
                      onChange={(e) =>
                        setOffice((f) => ({ ...f, ambientGlowColor: e.target.value }))
                      }
                      className="w-full h-7 rounded bg-[#1A122B] border border-[#8B5CF6]/25 cursor-pointer"
                    />
                  </div>
                </div>

                <p className="text-[11px] text-[#9F8EC9] pt-0.5">
                  All accessories start OFF. Toggle them manually anytime in the Accessories drawer.
                </p>
              </div>
            </div>

            {/* RIGHT: Live 16-bit Gorilla + Office Preview */}
            <div className="lg:col-span-5 flex flex-col gap-3">
              <div className="text-[11px] font-semibold text-[#C4B5FD] flex items-center justify-between">
                <span>Live Preview</span>
                <span className="text-[#9F8EC9] font-normal">
                  {hasDesigned ? "Generated Blueprint" : "Real-time 16-bit Buffer"}
                </span>
              </div>

              <BlueprintLivePreview
                outfit={outfit}
                office={office}
                jobEmblem={jobEmblem}
                sprites={sprites}
                armPivots={armPivots}
                spritesReady={spritesReady}
                calibration={calibration}
              />

              {/* Compact Blueprint Swatch Bar */}
              <div className="px-3 py-2 rounded-lg bg-[#0F0A1A] border border-[#8B5CF6]/15 flex items-center justify-between gap-2 text-[11px]">
                <span className="text-[#DDD6FE] truncate">
                  {outfit.baseGarment.replace(/_/g, " ")} · {outfit.chestDetail.replace(/_/g, " ")}
                </span>
                <div className="flex items-center gap-2 shrink-0">
                  {jobEmblem && <JobEmblemBadge emblem={jobEmblem} />}
                  <div className="flex items-center gap-1 shrink-0">
                    {[
                      outfit.primaryColor,
                      outfit.secondaryColor,
                      outfit.accentColor,
                      office.wallColor,
                      office.ambientGlowColor,
                    ].map((hex, i) => (
                      <span
                        key={i}
                        className="w-3.5 h-3.5 rounded-sm border border-white/20"
                        style={{ backgroundColor: hex }}
                        title={hex}
                      />
                    ))}
                  </div>
                </div>
              </div>

              {/* Persona Prompt Preview / Editor */}
              <div className="flex-1 flex flex-col min-h-[110px]">
                <label className="block text-[11px] font-medium text-[#9F8EC9] mb-1">
                  Persona System Prompt {hasDesigned && "(Generated)"}
                </label>
                <textarea
                  rows={4}
                  dir="auto"
                  value={systemPrompt}
                  onChange={(e) => setSystemPrompt(e.target.value)}
                  placeholder="Click Auto-Design Outfit & Office to generate a deep expert persona, or write your own..."
                  className="w-full flex-1 px-3 py-2 rounded-lg bg-[#0F0A1A] border border-[#8B5CF6]/20 focus:border-[#8B5CF6] outline-none text-xs text-[#DDD6FE] placeholder:text-[#6B5B95] resize-none leading-relaxed"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-[#8B5CF6]/15 flex items-center justify-between gap-2 shrink-0 bg-[#150E24]">
          <button
            type="button"
            disabled={designing}
            onClick={() => {
              resetForm();
              onClose();
            }}
            className="px-3.5 py-2 rounded-lg text-xs font-medium text-[#9F8EC9] hover:text-white cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={designing || !name.trim()}
            onClick={handleSave}
            className="px-4 py-2 rounded-lg bg-[#F59E0B] hover:bg-[#D97706] disabled:opacity-50 text-[#0F0A1A] text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <Check className="w-3.5 h-3.5" />
            <span>Save &amp; Launch Agent</span>
          </button>
        </div>
      </div>
    </div>
  );
}
