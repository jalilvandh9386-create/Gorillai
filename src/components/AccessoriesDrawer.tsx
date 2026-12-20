import { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  Backpack,
  Loader2,
  Move,
  Plus,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import {
  BUILT_IN_ACCESSORIES,
  renderPixelMatrixToCanvas,
  type BuiltInAccessory,
} from "../lib/accessories";
import type {
  AccessorySlot,
  CustomAccessory,
  CustomAccessorySlot,
  SpriteCanvasMap,
} from "../types/workspace";

interface AccessoriesDrawerProps {
  open: boolean;
  onClose: () => void;
  agentName: string;
  equippedIds: string[];
  customAccessories: CustomAccessory[];
  sprites: SpriteCanvasMap;
  onToggleAccessory: (id: string) => void;
  onAddCustomAccessory: (acc: CustomAccessory) => void;
  onDeleteCustomAccessory: (id: string) => void;
  onAlignAccessory: (id: string) => void;
}

const SLOT_GROUPS: Array<{ title: string; slots: AccessorySlot[] }> = [
  { title: "Head / Face Slot", slots: ["head", "face"] },
  { title: "Neck / Chest Slot", slots: ["neck"] },
  { title: "Desk Prop Slot", slots: ["desk"] },
];

const PROMPT_IDEAS: Array<{ label: string; name: string; slot: CustomAccessorySlot; prompt: string }> = [
  {
    label: "Wizard Hat",
    name: "Wizard Hat",
    slot: "head",
    prompt: "یک کلاه جادوگری بنفش با ستاره طلایی و لبه درخشان",
  },
  {
    label: "Cyber Monocle",
    name: "Cyber Monocle",
    slot: "face",
    prompt: "a glowing neon green cyber monocle with brass rim",
  },
  {
    label: "Crypto Ledger",
    name: "Crypto Ledger",
    slot: "desk",
    prompt: "a tiny pixel hardware crypto wallet with glowing cyan screen on desk",
  },
  {
    label: "Pirate Eyepatch",
    name: "Pirate Eyepatch",
    slot: "face",
    prompt: "a cool black leather pirate eyepatch with thin gold strap",
  },
];

function AccessoryPreviewThumb({
  sourceCanvas,
}: {
  sourceCanvas?: HTMLCanvasElement | null;
}) {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const out = ref.current;
    if (!out) return;
    const ctx = out.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, out.width, out.height);
    if (!sourceCanvas) return;
    ctx.imageSmoothingEnabled = false;
    const scale = Math.min(
      (out.width - 6) / sourceCanvas.width,
      (out.height - 6) / sourceCanvas.height
    );
    const dw = Math.max(1, Math.round(sourceCanvas.width * scale));
    const dh = Math.max(1, Math.round(sourceCanvas.height * scale));
    ctx.drawImage(
      sourceCanvas,
      Math.round((out.width - dw) / 2),
      Math.round((out.height - dh) / 2),
      dw,
      dh
    );
  }, [sourceCanvas]);

  return (
    <div
      className="w-11 h-11 rounded-md shrink-0 flex items-center justify-center border border-[#8B5CF6]/20"
      style={{
        backgroundImage:
          "linear-gradient(45deg, #1a122b 25%, #120b20 25%), linear-gradient(-45deg, #1a122b 25%, #120b20 25%), linear-gradient(45deg, #120b20 75%, #1a122b 75%), linear-gradient(-45deg, #120b20 75%, #1a122b 75%)",
        backgroundSize: "8px 8px",
        backgroundPosition: "0 0, 0 4px, 4px -4px, -4px 0px",
      }}
    >
      <canvas ref={ref} width={40} height={40} className="pixelated" />
    </div>
  );
}

function getBuiltInCanvas(
  item: BuiltInAccessory,
  sprites: SpriteCanvasMap
): HTMLCanvasElement | null {
  if (item.source === "sheet" && item.sheetKey) {
    return sprites[item.sheetKey] ?? null;
  }
  if (item.pixels && item.palette) {
    return renderPixelMatrixToCanvas(`builtin:${item.id}`, item.pixels, item.palette, 24, 24);
  }
  return null;
}

