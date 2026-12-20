import { useCallback, useEffect, useRef, useState } from "react";
import { Menu } from "lucide-react";
import { AccessoriesDrawer } from "./components/AccessoriesDrawer";
import { ChatPanel } from "./components/ChatPanel";
import { CreateAgentModal } from "./components/CreateAgentModal";
import {
  GorillaStage,
  type EditableRigPart,
  type StagePreviewMode,
} from "./components/GorillaStage";
import { Sidebar } from "./components/Sidebar";
import { SpriteCalibrationDrawer } from "./components/SpriteCalibrationDrawer";
import { useSpriteSheet } from "./hooks/useSpriteSheet";
import { resolveEquippedIds } from "./lib/accessories";
import { DEFAULT_CALIBRATION } from "./lib/calibration";
import { parseEmotionPrefix } from "./lib/emotions";
import type {
  AccessoryTransform,
  AgentProfile,
  CalibrationConfig,
  ChatMessage,
  CustomAccessory,
  DeskProp,
  EmotionTag,
} from "./types/workspace";

const STORAGE_AGENTS_KEY = "gorilla-studio.agents.v2";
const STORAGE_CHATS_KEY = "gorilla-studio.chats.v1";
const STORAGE_CAL_KEY = "gorilla-studio.calibration.v3";
const STORAGE_CUSTOM_ACC_KEY = "customAccessories";

const DEFAULT_AGENT: AgentProfile = {
  id: "default-content-specialist",
  name: "Content & Marketing Specialist",
  role: "Creative Strategist & Copywriter",
  systemPrompt:
    "You are an energetic, sharp Content & Marketing Specialist working inside a retro purple pixel-art studio. You craft punchy social hooks, campaign ideas, Instagram/YouTube scripts, and brand copy. Respond concisely with practical structure in the exact language the user uses (English or Persian/Farsi).",
  outfitType: "hoodie",
  primaryColor: "#5B21B6",
  accentColor: "#F59E0B",
  workspaceTheme: "creator",
  deskProps: ["mic", "coffee", "plant"],
  accessories: {
    headphones: false,
    sunglasses: false,
  },
  outfitBlueprint: {
    baseGarment: "hoodie",
    primaryColor: "#5B21B6",
    secondaryColor: "#7C3AED",
    accentColor: "#F59E0B",
    chestDetail: "none",
  },
  officeBlueprint: {
    roomMood: "warm_studio",
    wallColor: "#1B1133",
    ambientGlowColor: "#8B5CF6",
    leftWallFeature: "acoustic_panels",
    rightWallFeature: "ring_light_camera",
    deskLeftProp: "podcast_mic",
    deskDevice: "purple_laptop",
  },
  equippedAccessories: [],
  accessoryOffsets: {},
  isDefault: true,
  createdAt: 0,
  starterPrompts: [
    "Give me 3 viral Reel hooks for an AI productivity app",
    "یه سناریوی کوتاه و جذاب برای ریلز اینستاگرام بنویس",
    "Outline a 7-day launch teaser plan",
  ],
};

function loadFromStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [agents, setAgents] = useState<AgentProfile[]>(() => {
    const saved = loadFromStorage<AgentProfile[]>(STORAGE_AGENTS_KEY, []);
    const hasDefault = saved.some((a) => a.id === DEFAULT_AGENT.id);
    const normalized = saved.map((a) => ({
      ...a,
      outfitType: a.outfitType ?? "hoodie",
      primaryColor: a.primaryColor ?? "#5B21B6",
      accentColor: a.accentColor ?? "#F59E0B",
      workspaceTheme: a.workspaceTheme ?? "creator",
      deskProps: Array.isArray(a.deskProps) ? a.deskProps : (["coffee", "plant"] as DeskProp[]),
      accessories: {
        headphones: Array.isArray(a.equippedAccessories)
          ? a.equippedAccessories.includes("headphones")
          : false,
        sunglasses: Array.isArray(a.equippedAccessories)
          ? a.equippedAccessories.includes("sunglasses")
          : false,
      },
      equippedAccessories: Array.isArray(a.equippedAccessories)
        ? a.equippedAccessories
        : [],
      accessoryOffsets: a.accessoryOffsets ?? {},
    }));
    return hasDefault ? normalized : [DEFAULT_AGENT, ...normalized];
  });

  const [customAccessories, setCustomAccessories] = useState<CustomAccessory[]>(() =>
    loadFromStorage<CustomAccessory[]>(STORAGE_CUSTOM_ACC_KEY, [])
  );

  const [activeAgentId, setActiveAgentId] = useState<string>(DEFAULT_AGENT.id);
  const [chatsByAgent, setChatsByAgent] = useState<Record<string, ChatMessage[]>>(() =>
    loadFromStorage<Record<string, ChatMessage[]>>(STORAGE_CHATS_KEY, {})
  );
  const [calibration, setCalibration] = useState<CalibrationConfig>(() => {
    const saved = loadFromStorage<Partial<CalibrationConfig>>(STORAGE_CAL_KEY, {});
    return {
      ...DEFAULT_CALIBRATION,
      ...saved,
      leftShoulder: { ...DEFAULT_CALIBRATION.leftShoulder, ...(saved.leftShoulder ?? {}) },
      rightShoulder: { ...DEFAULT_CALIBRATION.rightShoulder, ...(saved.rightShoulder ?? {}) },
      head: { ...DEFAULT_CALIBRATION.head, ...(saved.head ?? {}) },
      eyes: { ...DEFAULT_CALIBRATION.eyes, ...(saved.eyes ?? {}) },
      mouth: { ...DEFAULT_CALIBRATION.mouth, ...(saved.mouth ?? {}) },
      headphones: { ...DEFAULT_CALIBRATION.headphones, ...(saved.headphones ?? {}) },
      sunglasses: { ...DEFAULT_CALIBRATION.sunglasses, ...(saved.sunglasses ?? {}) },
      torso: { ...DEFAULT_CALIBRATION.torso, ...(saved.torso ?? {}) },
      desk: { ...DEFAULT_CALIBRATION.desk, ...(saved.desk ?? {}) },
      armThinking: { ...DEFAULT_CALIBRATION.armThinking, ...(saved.armThinking ?? {}) },
      armTyping: { ...DEFAULT_CALIBRATION.armTyping, ...(saved.armTyping ?? {}) },
      armThumbsUp: { ...DEFAULT_CALIBRATION.armThumbsUp, ...(saved.armThumbsUp ?? {}) },
    };
  });

  const [activeEmotion, setActiveEmotion] = useState<EmotionTag>("NEUTRAL");
  const [previewState, setPreviewState] = useState<StagePreviewMode>("auto");
  const [isUserTyping, setIsUserTyping] = useState(false);
  const [isThinking, setIsThinking] = useState(false);
  const [isStreaming, setIsStreaming] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [calOpen, setCalOpen] = useState(false);
  const [accOpen, setAccOpen] = useState(false);
  const [editRigMode, setEditRigMode] = useState(false);
  const [selectedPart, setSelectedPart] = useState<EditableRigPart>("armTyping");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const abortRef = useRef<AbortController | null>(null);

  const { sprites, armPivots, ready, error, sheetSize, detectedBoxesCount } = useSpriteSheet(
    calibration.chromaTolerance,
    calibration.despillStrength
  );

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_AGENTS_KEY, JSON.stringify(agents));
    } catch {
      // Ignore storage errors
    }
  }, [agents]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_CUSTOM_ACC_KEY, JSON.stringify(customAccessories));
    } catch {
      // Ignore storage errors
    }
  }, [customAccessories]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_CHATS_KEY, JSON.stringify(chatsByAgent));
    } catch {
      // Ignore storage errors
    }
  }, [chatsByAgent]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_CAL_KEY, JSON.stringify(calibration));
    } catch {
      // Ignore storage errors
    }
  }, [calibration]);

  const activeAgent = agents.find((a) => a.id === activeAgentId) ?? agents[0] ?? DEFAULT_AGENT;
  const activeMessages = chatsByAgent[activeAgent.id] ?? [];
  const activeEquippedIds = resolveEquippedIds(activeAgent);

  const handleToggleAccessory = useCallback(
    (accessoryId: string) => {
      setAgents((prev) =>
        prev.map((a) => {
          if (a.id !== activeAgent.id) return a;
          const current = new Set(resolveEquippedIds(a));
          if (current.has(accessoryId)) current.delete(accessoryId);
          else current.add(accessoryId);
          const nextIds = Array.from(current);
          return {
            ...a,
            equippedAccessories: nextIds,
            accessories: {
              headphones: nextIds.includes("headphones"),
              sunglasses: nextIds.includes("sunglasses"),
            },
          };
        })
      );
    },
    [activeAgent.id]
  );

  const handleUpdateAccessoryOffset = useCallback(
    (accessoryId: string, nextTransform: AccessoryTransform) => {
      setAgents((prev) =>
        prev.map((a) =>
          a.id === activeAgent.id
            ? {
                ...a,
                accessoryOffsets: {
                  ...(a.accessoryOffsets ?? {}),
                  [accessoryId]: nextTransform,
                },
              }
            : a
        )
      );
    },
    [activeAgent.id]
  );

  const handleAddCustomAccessory = useCallback(
    (acc: CustomAccessory) => {
      setCustomAccessories((prev) => [acc, ...prev]);
      setAgents((prev) =>
        prev.map((a) => {
          if (a.id !== activeAgent.id) return a;
          const nextIds = Array.from(new Set([...resolveEquippedIds(a), acc.id]));
          return { ...a, equippedAccessories: nextIds };
        })
      );
    },
    [activeAgent.id]
  );

  const handleDeleteCustomAccessory = useCallback((accId: string) => {
    setCustomAccessories((prev) => prev.filter((c) => c.id !== accId));
    setAgents((prev) =>
      prev.map((a) => {
        const nextIds = resolveEquippedIds(a).filter((id) => id !== accId);
        const offsets = { ...(a.accessoryOffsets ?? {}) };
        delete offsets[accId];
        return { ...a, equippedAccessories: nextIds, accessoryOffsets: offsets };
      })
    );
  }, []);

  const handleAlignAccessory = useCallback((accId: string) => {
    setAccOpen(false);
    setCalOpen(false);
    setEditRigMode(true);
    setSelectedPart(`acc:${accId}`);
  }, []);

  const handleStopStreaming = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    setIsThinking(false);
    setIsStreaming(false);
  }, []);

  const handleSelectAgent = (id: string) => {
    if (id === activeAgentId) return;
    handleStopStreaming();
    setActiveAgentId(id);
    setPreviewState("auto");
    const lastAssistant = [...(chatsByAgent[id] ?? [])]
      .reverse()
      .find((m) => m.role === "assistant" && m.emotion);
    setActiveEmotion(lastAssistant?.emotion ?? "NEUTRAL");
  };

  const handleCreateAgent = (newAgent: AgentProfile) => {
    setAgents((prev) => [
      {
        ...newAgent,
        accessories: { headphones: false, sunglasses: false },
        equippedAccessories: [],
      },
      ...prev,
    ]);
    setActiveAgentId(newAgent.id);
    setPreviewState("auto");
    setActiveEmotion("EXCITED");
  };

  const handleDeleteAgent = (id: string) => {
    setAgents((prev) => {
      const next = prev.filter((a) => a.id !== id);
      if (id === activeAgentId && next.length > 0) {
        setActiveAgentId(next[0].id);
      }
      return next;
    });
    setChatsByAgent((prev) => {
      const copy = { ...prev };
      delete copy[id];
      return copy;
    });
  };

  const handleClearChat = () => {
    handleStopStreaming();
    setChatsByAgent((prev) => ({ ...prev, [activeAgent.id]: [] }));
    setActiveEmotion("NEUTRAL");
  };

  const handleSendMessage = async (text: string) => {
    const agentId = activeAgent.id;
    const priorHistory = (chatsByAgent[agentId] ?? [])
      .filter((m) => !m.isError && m.content.trim().length > 0)
      .map((m) => ({ role: m.role, content: m.content }));

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: "user",
      content: text,
      createdAt: Date.now(),
    };
    const assistantMsgId = `a-${Date.now() + 1}`;

    setChatsByAgent((prev) => ({
      ...prev,
      [agentId]: [...(prev[agentId] ?? []), userMsg],
    }));

    setPreviewState("auto");
    setIsThinking(true);
    setIsStreaming(false);

    const controller = new AbortController();
    abortRef.current = controller;

    let rawAccum = "";
    let detectedEmotion: EmotionTag = "NEUTRAL";
    let assistantMessageCreated = false;

    const upsertAssistant = (cleanText: string, emotion: EmotionTag, isError = false) => {
      setChatsByAgent((prev) => {
        const list = prev[agentId] ?? [];
        if (!assistantMessageCreated) {
          assistantMessageCreated = true;
          return {
            ...prev,
            [agentId]: [
              ...list,
              {
                id: assistantMsgId,
                role: "assistant",
                content: cleanText,
                emotion,
                createdAt: Date.now(),
                isError,
              },
            ],
          };
        }
        return {
          ...prev,
          [agentId]: list.map((m) =>
            m.id === assistantMsgId ? { ...m, content: cleanText, emotion, isError } : m
          ),
        };
      });
    };

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: text,
          history: priorHistory,
          systemPrompt: activeAgent.systemPrompt,
        }),
        signal: controller.signal,
      });

      if (!response.ok || !response.body) {
        const errPayload = (await response.json().catch(() => ({}))) as { error?: string };
        throw new Error(errPayload.error || `Request failed (${response.status})`);
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let sseBuffer = "";

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        sseBuffer += decoder.decode(value, { stream: true });

        const lines = sseBuffer.split("\n");
        sseBuffer = lines.pop() ?? "";

        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed.startsWith("data:")) continue;
          const payloadStr = trimmed.slice(5).trim();
          if (!payloadStr) continue;

          const evt = JSON.parse(payloadStr) as
            | { type: "delta"; text: string }
            | { type: "done" }
            | { type: "error"; message?: string };

          if (evt.type === "error") {
            throw new Error(evt.message || "Streaming error from Gemini.");
          }

          if (evt.type === "delta" && evt.text) {
            rawAccum += evt.text;
            const parsed = parseEmotionPrefix(rawAccum, false);
            if (parsed.emotion) {
              detectedEmotion = parsed.emotion;
              setActiveEmotion(parsed.emotion);
            }
            if (!parsed.bufferingTag && parsed.cleanText.length > 0) {
              setIsThinking(false);
              setIsStreaming(true);
              upsertAssistant(parsed.cleanText, detectedEmotion);
            }
          }
        }
      }

      const finalParsed = parseEmotionPrefix(rawAccum, true);
      if (finalParsed.emotion) {
        detectedEmotion = finalParsed.emotion;
        setActiveEmotion(finalParsed.emotion);
      }
      upsertAssistant(finalParsed.cleanText || rawAccum, detectedEmotion);
    } catch (err) {
      if ((err as Error).name !== "AbortError") {
        const msg = err instanceof Error ? err.message : "Failed to reach Gemini API.";
        setActiveEmotion("WORRIED");
        upsertAssistant(msg, "WORRIED", true);
      }
    } finally {
      abortRef.current = null;
      setIsThinking(false);
      setIsStreaming(false);
    }
  };

  return (
    <div className="h-screen w-screen overflow-hidden flex bg-[#0F0A1A] text-[#F3EEFF]">
      <Sidebar
        agents={agents}
        activeAgentId={activeAgent.id}
        openMobile={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        onSelectAgent={handleSelectAgent}
        onOpenCreate={() => setCreateOpen(true)}
        onDeleteAgent={handleDeleteAgent}
        onOpenCalibration={() => {
          setAccOpen(false);
          setCalOpen(true);
        }}
      />

      <main className="flex-1 min-w-0 h-full flex flex-col">
        <div className="lg:hidden px-4 py-3 border-b border-[#8B5CF6]/15 flex items-center justify-between bg-[#1A122B]">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            className="p-1.5 rounded-md text-[#C4B5FD] hover:text-white hover:bg-[#8B5CF6]/15 cursor-pointer"
            aria-label="Open agents menu"
          >
            <Menu className="w-5 h-5" />
          </button>
          <span className="text-sm font-bold tracking-tight text-[#F3EEFF]">Gorilla Studio</span>
          <div className="w-8" />
        </div>

        <div className="flex-1 min-h-0 flex flex-col gap-3 p-3 sm:p-5 overflow-hidden">
          <GorillaStage
            agent={activeAgent}
            customAccessories={customAccessories}
            sprites={sprites}
            armPivots={armPivots}
            spritesReady={ready}
            spriteError={error}
            calibration={calibration}
            onCalibrationChange={setCalibration}
            onUpdateAccessoryOffset={handleUpdateAccessoryOffset}
            activeEmotion={activeEmotion}
            isUserTyping={isUserTyping}
            isThinking={isThinking}
            isStreaming={isStreaming}
            previewState={previewState}
            onPreviewChange={setPreviewState}
            onOpenCalibration={() => {
              setAccOpen(false);
              setCalOpen(true);
            }}
            onOpenAccessories={() => {
              setCalOpen(false);
              setAccOpen(true);
            }}
            editRigMode={editRigMode}
            onEditRigModeChange={setEditRigMode}
            selectedPart={selectedPart}
            onSelectPart={setSelectedPart}
          />

          <ChatPanel
            agent={activeAgent}
            messages={activeMessages}
            isThinking={isThinking}
            isStreaming={isStreaming}
            onSendMessage={handleSendMessage}
            onStopStreaming={handleStopStreaming}
            onClearChat={handleClearChat}
            onUserTypingChange={setIsUserTyping}
          />
        </div>
      </main>

      <CreateAgentModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreate={handleCreateAgent}
        sprites={sprites}
        armPivots={armPivots}
        spritesReady={ready}
        calibration={calibration}
      />

      <AccessoriesDrawer
        open={accOpen}
        onClose={() => setAccOpen(false)}
        agentName={activeAgent.name}
        equippedIds={activeEquippedIds}
        customAccessories={customAccessories}
        sprites={sprites}
        onToggleAccessory={handleToggleAccessory}
        onAddCustomAccessory={handleAddCustomAccessory}
        onDeleteCustomAccessory={handleDeleteCustomAccessory}
        onAlignAccessory={handleAlignAccessory}
      />

      <SpriteCalibrationDrawer
        open={calOpen}
        onClose={() => setCalOpen(false)}
        calibration={calibration}
        onChange={setCalibration}
        onSaveToStorage={() => {
          try {
            window.localStorage.setItem(STORAGE_CAL_KEY, JSON.stringify(calibration));
          } catch {
            // Ignore storage errors
          }
        }}
        onPreviewMode={setPreviewState}
        sprites={sprites}
        sheetSize={sheetSize}
        detectedBoxesCount={detectedBoxesCount}
      />
    </div>
  );
}
