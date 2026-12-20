import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, ChevronUp, Copy, Eye, RotateCcw, Save, X } from "lucide-react";
import {
  ARM_NORMALIZED_PIVOTS,
  ARM_SHOULDER_MAP,
  DEFAULT_CALIBRATION,
  SPRITE_DISPLAY_ORDER,
} from "../lib/calibration";
import type { CalibrationConfig, PartOffset, SpriteCanvasMap } from "../types/workspace";
import type { StagePreviewMode } from "./GorillaStage";

interface SpriteCalibrationDrawerProps {
  open: boolean;
  onClose: () => void;
  calibration: CalibrationConfig;
  onChange: (next: CalibrationConfig) => void;
  onSaveToStorage: () => void;
  onPreviewMode: (mode: StagePreviewMode) => void;
  sprites: SpriteCanvasMap;
  sheetSize: { w: number; h: number } | null;
  detectedBoxesCount: number;
}

type PartKey =
  | "head"
  | "eyes"
  | "mouth"
  | "desk"
  | "armThinking"
  | "armTyping"
  | "armThumbsUp"
  | "torso"
  | "headphones"
  | "sunglasses";

function SpriteThumb({ canvas, label }: { canvas?: HTMLCanvasElement; label: string }) {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const out = ref.current;
    if (!out || !canvas) return;
    const ctx = out.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, out.width, out.height);
    ctx.imageSmoothingEnabled = false;
    const scale = Math.min((out.width - 8) / canvas.width, (out.height - 8) / canvas.height);
    const dw = Math.max(1, Math.round(canvas.width * scale));
    const dh = Math.max(1, Math.round(canvas.height * scale));
    const dx = Math.round((out.width - dw) / 2);
    const dy = Math.round((out.height - dh) / 2);
    ctx.drawImage(canvas, dx, dy, dw, dh);
  }, [canvas]);

  return (
    <div className="flex flex-col items-center gap-1 p-1.5 rounded-lg bg-[#0F0A1A] border border-[#8B5CF6]/15">
      <div
        className="w-full h-12 rounded flex items-center justify-center"
        style={{
          backgroundImage:
            "linear-gradient(45deg, #1f1730 25%, transparent 25%), linear-gradient(-45deg, #1f1730 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #1f1730 75%), linear-gradient(-45deg, transparent 75%, #1f1730 75%)",
          backgroundSize: "10px 10px",
          backgroundPosition: "0 0, 0 5px, 5px -5px, -5px 0px",
        }}
      >
        <canvas ref={ref} width={72} height={48} className="pixelated" />
      </div>
      <span className="text-[10px] text-[#A99BD1] truncate w-full text-center">{label}</span>
    </div>
  );
}

interface OffsetControlProps {
  title: string;
  part: PartOffset;
  showScale?: boolean;
  minX?: number;
  maxX?: number;
  minY?: number;
  maxY?: number;
  onUpdate: (field: keyof PartOffset, value: number) => void;
  onPreview?: () => void;
}