export function AccessoriesDrawer({
  open,
  onClose,
  agentName,
  equippedIds,
  customAccessories,
  sprites,
  onToggleAccessory,
  onAddCustomAccessory,
  onDeleteCustomAccessory,
  onAlignAccessory,
}: AccessoriesDrawerProps) {
  const [tab, setTab] = useState<"library" | "generate">("library");
  const [accName, setAccName] = useState("");
  const [slot, setSlot] = useState<CustomAccessorySlot>("head");
  const [prompt, setPrompt] = useState("");
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastCreated, setLastCreated] = useState<CustomAccessory | null>(null);

  if (!open) return null;

  const equippedSet = new Set(equippedIds);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!accName.trim() || !prompt.trim()) return;

    setGenerating(true);
    setError(null);
    setLastCreated(null);

    try {
      const resp = await fetch("/api/generate-accessory", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: accName.trim(),
          slot,
          prompt: prompt.trim(),
        }),
      });
      const data = (await resp.json()) as CustomAccessory & { error?: string };

      if (!resp.ok || !Array.isArray(data.pixels) || !data.palette) {
        setError(data.error || "Could not generate pixel accessory matrix.");
        setGenerating(false);
        return;
      }

      onAddCustomAccessory(data);
      setLastCreated(data);
      setAccName("");
      setPrompt("");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Network error while generating accessory."
      );
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end pointer-events-none">
      <aside className="pointer-events-auto relative z-10 w-full max-w-[390px] h-full bg-[#1A122B]/98 backdrop-blur-md border-l border-[#8B5CF6]/30 flex flex-col shadow-2xl">
        {/* Header */}
        <div className="px-5 py-4 border-b border-[#8B5CF6]/15 flex items-center justify-between">
          <div className="min-w-0">
            <h2 className="text-sm font-bold text-[#F3EEFF] flex items-center gap-2">
              <Backpack className="w-4 h-4 text-[#F59E0B]" />
              <span>Accessories</span>
            </h2>
            <p className="text-[11px] text-[#9F8EC9] mt-0.5 truncate" dir="auto">
              Active on {agentName} · {equippedIds.length} equipped
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-md text-[#9F8EC9] hover:text-white hover:bg-[#8B5CF6]/15 cursor-pointer"
            aria-label="Close accessories drawer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Segmented tabs */}
        <div className="px-5 pt-3 pb-2">
          <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-[#0F0A1A]">
            <button
              type="button"
              onClick={() => setTab("library")}
              className={`py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                tab === "library"
                  ? "bg-[#8B5CF6] text-white"
                  : "text-[#A99BD1] hover:text-white"
              }`}
            >
              Library ({BUILT_IN_ACCESSORIES.length + customAccessories.length})
            </button>
            <button
              type="button"
              onClick={() => setTab("generate")}
              className={`py-1.5 text-xs font-medium rounded-md transition-colors flex items-center justify-center gap-1 cursor-pointer ${
                tab === "generate"
                  ? "bg-[#F59E0B] text-[#0F0A1A] font-semibold"
                  : "text-[#A99BD1] hover:text-white"
              }`}
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Generate</span>
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto studio-scroll px-5 pb-6 space-y-5">
          {tab === "library" ? (
            <>
              {/* Custom Generated Accessories */}
              {customAccessories.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-[11px] font-medium text-[#F59E0B]">
                    <span>Custom Generated ({customAccessories.length})</span>
                  </div>
                  <div className="space-y-2">
                    {customAccessories.map((acc) => {
                      const active = equippedSet.has(acc.id);
                      const canvas = renderPixelMatrixToCanvas(
                        `custom:${acc.id}`,
                        acc.pixels,
                        acc.palette,
                        acc.width,
                        acc.height
                      );
                      return (
                        <div
                          key={acc.id}
                          className={`p-2 rounded-lg border flex items-center gap-3 transition-colors ${
                            active
                              ? "bg-[#271B42] border-[#F59E0B]/55"
                              : "bg-[#0F0A1A] border-[#8B5CF6]/15"
                          }`}
                        >
                          <AccessoryPreviewThumb sourceCanvas={canvas} />
                          <div className="min-w-0 flex-1">
                            <div
                              className="text-xs font-semibold text-[#F3EEFF] truncate"
                              dir="auto"
                            >
                              {acc.name}
                            </div>
                            <div className="text-[10px] text-[#9F8EC9] truncate">
                              {acc.slot} slot · 24×24
                            </div>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            {active && (
                              <button
                                type="button"
                                onClick={() => onAlignAccessory(acc.id)}
                                className="p-1.5 rounded bg-[#8B5CF6]/20 text-[#FDE68A] hover:bg-[#8B5CF6]/40 cursor-pointer"
                                title="Drag & scale on stage"
                              >
                                <Move className="w-3.5 h-3.5" />
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => onToggleAccessory(acc.id)}
                              className={`px-2.5 py-1 rounded text-[11px] font-semibold cursor-pointer transition-colors ${
                                active
                                  ? "bg-[#F59E0B] text-[#0F0A1A]"
                                  : "bg-[#1A122B] border border-[#8B5CF6]/25 text-[#C4B5FD] hover:text-white"
                              }`}
                            >
                              {active ? "ON" : "OFF"}
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeleteCustomAccessory(acc.id)}
                              className="p-1.5 rounded text-[#9F8EC9] hover:text-rose-400 hover:bg-rose-500/10 cursor-pointer"
                              title="Delete custom accessory"
                              aria-label={`Delete ${acc.name}`}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Built-In 12 Accessories Grouped by Slot */}
              {SLOT_GROUPS.map((group) => {
                const items = BUILT_IN_ACCESSORIES.filter((a) =>
                  group.slots.includes(a.slot)
                );
                return (
                  <div key={group.title} className="space-y-2">
                    <div className="text-[11px] font-medium text-[#9F8EC9]">
                      {group.title}
                    </div>
                    <div className="space-y-2">
                      {items.map((item) => {
                        const active = equippedSet.has(item.id);
                        return (
                          <div
                            key={item.id}
                            className={`p-2 rounded-lg border flex items-center gap-3 transition-colors ${
                              active
                                ? "bg-[#271B42] border-[#8B5CF6]/60"
                                : "bg-[#0F0A1A] border-[#8B5CF6]/15"
                            }`}
                          >
                            <AccessoryPreviewThumb
                              sourceCanvas={getBuiltInCanvas(item, sprites)}
                            />
                            <div className="min-w-0 flex-1">
                              <div className="text-xs font-semibold text-[#F3EEFF] truncate">
                                {item.name}
                              </div>
                              <div className="text-[10px] text-[#9F8EC9]">
                                {item.slot} slot
                                {item.source === "sheet" ? " · sprite sheet" : " · 24×24 pixel"}
                              </div>
                            </div>
                            <div className="flex items-center gap-1 shrink-0">
                              {active && (
                                <button
                                  type="button"
                                  onClick={() => onAlignAccessory(item.id)}
                                  className="p-1.5 rounded bg-[#8B5CF6]/20 text-[#FDE68A] hover:bg-[#8B5CF6]/40 cursor-pointer"
                                  title="Drag & scale on stage"
                                >
                                  <Move className="w-3.5 h-3.5" />
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => onToggleAccessory(item.id)}
                                className={`px-2.5 py-1 rounded text-[11px] font-semibold cursor-pointer transition-colors ${
                                  active
                                    ? "bg-[#8B5CF6] text-white"
                                    : "bg-[#1A122B] border border-[#8B5CF6]/25 text-[#C4B5FD] hover:text-white"
                                }`}
                              >
                                {active ? "ON" : "OFF"}
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </>
          ) : (
            <form onSubmit={handleGenerate} className="space-y-4">
              <div className="space-y-1">
                <h3 className="text-xs font-semibold text-[#F3EEFF]">
                  Generate Custom Accessory
                </h3>
                <p className="text-[11px] text-[#9F8EC9] leading-relaxed">
                  Describe any item in Persian or English. Gemini creates a crisp 24×24
                  pixel-art matrix instantly and equips it right away.
                </p>
              </div>

              {/* Quick idea chips */}
              <div className="flex flex-wrap gap-1.5">
                {PROMPT_IDEAS.map((idea) => (
                  <button
                    key={idea.label}
                    type="button"
                    onClick={() => {
                      setAccName(idea.name);
                      setSlot(idea.slot);
                      setPrompt(idea.prompt);
                      setError(null);
                    }}
                    className="px-2 py-1 rounded bg-[#0F0A1A] border border-[#8B5CF6]/20 hover:border-[#F59E0B]/60 text-[10px] text-[#DDD6FE] cursor-pointer"
                  >
                    {idea.label}
                  </button>
                ))}
              </div>

              <div>
                <label className="block text-xs font-medium text-[#C4B5FD] mb-1.5">
                  Accessory Name
                </label>
                <input
                  type="text"
                  required
                  dir="auto"
                  value={accName}
                  onChange={(e) => setAccName(e.target.value)}
                  placeholder='e.g. "Wizard Hat" or "Crypto Ledger"'
                  className="w-full px-3 py-2 rounded-lg bg-[#0F0A1A] border border-[#8B5CF6]/25 focus:border-[#8B5CF6] outline-none text-sm text-[#F3EEFF] placeholder:text-[#6B5B95]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#C4B5FD] mb-1.5">
                  Slot Type
                </label>
                <div className="grid grid-cols-3 gap-1.5">
                  {(
                    [
                      { id: "head", label: "Head / Hat" },
                      { id: "face", label: "Face / Glasses" },
                      { id: "desk", label: "Desk Prop" },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setSlot(opt.id)}
                      className={`py-2 px-1.5 rounded-lg border text-[11px] font-medium cursor-pointer transition-colors ${
                        slot === opt.id
                          ? "bg-[#8B5CF6]/25 border-[#8B5CF6] text-white"
                          : "bg-[#0F0A1A] border-[#8B5CF6]/20 text-[#9F8EC9] hover:text-white"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#C4B5FD] mb-1.5">
                  Pixel-Art Prompt
                </label>
                <textarea
                  rows={3}
                  required
                  dir="auto"
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  placeholder='e.g. "یک کلاه جادوگری بنفش با ستاره طلایی" or "a glowing green cyber monocle"'
                  className="w-full px-3 py-2 rounded-lg bg-[#0F0A1A] border border-[#8B5CF6]/25 focus:border-[#8B5CF6] outline-none text-sm text-[#F3EEFF] placeholder:text-[#6B5B95] resize-none"
                />
              </div>

              {error && (
                <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/35 text-xs text-rose-200 flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                  <p>{error}</p>
                </div>
              )}

              <button
                type="submit"
                disabled={generating || !accName.trim() || !prompt.trim()}
                className="w-full py-2.5 px-4 rounded-lg bg-[#F59E0B] hover:bg-[#D97706] disabled:opacity-50 text-[#0F0A1A] text-xs font-bold flex items-center justify-center gap-2 cursor-pointer transition-colors"
              >
                {generating ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Drawing 24×24 Pixels...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    <span>Generate Accessory</span>
                  </>
                )}
              </button>

              {lastCreated && (
                <div className="p-3 rounded-lg bg-[#0F0A1A] border border-[#34D399]/40 flex items-center gap-3">
                  <AccessoryPreviewThumb
                    sourceCanvas={renderPixelMatrixToCanvas(
                      `custom:${lastCreated.id}`,
                      lastCreated.pixels,
                      lastCreated.palette,
                      lastCreated.width,
                      lastCreated.height
                    )}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-semibold text-[#34D399] truncate">
                      Equipped: {lastCreated.name}
                    </div>
                    <div className="text-[11px] text-[#A99BD1]">
                      Saved to your Accessory Library.
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onAlignAccessory(lastCreated.id)}
                    className="px-2.5 py-1.5 rounded bg-[#8B5CF6]/25 hover:bg-[#8B5CF6]/45 text-[11px] text-[#FDE68A] font-medium flex items-center gap-1 cursor-pointer shrink-0"
                  >
                    <Move className="w-3 h-3" />
                    <span>Align</span>
                  </button>
                </div>
              )}
            </form>
          )}
        </div>
      </aside>
    </div>
  );
}
