import { useEffect, useRef } from "react";
import { Glasses, Headphones, Plus, SlidersHorizontal, Trash2, X } from "lucide-react";
import {
  deriveOfficeBlueprint,
  deriveOutfitBlueprint,
  getPixelOfficeBackground,
} from "../lib/PixelArtBuilder";
import type { AgentProfile } from "../types/workspace";

interface SidebarProps {
  agents: AgentProfile[];
  activeAgentId: string;
  openMobile: boolean;
  onCloseMobile: () => void;
  onSelectAgent: (id: string) => void;
  onOpenCreate: () => void;
  onDeleteAgent: (id: string) => void;
  onOpenCalibration: () => void;
}

function AgentThumb({ agent }: { agent: AgentProfile }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;
    const office = deriveOfficeBlueprint(agent);
    const outfit = deriveOutfitBlueprint(agent);
    ctx.drawImage(
      getPixelOfficeBackground(office, outfit.primaryColor, outfit.accentColor),
      0,
      0,
      canvas.width,
      canvas.height
    );
  }, [agent]);

  return (
    <canvas
      ref={canvasRef}
      width={96}
      height={54}
      className="w-12 h-8 rounded shrink-0 border border-[#8B5CF6]/25 pixelated"
    />
  );
}

export function Sidebar({
  agents,
  activeAgentId,
  openMobile,
  onCloseMobile,
  onSelectAgent,
  onOpenCreate,
  onDeleteAgent,
  onOpenCalibration,
}: SidebarProps) {
  const content = (
    <aside className="w-[272px] shrink-0 h-full bg-[#1A122B] border-r border-[#8B5CF6]/20 flex flex-col">
      <div className="px-5 py-4 border-b border-[#8B5CF6]/15 flex items-center justify-between">
        <div className="flex flex-col">
          <span className="text-base font-bold tracking-tight text-[#F3EEFF] whitespace-nowrap">
            Gorilla Studio
          </span>
          <span className="text-[11px] text-[#9F8EC9]">Multi-Agent Workspace</span>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          className="lg:hidden p-1.5 rounded-md text-[#9F8EC9] hover:text-white hover:bg-[#8B5CF6]/15 cursor-pointer"
          aria-label="Close sidebar"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="p-4">
        <button
          type="button"
          onClick={() => {
            onOpenCreate();
            onCloseMobile();
          }}
          className="w-full py-2.5 px-4 rounded-lg bg-[#8B5CF6] hover:bg-[#7C3AED] text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>New Agent</span>
        </button>
      </div>

      <div className="px-5 pb-2 text-[11px] font-medium text-[#9F8EC9]">
        Studio Agents ({agents.length})
      </div>
      <div className="flex-1 overflow-y-auto studio-scroll px-3 pb-4 space-y-1.5">
        {agents.map((agent) => {
          const active = agent.id === activeAgentId;
          return (
            <div
              key={agent.id}
              className={`group relative flex items-center gap-3 p-2.5 rounded-lg border transition-colors ${
                active
                  ? "bg-[#271B42] border-[#8B5CF6]/55 text-white"
                  : "bg-transparent border-transparent text-[#C4B5FD] hover:bg-[#23173A] hover:border-[#8B5CF6]/20"
              }`}
            >
              <button
                type="button"
                onClick={() => {
                  onSelectAgent(agent.id);
                  onCloseMobile();
                }}
                className="flex-1 min-w-0 flex items-center gap-3 text-start cursor-pointer"
              >
                <AgentThumb agent={agent} />
                <div className="min-w-0 flex-1">
                  <div
                    className={`text-sm font-semibold truncate ${
                      active ? "text-[#F3EEFF]" : "text-[#DDD6FE]"
                    }`}
                    dir="auto"
                  >
                    {agent.name}
                  </div>
                  <div className="flex items-center gap-1.5 text-[11px] text-[#9F8EC9] truncate">
                    <span className="truncate" dir="auto">
                      {(agent.outfitBlueprint?.baseGarment ?? agent.outfitType).replace(/_/g, " ")} ·{" "}
                      {(agent.officeBlueprint?.roomMood ?? agent.workspaceTheme).replace(/_/g, " ")}
                    </span>
                    {(agent.accessories.headphones || agent.accessories.sunglasses) && (
                      <span className="flex items-center gap-1 text-[#F59E0B] shrink-0">
                        {agent.accessories.headphones && <Headphones className="w-3 h-3" />}
                        {agent.accessories.sunglasses && <Glasses className="w-3 h-3" />}
                      </span>
                    )}
                  </div>
                </div>
              </button>

              {!agent.isDefault && (
                <button
                  type="button"
                  onClick={() => onDeleteAgent(agent.id)}
                  className="opacity-0 group-hover:opacity-100 focus:opacity-100 p-1.5 rounded-md text-[#9F8EC9] hover:text-rose-400 hover:bg-rose-500/10 transition-all cursor-pointer"
                  aria-label={`Delete ${agent.name}`}
                  title="Delete agent"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          );
        })}
      </div>

      <div className="p-3 border-t border-[#8B5CF6]/15">
        <button
          type="button"
          onClick={() => {
            onOpenCalibration();
            onCloseMobile();
          }}
          className="w-full py-2 px-3 rounded-lg text-xs font-medium text-[#C4B5FD] hover:text-white hover:bg-[#23173A] border border-transparent hover:border-[#8B5CF6]/25 flex items-center gap-2 transition-colors cursor-pointer"
        >
          <SlidersHorizontal className="w-3.5 h-3.5 text-[#F59E0B]" />
          <span>Rig Calibration</span>
        </button>
      </div>
    </aside>
  );

  return (
    <>
      <div className="hidden lg:block h-full shrink-0">{content}</div>
      {openMobile && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/65 backdrop-blur-[2px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 h-full">{content}</div>
        </div>
      )}
    </>
  );
}