function OffsetControl({
  title,
  part,
  showScale = true,
  minX = -40,
  maxX = 280,
  minY = -40,
  maxY = 260,
  onUpdate,
  onPreview,
}: OffsetControlProps) {
  return (
    <div className="p-3 rounded-lg bg-[#0F0A1A] border border-[#8B5CF6]/15 space-y-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-[#F3EEFF] truncate">{title}</span>
        <div className="flex items-center gap-2 shrink-0">
          <span className="text-[10px] font-mono text-[#9F8EC9] tabular-nums">
            x:{part.x} y:{part.y}
            {showScale ? ` s:${part.scale.toFixed(2)}` : ""}
          </span>
          {onPreview && (
            <button
              type="button"
              onClick={onPreview}
              className="px-1.5 py-0.5 rounded bg-[#8B5CF6]/20 hover:bg-[#8B5CF6]/40 text-[10px] text-[#FDE68A] flex items-center gap-1 cursor-pointer"
              title={`Preview ${title}`}
            >
              <Eye className="w-3 h-3" />
              View
            </button>
          )}
        </div>
      </div>

      <div className={`grid gap-2.5 ${showScale ? "grid-cols-3" : "grid-cols-2"}`}>
        <div>
          <span className="block text-[10px] text-[#9F8EC9] mb-1">X px</span>
          <input
            type="range"
            min={minX}
            max={maxX}
            step={1}
            value={part.x}
            onChange={(e) => onUpdate("x", Number(e.target.value))}
            className="w-full studio-range"
          />
        </div>
        <div>
          <span className="block text-[10px] text-[#9F8EC9] mb-1">Y px</span>
          <input
            type="range"
            min={minY}
            max={maxY}
            step={1}
            value={part.y}
            onChange={(e) => onUpdate("y", Number(e.target.value))}
            className="w-full studio-range"
          />
        </div>
        {showScale && (
          <div>
            <span className="block text-[10px] text-[#9F8EC9] mb-1">Scale</span>
            <input
              type="range"
              min={0.5}
              max={1.35}
              step={0.01}
              value={part.scale}
              onChange={(e) => onUpdate("scale", Number(e.target.value))}
              className="w-full studio-range"
            />
          </div>
        )}
      </div>
    </div>
  );
}

