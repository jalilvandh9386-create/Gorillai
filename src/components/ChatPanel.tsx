import { useEffect, useRef, useState } from "react";
import { ArrowUp, Square, Trash2 } from "lucide-react";
import { detectTextDirection, EMOTION_MAP } from "../lib/emotions";
import type { AgentProfile, ChatMessage } from "../types/workspace";

interface ChatPanelProps {
  agent: AgentProfile;
  messages: ChatMessage[];
  isThinking: boolean;
  isStreaming: boolean;
  onSendMessage: (text: string) => void;
  onStopStreaming: () => void;
  onClearChat: () => void;
  onUserTypingChange: (typing: boolean) => void;
}

export function ChatPanel({
  agent,
  messages,
  isThinking,
  isStreaming,
  onSendMessage,
  onStopStreaming,
  onClearChat,
  onUserTypingChange,
}: ChatPanelProps) {
  const [input, setInput] = useState("");
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const typingTimerRef = useRef<number | null>(null);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
  }, [messages, isThinking]);

  useEffect(() => {
    return () => {
      if (typingTimerRef.current) window.clearTimeout(typingTimerRef.current);
    };
  }, []);

  const handleInputChange = (val: string) => {
    setInput(val);
    onUserTypingChange(val.trim().length > 0);
    if (typingTimerRef.current) window.clearTimeout(typingTimerRef.current);
    if (val.trim().length > 0) {
      typingTimerRef.current = window.setTimeout(() => {
        onUserTypingChange(false);
      }, 1400);
    }
  };

  const submit = () => {
    const trimmed = input.trim();
    if (!trimmed || isStreaming || isThinking) return;
    setInput("");
    onUserTypingChange(false);
    onSendMessage(trimmed);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      submit();
    }
  };

  const inputDir = input.trim() ? detectTextDirection(input) : "auto";

  return (
    <section className="flex-1 min-h-0 flex flex-col w-full max-w-[820px] mx-auto bg-[#1A122B] border border-[#8B5CF6]/22 rounded-xl overflow-hidden">
      {/* Chat header */}
      <div className="px-4 py-2.5 border-b border-[#8B5CF6]/15 flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-2 min-w-0 text-xs text-[#A99BD1]">
          <span className="font-semibold text-[#F3EEFF] truncate" dir="auto">
            {agent.name}
          </span>
          <span className="text-[#8B5CF6]/50" aria-hidden="true">
            ·
          </span>
          <span className="truncate" dir="auto">
            {agent.role}
          </span>
        </div>

        {messages.length > 0 && (
          <button
            type="button"
            onClick={onClearChat}
            className="text-[11px] text-[#9F8EC9] hover:text-rose-400 flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Clear</span>
          </button>
        )}
      </div>

      {/* Messages area */}
      <div
        ref={scrollRef}
        className="flex-1 overflow-y-auto studio-scroll px-4 py-4 space-y-4 min-h-[160px]"
      >
        {messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center py-6 gap-4">
            <div className="space-y-1 max-w-md">
              <p className="text-sm font-semibold text-[#F3EEFF]" dir="auto">
                Start chatting with {agent.name}
              </p>
              <p className="text-xs text-[#9F8EC9] leading-relaxed">
                Write in English or Persian — the gorilla reacts live to every emotion tag and
                types along while answering.
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2 max-w-lg">
              {agent.starterPrompts.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  dir="auto"
                  onClick={() => onSendMessage(prompt)}
                  className="px-3 py-1.5 rounded-lg bg-[#0F0A1A] border border-[#8B5CF6]/25 hover:border-[#F59E0B]/60 text-xs text-[#DDD6FE] hover:text-white transition-colors cursor-pointer"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((msg) => {
            const isUser = msg.role === "user";
            const dir = detectTextDirection(msg.content);
            const emotionSpec = msg.emotion ? EMOTION_MAP[msg.emotion] : null;
            return (
              <div
                key={msg.id}
                className={`flex flex-col ${isUser ? "items-end" : "items-start"}`}
              >
                <div className="flex items-center gap-2 text-[11px] text-[#9F8EC9] mb-1 px-1">
                  <span>{isUser ? "You" : agent.name}</span>
                  {emotionSpec && !isUser && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span style={{ color: emotionSpec.accent }} className="font-medium">
                        {emotionSpec.label}
                      </span>
                    </>
                  )}
                </div>

                <div
                  dir={dir}
                  className={`max-w-[85%] rounded-xl px-4 py-2.5 text-sm leading-relaxed whitespace-pre-wrap break-words ${
                    msg.isError
                      ? "bg-rose-500/10 border border-rose-500/35 text-rose-200"
                      : isUser
                      ? "bg-[#8B5CF6] text-white"
                      : "bg-[#0F0A1A] border border-[#8B5CF6]/20 text-[#EFEAFF]"
                  } ${dir === "rtl" ? "text-right" : "text-left"}`}
                >
                  {msg.content ||
                    (isThinking && !isUser ? (
                      <span className="text-[#A99BD1] italic">Thinking...</span>
                    ) : null)}
                </div>
              </div>
            );
          })
        )}

        {isThinking && messages[messages.length - 1]?.role === "user" && (
          <div className="flex flex-col items-start">
            <div className="text-[11px] text-[#9F8EC9] mb-1 px-1">
              {agent.name} · <span className="text-[#F59E0B]">Thinking</span>
            </div>
            <div className="rounded-xl px-4 py-2.5 bg-[#0F0A1A] border border-[#8B5CF6]/20 text-xs text-[#C4B5FD]">
              Composing response...
            </div>
          </div>
        )}
      </div>

      {/* Composer */}
      <div className="p-3 border-t border-[#8B5CF6]/15 bg-[#150E24] shrink-0">
        <div className="flex items-end gap-2 bg-[#0F0A1A] border border-[#8B5CF6]/25 focus-within:border-[#8B5CF6] rounded-lg px-3 py-2 transition-colors">
          <textarea
            ref={inputRef}
            rows={1}
            dir={inputDir}
            value={input}
            onChange={(e) => handleInputChange(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Message in English or فارسی..."
            className="flex-1 bg-transparent outline-none resize-none text-sm text-[#F3EEFF] placeholder:text-[#6B5B95] max-h-28 leading-relaxed"
          />
          {isStreaming || isThinking ? (
            <button
              type="button"
              onClick={onStopStreaming}
              className="w-8 h-8 rounded-md bg-rose-500/90 hover:bg-rose-500 text-white flex items-center justify-center shrink-0 cursor-pointer transition-colors"
              aria-label="Stop response"
            >
              <Square className="w-3.5 h-3.5 fill-current" />
            </button>
          ) : (
            <button
              type="button"
              disabled={!input.trim()}
              onClick={submit}
              className="w-8 h-8 rounded-md bg-[#F59E0B] hover:bg-[#D97706] disabled:bg-[#2E2147] disabled:text-[#6B5B95] text-[#0F0A1A] flex items-center justify-center shrink-0 cursor-pointer transition-colors"
              aria-label="Send message"
            >
              <ArrowUp className="w-4 h-4 stroke-[2.5]" />
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
