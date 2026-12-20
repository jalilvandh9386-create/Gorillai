export type EmotionTag =
  | "NEUTRAL"
  | "HAPPY"
  | "EXCITED"
  | "LAUGH"
  | "SURPRISED"
  | "THINKING"
  | "APPROVE"
  | "CONFIDENT"
  | "FOCUSED"
  | "CONFUSED"
  | "WORRIED"
  | "SAD"
  | "ANGRY"
  | "TIRED"
  | "PROUD"
  | "LOVE";

export type SpriteKey =
  | "baseFullSeated"
  | "deskAndLaptop"
  | "chairBack"
  | "torsoHoodie"
  | "headBlank"
  | "headphones"
  | "sunglasses"
  | "armThinkingLeft"
  | "armThinking"
  | "armTyping1"
  | "armTyping2"
  | "armThumbsUp"
  | "eyesNormal"
  | "eyesBlink"
  | "eyesHappy"
  | "eyesSurprised"
  | "eyesAngry"
  | "mouthNeutral"
  | "mouthTalk"
  | "mouthLaugh"
  | "mouthSurprised"
  | "fxSparks"
  | "fxDots"
  | "fxCrown"
  | "fxAnger"
  | "fxSweat"
  | "fxHearts"
  | "fxZzz";

export interface SpriteRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface PivotPoint {
  x: number;
  y: number;
}

export type SpriteCanvasMap = Partial<Record<SpriteKey, HTMLCanvasElement>>;
export type SpritePivotMap = Partial<Record<SpriteKey, PivotPoint>>;

export interface PartOffset {
  x: number;
  y: number;
  scale: number;
}

export interface CalibrationConfig {
  chromaTolerance: number;
  despillStrength: number;
  showPivotGuides: boolean;
  /** Fixed shoulder anchor joints in the 315×336 character space */
  leftShoulder: PivotPoint;
  rightShoulder: PivotPoint;
  torso: PartOffset;
  head: PartOffset;
  eyes: PartOffset;
  mouth: PartOffset;
  headphones: PartOffset;
  sunglasses: PartOffset;
  desk: PartOffset;
  /** Offsets relative to the arm's assigned shoulder pivot */
  armThinking: PartOffset;
  armTyping: PartOffset;
  armThumbsUp: PartOffset;
}

export type OutfitType = "hoodie" | "suit" | "labcoat" | "chef" | "cyber";

export type WorkspaceTheme =
  | "creator"
  | "coder"
  | "trader"
  | "medical"
  | "academic"
  | "office";

export type DeskProp =
  | "mic"
  | "ringlight"
  | "coffee"
  | "camera"
  | "keyboard"
  | "books"
  | "bull"
  | "stethoscope"
  | "lamp"
  | "plant"
  | "chart"
  | "beaker"
  | "cupcake";

export type AccessorySlot = "head" | "face" | "neck" | "desk";
export type CustomAccessorySlot = "head" | "face" | "desk";

export interface CustomAccessory {
  id: string;
  name: string;
  slot: CustomAccessorySlot;
  prompt: string;
  width: number;
  height: number;
  /** Map of single character symbols -> hex color ('.' is always transparent) */
  palette: Record<string, string>;
  /** Array of 24 rows, each 24 characters long */
  pixels: string[];
  createdAt: number;
}

export interface AccessoryTransform {
  x: number;
  y: number;
  scale: number;
}

export type BaseGarment =
  | "suit_tie"
  | "hoodie"
  | "lab_coat"
  | "chef_uniform"
  | "tactical_vest"
  | "sweater_vest"
  | "cyber_jacket"
  | "cyber_hacker"
  | "tshirt_blazer"
  | "royal_robe"
  | "academic_blazer";

export type ChestDetail =
  | "gold_chain"
  | "tie"
  | "bowtie"
  | "stethoscope"
  | "id_badge"
  | "pocket_square"
  | "lapel_mic"
  | "none";

export interface OutfitBlueprint {
  baseGarment: BaseGarment;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  chestDetail: ChestDetail;
}

export type RoomMood =
  | "warm_studio"
  | "modern_corporate"
  | "cyber_tech"
  | "clean_clinic"
  | "cozy_library"
  | "creative_workshop";

export type LeftWallFeature =
  | "window_cityscape"
  | "bookshelf"
  | "whiteboard_charts"
  | "diploma_frames"
  | "acoustic_panels"
  | "server_rack";

export type RightWallFeature =
  | "wall_monitor_graphs"
  | "ring_light_camera"
  | "neon_sign"
  | "anatomical_poster"
  | "hanging_plants"
  | "pegboard_tools";

export type DeskLeftProp =
  | "coffee_mug"
  | "microscope"
  | "stacked_books"
  | "podcast_mic"
  | "mini_plant"
  | "calculator_ledger";

export type DeskDevice =
  | "purple_laptop"
  | "dual_monitors"
  | "trading_terminal"
  | "drawing_tablet"
  | "medical_monitor"
  | "open_manuscript";

export interface OfficeBlueprint {
  roomMood: RoomMood;
  wallColor: string;
  ambientGlowColor: string;
  leftWallFeature: LeftWallFeature;
  rightWallFeature: RightWallFeature;
  deskLeftProp: DeskLeftProp;
  deskDevice: DeskDevice;
}

export interface JobEmblemMatrix {
  name: string;
  placement: "desk" | "chest";
  width: number;
  height: number;
  palette: Record<string, string>;
  pixels: string[];
}

export interface AgentProfile {
  id: string;
  name: string;
  role: string;
  systemPrompt: string;
  outfitType: OutfitType;
  primaryColor: string;
  accentColor: string;
  workspaceTheme: WorkspaceTheme;
  deskProps: DeskProp[];
  accessories: {
    headphones: boolean;
    sunglasses: boolean;
  };
  /** Structured 16-bit pixel outfit blueprint (used by GarmentRenderer.ts) */
  outfitBlueprint?: OutfitBlueprint;
  /** Structured 16-bit pixel office blueprint (used by PixelArtBuilder.ts) */
  officeBlueprint?: OfficeBlueprint;
  /** One-time AI-generated 24x24 job-specific emblem/prop sprite matrix */
  jobEmblem?: JobEmblemMatrix;
  /** Equipped built-in and custom accessory IDs toggled ON for this agent */
  equippedAccessories?: string[];
  /** Per-agent (x, y, scale) overrides for individual equipped accessories */
  accessoryOffsets?: Record<string, AccessoryTransform>;
  isDefault?: boolean;
  createdAt: number;
  starterPrompts: string[];
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  emotion?: EmotionTag;
  createdAt: number;
  isError?: boolean;
}