export function SpriteCalibrationDrawer({
  open,
  onClose,
  calibration,
  onChange,
  onSaveToStorage,
  onPreviewMode,
  sprites,
  sheetSize,
  detectedBoxesCount,
}: SpriteCalibrationDrawerProps) {
  const [tab, setTab] = useState<"rig" | "atlas">("rig");
  const [showExtras, setShowExtras] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [copiedNotice, setCopiedNotice] = useState(false);
  const [jsonFallback, setJsonFallback] = useState<string | null>(null);

  if (!open) return null;

  const updatePart = (key: PartKey, field: keyof PartOffset, value: number) => {
    onChange({
      ...calibration,
      [key]: {
        ...calibration[key],
        [field]: value,
      },
    });
  };

  const handleSaveClick = () => {
    onSaveToStorage();
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 1800);
  };

  const handleCopyJson = async () => {
    const payload = {
      leftShoulder: calibration.leftShoulder,
      rightShoulder: calibration.rightShoulder,
      headOffset: calibration.head,
      eyesOffset: { x: calibration.eyes.x, y: calibration.eyes.y, scale: calibration.eyes.scale },
      mouthOffset: { x: calibration.mouth.x, y: calibration.mouth.y, scale: calibration.mouth.scale },
      deskOffset: calibration.desk,
      torsoOffset: calibration.torso,
      headphonesOffset: calibration.headphones,
      sunglassesOffset: calibration.sunglasses,
      armThinking: calibration.armThinking,
      armTyping: calibration.armTyping,
      armThumbsUp: calibration.armThumbsUp,
      armShoulderMap: ARM_SHOULDER_MAP,
      armNormalizedPivots: ARM_NORMALIZED_PIVOTS,
      chromaTolerance: calibration.chromaTolerance,
      despillStrength: calibration.despillStrength,
    };
    const jsonText = JSON.stringify(payload, null, 2);

    try {
      await navigator.clipboard.writeText(jsonText);
      setCopiedNotice(true);
      setJsonFallback(null);
      window.setTimeout(() => setCopiedNotice(false), 2000);
    } catch {
      // Fallback textarea inside drawer if clipboard permission is blocked in iframe
      setJsonFallback(jsonText);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end pointer-events-none">
      <aside className="pointer-events-auto relative z-10 w-full max-w-[380px] h-full bg-[#1A122B]/98 backdrop-blur-md border-l border-[#8B5CF6]/30 flex flex-col shadow-2xl">
        {/* Header */}
        <div className="px-5 py-4 border-b border-[#8B5CF6]/15 flex items-center justify-between">
          <div>
            <h2 className="text-sm font-bold text-[#F3EEFF]">Rig Calibration</h2>
            <p className="text-[11px] font-mono text-[#9F8EC9] mt-0.5 tabular-nums">
              5-layer armless rig · {sheetSize ? `${sheetSize.w}×${sheetSize.h}` : "..."} ·{" "}
              {detectedBoxesCount} parts
            </p>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => onChange(DEFAULT_CALIBRATION)}
              className="p-1.5 rounded-md text-[#C4B5FD] hover:text-[#F59E0B] hover:bg-[#8B5CF6]/15 cursor-pointer"
              title="Reset to default coordinates"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-md text-[#9F8EC9] hover:text-white hover:bg-[#8B5CF6]/15 cursor-pointer"
              aria-label="Close rig calibration"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Segmented tabs */}
        <div className="px-5 pt-3 pb-2">
          <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-[#0F0A1A]">
            <button
              type="button"
              onClick={() => setTab("rig")}
              className={`py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                tab === "rig" ? "bg-[#8B5CF6] text-white" : "text-[#A99BD1] hover:text-white"
              }`}
            >
              Part Anchors
            </button>
            <button
              type="button"
              onClick={() => setTab("atlas")}
              className={`py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                tab === "atlas" ? "bg-[#8B5CF6] text-white" : "text-[#A99BD1] hover:text-white"
              }`}
            >
              Cleaned Atlas ({SPRITE_DISPLAY_ORDER.length})
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto studio-scroll px-5 pb-4 space-y-3">
          {tab === "rig" ? (
            <>
              {/* Quick Shoulder Pivot Guide toggle */}
              <label className="flex items-center justify-between px-3 py-2.5 rounded-lg bg-[#0F0A1A] border border-[#8B5CF6]/20 cursor-pointer">
                <span className="text-xs text-[#DDD6FE]">Show shoulder pivot crosshair</span>
                <input
                  type="checkbox"
                  checked={calibration.showPivotGuides}
                  onChange={(e) =>
                    onChange({ ...calibration, showPivotGuides: e.target.checked })
                  }
                  className="accent-[#F59E0B]"
                />
              </label>

              {/* Core Requested Rig Controls */}
              <OffsetControl
                title="headOffset"
                part={calibration.head}
                showScale
                minX={20}
                maxX={160}
                minY={-30}
                maxY={80}
                onUpdate={(f, v) => updatePart("head", f, v)}
              />
              <OffsetControl
                title="eyesOffset"
                part={calibration.eyes}
                showScale={false}
                minX={0}
                maxX={100}
                minY={10}
                maxY={100}
                onUpdate={(f, v) => updatePart("eyes", f, v)}
              />
              <OffsetControl
                title="mouthOffset"
                part={calibration.mouth}
                showScale={false}
                minX={0}
                maxX={110}
                minY={30}
                maxY={130}
                onUpdate={(f, v) => updatePart("mouth", f, v)}
              />
              <OffsetControl
                title="deskOffset"
                part={calibration.desk}
                showScale
                minX={-60}
                maxX={60}
                minY={130}
                maxY={240}
                onUpdate={(f, v) => updatePart("desk", f, v)}
              />

              {/* Fixed Shoulder Pivots */}
              <div className="pt-1 text-[11px] font-medium text-[#38BDF8]">
                Shoulder Pivot Joints (Torso Space)
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div className="p-2.5 rounded-lg bg-[#0F0A1A] border border-[#38BDF8]/30 space-y-1.5">
                  <div className="flex justify-between text-[10px]">
                    <span className="font-semibold text-[#38BDF8]">Left</span>
                    <span className="font-mono text-[#9F8EC9] tabular-nums">
                      {calibration.leftShoulder.x},{calibration.leftShoulder.y}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={10}
                    max={150}
                    value={calibration.leftShoulder.x}
                    onChange={(e) =>
                      onChange({
                        ...calibration,
                        leftShoulder: { ...calibration.leftShoulder, x: Number(e.target.value) },
                      })
                    }
                    className="w-full studio-range"
                  />
                  <input
                    type="range"
                    min={60}
                    max={220}
                    value={calibration.leftShoulder.y}
                    onChange={(e) =>
                      onChange({
                        ...calibration,
                        leftShoulder: { ...calibration.leftShoulder, y: Number(e.target.value) },
                      })
                    }
                    className="w-full studio-range"
                  />
                </div>
                <div className="p-2.5 rounded-lg bg-[#0F0A1A] border border-[#34D399]/30 space-y-1.5">
                  <div className="flex justify-between text-[10px]">
                    <span className="font-semibold text-[#34D399]">Right</span>
                    <span className="font-mono text-[#9F8EC9] tabular-nums">
                      {calibration.rightShoulder.x},{calibration.rightShoulder.y}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={120}
                    max={280}
                    value={calibration.rightShoulder.x}
                    onChange={(e) =>
                      onChange({
                        ...calibration,
                        rightShoulder: { ...calibration.rightShoulder, x: Number(e.target.value) },
                      })
                    }
                    className="w-full studio-range"
                  />
                  <input
                    type="range"
                    min={60}
                    max={220}
                    value={calibration.rightShoulder.y}
                    onChange={(e) =>
                      onChange({
                        ...calibration,
                        rightShoulder: { ...calibration.rightShoulder, y: Number(e.target.value) },
                      })
                    }
                    className="w-full studio-range"
                  />
                </div>
              </div>

              {/* Dedicated Arm Offsets (Relative to Shoulder Pivot) */}
              <div className="pt-1 text-[11px] font-medium text-[#F59E0B]">
                Arm Offsets (Relative to Shoulder)
              </div>
              <OffsetControl
                title="armThinking (Right)"
                part={calibration.armThinking}
                showScale
                minX={-120}
                maxX={120}
                minY={-100}
                maxY={120}
                onUpdate={(f, v) => updatePart("armThinking", f, v)}
                onPreview={() => onPreviewMode("thinking")}
              />
              <OffsetControl
                title="armTyping (Left)"
                part={calibration.armTyping}
                showScale
                minX={-120}
                maxX={140}
                minY={-100}
                maxY={120}
                onUpdate={(f, v) => updatePart("armTyping", f, v)}
                onPreview={() => onPreviewMode("typing")}
              />
              <OffsetControl
                title="armThumbsUp (Left)"
                part={calibration.armThumbsUp}
                showScale
                minX={-80}
                maxX={180}
                minY={-100}
                maxY={120}
                onUpdate={(f, v) => updatePart("armThumbsUp", f, v)}
                onPreview={() => onPreviewMode("thumbsUp")}
              />

              {/* Collapsible Chroma & Extras */}
              <button
                type="button"
                onClick={() => setShowExtras((v) => !v)}
                className="w-full px-3 py-2 rounded-lg bg-[#0F0A1A] border border-[#8B5CF6]/15 text-xs text-[#C4B5FD] hover:text-white flex items-center justify-between cursor-pointer"
              >
                <span>Torso, Accessories & Chroma Key</span>
                {showExtras ? (
                  <ChevronUp className="w-4 h-4" />
                ) : (
                  <ChevronDown className="w-4 h-4" />
                )}
              </button>

              {showExtras && (
                <div className="space-y-3">
                  <OffsetControl
                    title="torsoHoodie"
                    part={calibration.torso}
                    showScale
                    minX={-20}
                    maxX={110}
                    minY={30}
                    maxY={150}
                    onUpdate={(f, v) => updatePart("torso", f, v)}
                  />
                  <OffsetControl
                    title="headphones"
                    part={calibration.headphones}
                    showScale
                    minX={-50}
                    maxX={40}
                    minY={-40}
                    maxY={40}
                    onUpdate={(f, v) => updatePart("headphones", f, v)}
                  />
                  <OffsetControl
                    title="sunglasses"
                    part={calibration.sunglasses}
                    showScale
                    minX={-10}
                    maxX={70}
                    minY={10}
                    maxY={90}
                    onUpdate={(f, v) => updatePart("sunglasses", f, v)}
                  />

                  <div className="p-3 rounded-lg bg-[#0F0A1A] border border-[#8B5CF6]/15 space-y-2.5">
                    <div className="space-y-1">
                      <div className="flex justify-between text-[11px] text-[#A99BD1]">
                        <span>Magenta Tolerance</span>
                        <span className="font-mono text-[#F59E0B] tabular-nums">
                          {calibration.chromaTolerance}
                        </span>
                      </div>
                      <input
                        type="range"
                        min={5}
                        max={65}
                        step={1}
                        value={calibration.chromaTolerance}
                        onChange={(e) =>
                          onChange({ ...calibration, chromaTolerance: Number(e.target.value) })
                        }
                        className="w-full studio-range"
                      />
                    </div>
                    <div className="space-y-1">
                      <div className="flex justify-between text-[11px] text-[#A99BD1]">
                        <span>Arm Edge Despill</span>
                        <span className="font-mono text-[#F59E0B] tabular-nums">
                          {Math.round(calibration.despillStrength * 100)}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={1}
                        step={0.02}
                        value={calibration.despillStrength}
                        onChange={(e) =>
                          onChange({ ...calibration, despillStrength: Number(e.target.value) })
                        }
                        className="w-full studio-range"
                      />
                    </div>
                  </div>
                </div>
              )}

              {jsonFallback && (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] text-[#F59E0B]">
                    <span>Select & copy coordinates JSON:</span>
                    <button
                      type="button"
                      onClick={() => setJsonFallback(null)}
                      className="text-[#A99BD1] hover:text-white cursor-pointer"
                    >
                      Dismiss
                    </button>
                  </div>
                  <textarea
                    readOnly
                    rows={8}
                    value={jsonFallback}
                    onFocus={(e) => e.currentTarget.select()}
                    className="w-full p-2.5 rounded-lg bg-[#0F0A1A] border border-[#F59E0B]/40 font-mono text-[10px] text-[#EFEAFF] outline-none resize-none"
                  />
                </div>
              )}
            </>
          ) : (
            <div className="grid grid-cols-3 gap-2">
              {SPRITE_DISPLAY_ORDER.map(({ key, label }) => (
                <SpriteThumb key={key} canvas={sprites[key]} label={label} />
              ))}
            </div>
          )}
        </div>

        {/* Sticky Footer: Save to localStorage + Copy Default Coordinates JSON */}
        <div className="p-4 border-t border-[#8B5CF6]/20 bg-[#140D23] space-y-2 shrink-0">
          <button
            type="button"
            onClick={handleSaveClick}
            className="w-full py-2.5 px-3 rounded-lg bg-[#8B5CF6] hover:bg-[#7C3AED] text-white text-xs font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            {savedNotice ? (
              <>
                <Check className="w-4 h-4 text-[#FDE68A]" />
                <span>Saved to localStorage!</span>
              </>
            ) : (
              <>
                <Save className="w-4 h-4" />
                <span>Save Calibration to localStorage</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleCopyJson}
            className="w-full py-2 px-3 rounded-lg bg-[#0F0A1A] hover:bg-[#23173A] border border-[#8B5CF6]/30 text-[#DDD6FE] text-xs font-medium flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            {copiedNotice ? (
              <>
                <Check className="w-3.5 h-3.5 text-[#34D399]" />
                <span>Copied Default Coordinates JSON!</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5 text-[#F59E0B]" />
                <span>Copy Default Coordinates JSON</span>
              </>
            )}
          </button>
        </div>
      </aside>
    </div>
  );
}
