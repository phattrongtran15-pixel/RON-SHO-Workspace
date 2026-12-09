import React, { useEffect, useRef, useState } from "react";
import {
  ArrowUp,
  Square,
  ChevronDown,
  Lock,
  Cpu,
  Brain,
  Compass,
  FileCode2,
  Sparkles,
  Check,
  Paperclip,
  Mic,
  MicOff,
  X,
  GitBranch,
  Laptop,
  Minimize2,
  Bot,
  SlidersHorizontal,
  MessageSquare,
  ListChecks,
  Hammer,
  ShieldAlert,
  Users,
} from "lucide-react";
import { MobileBottomSheet } from "./MobileBottomSheet";
import type { SessionUploadItem } from "./RightInspector";
import type { SessionTelemetry } from "../utils/workspaceTelemetry";
import { matchBotMentions } from "../utils/workspaceShellData";
import type {
  FocusMode,
  ModelDescriptor,
  ProviderGroup,
  ProviderQuota,
  SovereignMode,
  ThinkingBudget,
} from "../contracts/harness";

interface CommandComposerProps {
  prompt: string;
  onPromptChange: (value: string) => void;
  chatMode: "session" | "room";
  mode: SovereignMode;
  onModeChange: (mode: SovereignMode) => void;
  modelId: string;
  onModelChange: (modelId: string) => void;
  thinkingBudget: ThinkingBudget;
  onThinkingBudgetChange: (budget: ThinkingBudget) => void;
  focusMode: FocusMode;
  onFocusModeChange: (focus: FocusMode) => void;
  models: ModelDescriptor[];
  quotaStatus: ProviderQuota[];
  workspaceFiles: string[];
  uploads: SessionUploadItem[];
  fileInputRef: React.RefObject<HTMLInputElement | null>;
  onUploadFiles: (files: FileList) => void;
  onRemoveUpload: (id: string) => void;
  isRunning: boolean;
  activeBranch: string;
  sessionTelemetry: SessionTelemetry;
  compactedRecently: boolean;
  onCompactContext: () => void;
  onSubmit: () => void;
  onStop: () => void;
  onOpenMobileContextSheet?: () => void;
}

const MODE_OPTIONS: Array<{
  id: SovereignMode;
  label: string;
  description: string;
  locked: boolean;
}> = [
  {
    id: "ask",
    label: "Ask",
    description: "Direct Q&A, code explanation, and architecture checks",
    locked: false,
  },
  {
    id: "plan",
    label: "Plan",
    description: "Structured step-by-step execution plans before edits",
    locked: false,
  },
  {
    id: "build",
    label: "Build",
    description: "Autonomous patch application & verification",
    locked: true,
  },
  {
    id: "audit",
    label: "Audit",
    description: "Security & invariant review across diffs",
    locked: true,
  },
  {
    id: "council",
    label: "Council",
    description: "Multi-provider consensus deliberation",
    locked: true,
  },
];

const PROVIDER_GROUPS: Array<Exclude<ProviderGroup, "Auto">> = [
  "Gemini Free Pool",
  "OpenRouter Free",
  "Groq / Cerebras",
  "Local Offline",
];

const THINKING_OPTIONS: Array<{ id: ThinkingBudget; label: string }> = [
  { id: "off", label: "Off" },
  { id: "low", label: "Low" },
  { id: "medium", label: "Med" },
  { id: "high", label: "High" },
];

const FOCUS_OPTIONS: Array<{ id: FocusMode; label: string }> = [
  { id: "internal", label: "Internal" },
  { id: "web", label: "Web" },
  { id: "hybrid", label: "Hybrid" },
];

const WORKSPACE_SKILLS = [
  { command: "/plan-contract", detail: "Generate Wave 1A execution plan" },
  { command: "/audit-failover", detail: "Inspect provider quota fallback ladder" },
  { command: "/trace-sse", detail: "Verify SSE framing & keep-alive comments" },
  { command: "/summarize-work", detail: "Summarize active work_id state" },
];

export const CommandComposer: React.FC<CommandComposerProps> = ({
  prompt,
  onPromptChange,
  chatMode,
  mode,
  onModeChange,
  modelId,
  onModelChange,
  thinkingBudget,
  onThinkingBudgetChange,
  focusMode,
  onFocusModeChange,
  models,
  quotaStatus,
  workspaceFiles,
  uploads,
  fileInputRef,
  onUploadFiles,
  onRemoveUpload,
  isRunning,
  activeBranch,
  sessionTelemetry,
  compactedRecently,
  onCompactContext,
  onSubmit,
  onStop,
  onOpenMobileContextSheet,
}) => {
  const [openMenu, setOpenMenu] = useState<
    "mode" | "model" | "thinking" | "focus" | null
  >(null);
  const [mobileSheet, setMobileSheet] = useState<"mode" | "model" | null>(null);
  const [contextTooltipOpen, setContextTooltipOpen] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [voiceNote, setVoiceNote] = useState<string | null>(null);
  const recognitionRef = useRef<{ stop: () => void } | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const composerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    return () => {
      recognitionRef.current?.stop();
    };
  }, []);

  const toggleVoiceInput = () => {
    if (isListening) {
      recognitionRef.current?.stop();
      recognitionRef.current = null;
      setIsListening(false);
      setVoiceNote(null);
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
        onerror: (() => void) | null;
        onend: (() => void) | null;
        start: () => void;
        stop: () => void;
      };
      webkitSpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
        onerror: (() => void) | null;
        onend: (() => void) | null;
        start: () => void;
        stop: () => void;
      };
    };

    const SpeechRecognitionCtor =
      win.SpeechRecognition || win.webkitSpeechRecognition;

    if (!SpeechRecognitionCtor) {
      setIsListening(true);
      setVoiceNote("Voice capture armed (SpeechRecognition unavailable in this browser)");
      return;
    }

    try {
      const recognition = new SpeechRecognitionCtor();
      recognition.lang = "en-US";
      recognition.interimResults = false;
      recognition.onresult = (event) => {
        const transcript = event.results?.[0]?.[0]?.transcript?.trim();
        if (transcript) {
          onPromptChange(prompt ? `${prompt} ${transcript}` : transcript);
        }
      };
      recognition.onerror = () => {
        setIsListening(false);
        setVoiceNote(null);
      };
      recognition.onend = () => {
        setIsListening(false);
        setVoiceNote(null);
      };
      recognitionRef.current = recognition;
      recognition.start();
      setIsListening(true);
      setVoiceNote("Listening…");
    } catch {
      setIsListening(false);
      setVoiceNote(null);
    }
  };

  // Auto-resize textarea cleanly between 44px and 180px
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(180, Math.max(44, el.scrollHeight))}px`;
  }, [prompt]);

  // Close menus on outside click or Escape
  useEffect(() => {
    if (!openMenu) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (composerRef.current && !composerRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpenMenu(null);
    };
    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKey);
    };
  }, [openMenu]);

  // Detect active @ bot/file mention or / skill trigger at end of prompt
  const mentionMatch = prompt.match(/(?:^|\s)@([\w./-]*)$/);
  const skillMatch = !mentionMatch ? prompt.match(/(?:^|\s)\/([\w-]*)$/) : null;

  const filteredBots =
    chatMode === "room" && mentionMatch ? matchBotMentions(prompt) : [];

  const filteredFiles = mentionMatch
    ? workspaceFiles
        .filter((f) =>
          f.toLowerCase().includes((mentionMatch[1] ?? "").toLowerCase())
        )
        .slice(0, 5)
    : [];

  const filteredSkills = skillMatch
    ? WORKSPACE_SKILLS.filter((s) =>
        s.command.toLowerCase().includes(`/${(skillMatch[1] ?? "").toLowerCase()}`)
      )
    : [];

  const insertCompletion = (replacement: string, triggerChar: "@" | "/") => {
    const pattern = triggerChar === "@" ? /@[\w./-]*$/ : /\/[\w-]*$/;
    const next = prompt.replace(pattern, `${replacement} `);
    onPromptChange(next);
    textareaRef.current?.focus();
  };

  const activeModel = models.find((m) => m.model_id === modelId) ?? models[0];
  const autoModel = models.find((m) => m.is_auto || m.model_id === "auto");

  const getQuotaForProvider = (provider: Exclude<ProviderGroup, "Auto">) =>
    quotaStatus.find((q) => q.provider === provider);

  const avgRemoteQuota = Math.round(
    quotaStatus
      .filter((q) => q.provider !== "Local Offline")
      .reduce((acc, q) => acc + q.remaining_pct, 0) /
      Math.max(1, quotaStatus.filter((q) => q.provider !== "Local Offline").length)
  );

  const activeModeLabel =
    MODE_OPTIONS.find((m) => m.id === mode)?.label ?? "Ask";
  const activeThinkingLabel =
    THINKING_OPTIONS.find((t) => t.id === thinkingBudget)?.label ?? "Med";
  const activeFocusLabel =
    FOCUS_OPTIONS.find((f) => f.id === focusMode)?.label ?? "Internal";

  const canSend = prompt.trim().length > 0 && !isRunning;

  return (
    <div ref={composerRef} className="shrink-0 px-3 sm:px-6 pt-1.5 sm:pt-2 pb-2 sm:pb-2.5 bg-[#080A09]">
      <div className="max-w-3xl mx-auto relative">
        {/* @ Bot/File Mention or / Skill Inline Popover */}
        {(filteredBots.length > 0 ||
          filteredFiles.length > 0 ||
          filteredSkills.length > 0) && (
          <div
            role="listbox"
            aria-label={
              filteredBots.length > 0
                ? "Bot mentions"
                : filteredFiles.length > 0
                ? "File mentions"
                : "Workspace skills"
            }
            className="absolute left-0 right-0 bottom-full mb-2 rounded-xl border border-[#30332E] bg-[#1A1C1A] p-1.5 shadow-2xl z-30 space-y-1.5"
          >
            {filteredBots.length > 0 && (
              <div>
                <div className="px-2.5 py-1 text-[11px] font-mono text-[#FF790F]">
                  Bot Room Specialists (@bot)
                </div>
                {filteredBots.map((bot) => (
                  <button
                    key={bot.handle}
                    type="button"
                    onClick={() => insertCompletion(bot.handle, "@")}
                    className="w-full px-2.5 py-1.5 rounded-lg text-left text-xs hover:bg-[#101211] flex items-center justify-between gap-2 transition-colors"
                  >
                    <span className="inline-flex items-center gap-2 min-w-0">
                      <Bot className="w-3.5 h-3.5 text-[#FF790F] shrink-0" />
                      <span className="font-mono font-semibold text-[#F3EEDF]">
                        {bot.handle}
                      </span>
                      <span className="text-[#A8ACA3] truncate">{bot.role}</span>
                    </span>
                    <span className="font-mono text-[10.5px] text-[#87C9AB] shrink-0">
                      {bot.model}
                    </span>
                  </button>
                ))}
              </div>
            )}

            {filteredFiles.length > 0 && (
              <div>
                <div className="px-2.5 py-1 text-[11px] font-mono text-[#82877D]">
                  Workspace files (@)
                </div>
                {filteredFiles.map((file) => (
                  <button
                    key={file}
                    type="button"
                    onClick={() => insertCompletion(`@${file}`, "@")}
                    className="w-full px-2.5 py-1.5 rounded-lg text-left text-xs font-mono text-[#F3EEDF] hover:bg-[#101211] flex items-center gap-2 transition-colors"
                  >
                    <FileCode2 className="w-3.5 h-3.5 text-[#87C9AB] shrink-0" />
                    <span className="truncate">{file}</span>
                  </button>
                ))}
              </div>
            )}

            {filteredSkills.length > 0 && (
              <div>
                <div className="px-2.5 py-1 text-[11px] font-mono text-[#82877D]">
                  Workspace skills (/)
                </div>
                {filteredSkills.map((skill) => (
                  <button
                    key={skill.command}
                    type="button"
                    onClick={() => insertCompletion(skill.command, "/")}
                    className="w-full px-2.5 py-1.5 rounded-lg text-left text-xs hover:bg-[#101211] flex items-center justify-between gap-3 transition-colors"
                  >
                    <span className="font-mono text-[#FF790F] inline-flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5" />
                      {skill.command}
                    </span>
                    <span className="text-[#82877D] truncate">{skill.detail}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Composer Container */}
        <div className="rounded-2xl sm:rounded-xl border border-[#2A2D28] sm:border-[#30332E] bg-[#121413] sm:bg-[#101211] focus-within:border-[#4B5048] transition-colors">
          {/* Hidden file input shared with Right Inspector Uploads */}
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept="image/*,.txt,.md,.ts,.tsx,.js,.json,.py,.go,.rs,.yaml,.yml,.pdf"
            aria-label="Upload files"
            className="hidden"
            onChange={(e) => {
              if (e.target.files && e.target.files.length > 0) {
                onUploadFiles(e.target.files);
                e.target.value = "";
              }
            }}
          />

          {/* Attached uploads strip */}
          {uploads.length > 0 && (
            <div className="px-3 pt-2.5 flex flex-wrap items-center gap-1.5">
              {uploads.map((item) => (
                <span
                  key={item.id}
                  className="inline-flex items-center gap-1.5 pl-2 pr-1 py-0.5 rounded-md border border-[#30332E] bg-[#080A09] text-[11px] font-mono text-[#DFDCD0]"
                >
                  <Paperclip className="w-3 h-3 text-[#87C9AB]" aria-hidden="true" />
                  <span className="max-w-[140px] truncate">{item.name}</span>
                  <button
                    type="button"
                    onClick={() => onRemoveUpload(item.id)}
                    aria-label={`Remove attachment ${item.name}`}
                    className="h-4 w-4 inline-flex items-center justify-center rounded hover:bg-[#1A1C1A] text-[#82877D] hover:text-[#F3EEDF]"
                  >
                    <X className="w-2.5 h-2.5" />
                  </button>
                </span>
              ))}
            </div>
          )}

          {/* Voice dictation status */}
          {voiceNote && (
            <div className="px-3.5 pt-2 flex items-center justify-between gap-2 text-[11px] font-mono text-[#FF790F]">
              <span>{voiceNote}</span>
              <button
                type="button"
                onClick={toggleVoiceInput}
                className="text-[#A8ACA3] hover:text-[#F3EEDF]"
              >
                Stop mic
              </button>
            </div>
          )}

          {/* Auto-resizing Textarea */}
          <div className="px-3 sm:px-3.5 pt-2.5 sm:pt-3 pb-1">
            <textarea
              ref={textareaRef}
              rows={1}
              value={prompt}
              onChange={(e) => onPromptChange(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  if (filteredBots.length > 0) {
                    e.preventDefault();
                    insertCompletion(filteredBots[0].handle, "@");
                    return;
                  }
                  if (filteredFiles.length > 0) {
                    e.preventDefault();
                    insertCompletion(`@${filteredFiles[0]}`, "@");
                    return;
                  }
                  if (filteredSkills.length > 0) {
                    e.preventDefault();
                    insertCompletion(filteredSkills[0].command, "/");
                    return;
                  }
                  if (canSend) {
                    e.preventDefault();
                    onSubmit();
                  }
                }
              }}
              placeholder={
                chatMode === "room"
                  ? "Message Bot Room… (@architect, @auditor, / skill)"
                  : "Command RON-SHO Workspace… (@ file, / skill)"
              }
              aria-label="Command prompt"
              className="w-full resize-none bg-transparent text-[14px] sm:text-[14.5px] leading-relaxed text-[#F3EEDF] placeholder:text-[#82877D] focus:outline-none max-h-[180px]"
            />
          </div>

          {/* MOBILE Control Bar (Kilo-inspired calm single row: Mode, Model, Context, Attach, Mic, Send) */}
          <div className="sm:hidden px-2.5 pb-2.5 pt-1 flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 min-w-0">
              <button
                type="button"
                onClick={() => setMobileSheet("mode")}
                aria-label={`Select mode: ${activeModeLabel}`}
                className="h-8 px-2.5 rounded-xl bg-[#1A1D1B] hover:bg-[#232623] border border-[#2A2D28] text-xs font-medium text-[#F3EEDF] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
              >
                <span
                  className="w-1.5 h-1.5 rounded-full bg-[#FF790F] shrink-0"
                  aria-hidden="true"
                />
                <span>{activeModeLabel}</span>
                <ChevronDown className="w-3 h-3 text-[#82877D]" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => setMobileSheet("model")}
                aria-label={`Select model: ${activeModel?.label ?? modelId}`}
                className="h-8 px-2.5 rounded-xl bg-[#1A1D1B] hover:bg-[#232623] border border-[#2A2D28] text-xs font-medium text-[#F3EEDF] inline-flex items-center gap-1.5 whitespace-nowrap max-w-[116px] transition-colors"
              >
                <span className="truncate">
                  {activeModel?.is_auto || modelId === "auto"
                    ? "Auto"
                    : activeModel?.label ?? modelId}
                </span>
                <ChevronDown className="w-3 h-3 text-[#82877D] shrink-0" aria-hidden="true" />
              </button>

              {onOpenMobileContextSheet && (
                <button
                  type="button"
                  onClick={onOpenMobileContextSheet}
                  aria-label="Run on and context options"
                  title="Run on, branch, thinking & context"
                  className="h-8 w-8 rounded-xl bg-[#1A1D1B] hover:bg-[#232623] border border-[#2A2D28] text-[#A8ACA3] hover:text-[#F3EEDF] inline-flex items-center justify-center shrink-0 transition-colors"
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              )}
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                aria-label="Attach files or images"
                className="h-8 w-8 rounded-full text-[#82877D] hover:text-[#F3EEDF] hover:bg-[#1A1D1B] inline-flex items-center justify-center transition-colors"
              >
                <Paperclip className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={toggleVoiceInput}
                aria-pressed={isListening}
                aria-label={isListening ? "Stop voice input" : "Voice dictation"}
                className={`h-8 w-8 rounded-full inline-flex items-center justify-center transition-colors ${
                  isListening
                    ? "bg-[#24160B] text-[#FF790F]"
                    : "text-[#82877D] hover:text-[#F3EEDF] hover:bg-[#1A1D1B]"
                }`}
              >
                {isListening ? (
                  <MicOff className="w-4 h-4" />
                ) : (
                  <Mic className="w-4 h-4" />
                )}
              </button>

              {isRunning ? (
                <button
                  type="button"
                  onClick={onStop}
                  aria-label="Stop active run"
                  className="h-8 w-8 rounded-full bg-[#DC2626] hover:bg-[#EF4444] text-[#F3EEDF] inline-flex items-center justify-center shrink-0 transition-colors"
                >
                  <Square className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                </button>
              ) : (
                <button
                  type="button"
                  disabled={!canSend}
                  onClick={onSubmit}
                  aria-label="Send command"
                  className={`h-8 w-8 rounded-full inline-flex items-center justify-center shrink-0 transition-colors ${
                    canSend
                      ? "bg-[#FF790F] hover:bg-[#FF8C31] text-[#080A09]"
                      : "bg-[#1E211E] text-[#6B7068] cursor-not-allowed"
                  }`}
                >
                  <ArrowUp className="w-4 h-4" aria-hidden="true" />
                </button>
              )}
            </div>
          </div>

          {/* DESKTOP Control Bar (Full 4-pill Sovereign controls preserved) */}
          <div className="hidden sm:flex px-2.5 pb-2.5 pt-1.5 items-center justify-between gap-2 border-t border-[#30332E]/50">
            <div className="flex flex-wrap items-center gap-1.5">
              {/* 1. Mode Picker */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() =>
                    setOpenMenu(openMenu === "mode" ? null : "mode")
                  }
                  aria-haspopup="listbox"
                  aria-expanded={openMenu === "mode"}
                  aria-label={`Sovereign mode: ${activeModeLabel}`}
                  className="h-7 sm:h-8 px-2 sm:px-2.5 rounded-lg bg-[#1A1C1A] hover:bg-[#232623] border border-[#30332E] text-[11.5px] sm:text-xs font-medium text-[#F3EEDF] inline-flex items-center gap-1 sm:gap-1.5 whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-[#FF790F]"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-[#FF790F] shrink-0" aria-hidden="true" />
                  <span>{activeModeLabel}</span>
                  <ChevronDown className="w-3 h-3 text-[#82877D] shrink-0" aria-hidden="true" />
                </button>

                {openMenu === "mode" && (
                  <div
                    role="listbox"
                    aria-label="Select mode"
                    className="absolute left-0 right-0 sm:right-auto sm:left-0 bottom-full mb-2 sm:w-64 max-h-[55vh] overflow-y-auto rounded-xl border border-[#30332E] bg-[#1A1C1A] p-1.5 shadow-2xl z-40"
                  >
                    {MODE_OPTIONS.map((opt) => {
                      const selected = opt.id === mode;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          disabled={opt.locked}
                          role="option"
                          aria-selected={selected}
                          onClick={() => {
                            if (!opt.locked) {
                              onModeChange(opt.id);
                              setOpenMenu(null);
                            }
                          }}
                          className={`w-full px-2.5 py-2 rounded-lg text-left transition-colors ${
                            opt.locked
                              ? "opacity-55 cursor-not-allowed"
                              : selected
                              ? "bg-[#101211] text-[#F3EEDF]"
                              : "hover:bg-[#101211]/70 text-[#DFDCD0]"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-medium inline-flex items-center gap-1.5">
                              {opt.label}
                              {selected && (
                                <Check className="w-3 h-3 text-[#FF790F]" />
                              )}
                            </span>
                            {opt.locked && (
                              <span className="inline-flex items-center gap-1 text-[10px] font-mono text-[#82877D]">
                                <Lock className="w-2.5 h-2.5" />
                                Wave 2+
                              </span>
                            )}
                          </div>
                          <p className="mt-0.5 text-[11px] text-[#82877D] leading-snug">
                            {opt.description}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* 2. Model Picker grouped by 4 Providers + Auto (Quota Saver) */}
              <div className="sm:relative">
                <button
                  type="button"
                  onClick={() =>
                    setOpenMenu(openMenu === "model" ? null : "model")
                  }
                  aria-haspopup="listbox"
                  aria-expanded={openMenu === "model"}
                  aria-label={`Model: ${activeModel?.label ?? modelId}`}
                  className="h-7 sm:h-8 px-2 sm:px-2.5 rounded-lg bg-[#1A1C1A] hover:bg-[#232623] border border-[#30332E] text-[11.5px] sm:text-xs font-medium text-[#F3EEDF] inline-flex items-center gap-1 sm:gap-1.5 whitespace-nowrap shrink-0 max-w-[126px] sm:max-w-[260px] transition-colors focus-visible:outline-2 focus-visible:outline-[#FF790F]"
                >
                  <Cpu className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-[#87C9AB] shrink-0" aria-hidden="true" />
                  <span className="truncate">
                    <span className="sm:hidden">
                      {activeModel?.is_auto || modelId === "auto"
                        ? "Auto"
                        : activeModel?.label ?? modelId}
                    </span>
                    <span className="hidden sm:inline">
                      {activeModel?.label ?? modelId}
                    </span>
                  </span>
                  <span className="hidden sm:inline font-mono text-[10px] tabular-nums text-[#87C9AB] shrink-0">
                    {avgRemoteQuota}%
                  </span>
                  <ChevronDown className="w-3 h-3 text-[#82877D] shrink-0" aria-hidden="true" />
                </button>

                {openMenu === "model" && (
                  <div
                    role="listbox"
                    aria-label="Select model"
                    className="absolute left-0 right-0 sm:right-auto sm:left-0 bottom-full mb-2 sm:w-80 max-h-[55vh] sm:max-h-[340px] overflow-y-auto rounded-xl border border-[#30332E] bg-[#1A1C1A] p-2 shadow-2xl z-40 space-y-2"
                  >
                    {/* Auto (Quota Saver) pinned at top */}
                    {autoModel && (
                      <button
                        type="button"
                        role="option"
                        aria-selected={modelId === autoModel.model_id}
                        onClick={() => {
                          onModelChange(autoModel.model_id);
                          setOpenMenu(null);
                        }}
                        className={`w-full p-2.5 rounded-lg border text-left transition-colors ${
                          modelId === autoModel.model_id
                            ? "bg-[#164E3F]/30 border-[#87C9AB]/50"
                            : "bg-[#101211] border-[#30332E] hover:border-[#464B44]"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-[#F3EEDF] inline-flex items-center gap-1.5 min-w-0 truncate">
                            <span className="truncate">{autoModel.label}</span>
                            {modelId === autoModel.model_id && (
                              <Check className="w-3 h-3 text-[#87C9AB] shrink-0" />
                            )}
                          </span>
                          <span className="font-mono text-[11px] tabular-nums text-[#87C9AB] shrink-0">
                            Pool {avgRemoteQuota}%
                          </span>
                        </div>
                        <p className="mt-0.5 text-[11px] text-[#A8ACA3]">
                          {autoModel.tagline}
                        </p>
                      </button>
                    )}

                    {/* 4 Provider Groups */}
                    {PROVIDER_GROUPS.map((group) => {
                      const groupModels = models.filter(
                        (m) => m.provider === group
                      );
                      const quota = getQuotaForProvider(group);
                      return (
                        <div key={group} className="space-y-1">
                          <div className="px-2 pt-1 flex items-center justify-between gap-2 text-[11px]">
                            <span className="font-medium text-[#82877D] truncate">
                              {group}
                            </span>
                            {quota && (
                              <span
                                className={`font-mono tabular-nums shrink-0 ${
                                  quota.remaining_pct <= 20
                                    ? "text-[#F5B942]"
                                    : "text-[#87C9AB]"
                                }`}
                              >
                                {quota.remaining_pct}% left
                              </span>
                            )}
                          </div>

                          {groupModels.map((item) => {
                            const selected = item.model_id === modelId;
                            return (
                              <button
                                key={item.model_id}
                                type="button"
                                role="option"
                                aria-selected={selected}
                                onClick={() => {
                                  onModelChange(item.model_id);
                                  setOpenMenu(null);
                                }}
                                className={`w-full px-2.5 py-1.5 rounded-lg text-left flex items-center justify-between gap-2 transition-colors ${
                                  selected
                                    ? "bg-[#101211] text-[#F3EEDF]"
                                    : "text-[#D4D1C5] hover:bg-[#101211]/70"
                                }`}
                              >
                                <span className="text-xs truncate inline-flex items-center gap-1.5 min-w-0">
                                  <span className="truncate">{item.label}</span>
                                  {selected && (
                                    <Check className="w-3 h-3 text-[#FF790F] shrink-0" />
                                  )}
                                </span>
                                <span className="text-[10.5px] font-mono text-[#82877D] shrink-0">
                                  {item.context_window}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* 3. Thinking Budget selector */}
              <div className="sm:relative">
                <button
                  type="button"
                  onClick={() =>
                    setOpenMenu(openMenu === "thinking" ? null : "thinking")
                  }
                  aria-haspopup="listbox"
                  aria-expanded={openMenu === "thinking"}
                  aria-label={`Thinking budget: ${activeThinkingLabel}`}
                  className="h-7 sm:h-8 px-2 sm:px-2.5 rounded-lg bg-[#080A09] hover:bg-[#1A1C1A] border border-[#30332E] text-[11.5px] sm:text-xs text-[#A8ACA3] hover:text-[#F3EEDF] inline-flex items-center gap-1 sm:gap-1.5 whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-[#FF790F]"
                >
                  <Brain className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-[#82877D] shrink-0" aria-hidden="true" />
                  <span>
                    <span className="hidden sm:inline">Think: </span>
                    {activeThinkingLabel}
                  </span>
                </button>

                {openMenu === "thinking" && (
                  <div
                    role="listbox"
                    aria-label="Thinking budget"
                    className="absolute left-0 right-0 sm:right-auto sm:left-0 bottom-full mb-2 sm:w-40 rounded-xl border border-[#30332E] bg-[#1A1C1A] p-1 shadow-2xl z-40"
                  >
                    {THINKING_OPTIONS.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        role="option"
                        aria-selected={thinkingBudget === opt.id}
                        onClick={() => {
                          onThinkingBudgetChange(opt.id);
                          setOpenMenu(null);
                        }}
                        className={`w-full px-2.5 py-1.5 rounded-lg text-left text-xs flex items-center justify-between transition-colors ${
                          thinkingBudget === opt.id
                            ? "bg-[#101211] text-[#F3EEDF] font-medium"
                            : "text-[#A8ACA3] hover:bg-[#101211]/70 hover:text-[#F3EEDF]"
                        }`}
                      >
                        <span>{opt.label}</span>
                        {thinkingBudget === opt.id && (
                          <Check className="w-3 h-3 text-[#FF790F]" />
                        )}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* 4. Focus Mode preview selector */}
              <div className="sm:relative">
                <button
                  type="button"
                  onClick={() =>
                    setOpenMenu(openMenu === "focus" ? null : "focus")
                  }
                  aria-haspopup="listbox"
                  aria-expanded={openMenu === "focus"}
                  aria-label={`Focus mode: ${activeFocusLabel}`}
                  className="h-7 sm:h-8 px-2 sm:px-2.5 rounded-lg bg-[#080A09] hover:bg-[#1A1C1A] border border-[#30332E] text-[11.5px] sm:text-xs text-[#A8ACA3] hover:text-[#F3EEDF] inline-flex items-center gap-1 sm:gap-1.5 whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-[#FF790F]"
                >
                  <Compass className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-[#82877D] shrink-0" aria-hidden="true" />
                  <span>
                    <span className="hidden sm:inline">Focus: </span>
                    {activeFocusLabel}
                  </span>
                </button>

                {openMenu === "focus" && (
                  <div
                    role="listbox"
                    aria-label="Focus mode"
                    className="absolute left-0 right-0 sm:right-auto sm:left-0 bottom-full mb-2 sm:w-44 rounded-xl border border-[#30332E] bg-[#1A1C1A] p-1 shadow-2xl z-40"
                  >
                    {FOCUS_OPTIONS.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        role="option"
                        aria-selected={focusMode === opt.id}
                        onClick={() => {
                          onFocusModeChange(opt.id);
                          setOpenMenu(null);
                        }}
                        className={`w-full px-2.5 py-1.5 rounded-lg text-left text-xs flex items-center justify-between transition-colors ${
                          focusMode === opt.id
                            ? "bg-[#101211] text-[#F3EEDF] font-medium"
                            : "text-[#A8ACA3] hover:bg-[#101211]/70 hover:text-[#F3EEDF]"
                        }`}
                      >
                        <span>{opt.label}</span>
                        {focusMode === opt.id && (
                          <Check className="w-3 h-3 text-[#87C9AB]" />
                        )}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Right: Upload, Voice/Mic (left-aligned on mobile thumb zone) & Send / Stop (right-aligned) */}
            <div className="flex items-center justify-between sm:justify-end gap-1.5 w-full sm:w-auto pt-1 sm:pt-0 border-t border-[#30332E]/40 sm:border-t-0">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  aria-label="Attach files or images"
                  title="Attach files or images"
                  className="h-7 w-7 sm:h-8 sm:w-8 inline-flex items-center justify-center rounded-lg border border-[#30332E] bg-[#080A09] hover:bg-[#1A1C1A] text-[#A8ACA3] hover:text-[#F3EEDF] transition-colors shrink-0 focus-visible:outline-2 focus-visible:outline-[#FF790F]"
                >
                  <Paperclip className="w-3.5 h-3.5" />
                </button>

                <button
                  type="button"
                  onClick={toggleVoiceInput}
                  aria-pressed={isListening}
                  aria-label={isListening ? "Stop voice input" : "Toggle voice input"}
                  title={isListening ? "Stop voice input" : "Voice dictation"}
                  className={`h-7 w-7 sm:h-8 sm:w-8 inline-flex items-center justify-center rounded-lg border transition-colors shrink-0 focus-visible:outline-2 focus-visible:outline-[#FF790F] ${
                    isListening
                      ? "bg-[#24160B] border-[#FF790F] text-[#FF790F]"
                      : "bg-[#080A09] border-[#30332E] text-[#A8ACA3] hover:text-[#F3EEDF] hover:bg-[#1A1C1A]"
                  }`}
                >
                  {isListening ? (
                    <MicOff className="w-3.5 h-3.5" />
                  ) : (
                    <Mic className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>

              {isRunning ? (
                <button
                  type="button"
                  onClick={onStop}
                  aria-label="Stop active run"
                  className="h-7 sm:h-8 px-3 sm:px-3.5 rounded-lg bg-[#DC2626] hover:bg-[#EF4444] text-[#F3EEDF] text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-[#F3EEDF]"
                >
                  <Square className="w-3 h-3 fill-current" aria-hidden="true" />
                  Stop
                </button>
              ) : (
                <button
                  type="button"
                  disabled={!canSend}
                  onClick={onSubmit}
                  aria-label="Send command"
                  className={`h-7 sm:h-8 px-3 sm:px-3.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-[#F3EEDF] ${
                    canSend
                      ? "bg-[#FF790F] hover:bg-[#FF8C31] text-[#080A09]"
                      : "bg-[#1A1C1A] text-[#82877D] border border-[#30332E] cursor-not-allowed"
                  }`}
                >
                  <span>Send</span>
                  <ArrowUp className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Composer Footer Telemetry Bar + /compact button (Desktop only; lives in Mobile Context Sheet on phones) */}
        <div
          aria-label="Composer session telemetry"
          className="hidden sm:flex mt-1.5 px-1 items-center justify-between gap-2 text-[11px] font-mono text-[#82877D] relative"
        >
          {/* Left: Local indicator + active Git branch */}
          <div className="flex items-center gap-1.5 sm:gap-2 min-w-0 flex-1">
            <span className="inline-flex items-center gap-1 text-[#A8ACA3] shrink-0">
              <Laptop className="w-3 h-3 text-[#87C9AB] shrink-0" aria-hidden="true" />
              <span>Local</span>
            </span>
            <span className="text-[#30332E] shrink-0" aria-hidden="true">
              ·
            </span>
            <span
              title={`Active branch: ${activeBranch}`}
              className="inline-flex items-center gap-1 text-[#A8ACA3] min-w-0 truncate"
            >
              <GitBranch className="w-3 h-3 text-[#82877D] shrink-0" aria-hidden="true" />
              <span className="truncate">{activeBranch}</span>
            </span>
          </div>

          {/* Right: Live session cost ($0.00) + circular Context Window ring + compact /compact button */}
          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            <span
              title="Sovereign free-tier pool routing — zero direct billing"
              className="tabular-nums text-[#87C9AB]"
            >
              {sessionTelemetry.costDisplay}
            </span>

            <div
              className="sm:relative"
              onMouseEnter={() => setContextTooltipOpen(true)}
              onMouseLeave={() => setContextTooltipOpen(false)}
            >
              <button
                type="button"
                onFocus={() => setContextTooltipOpen(true)}
                onBlur={() => setContextTooltipOpen(false)}
                onClick={() => setContextTooltipOpen((prev) => !prev)}
                title={`Context Window: ${sessionTelemetry.contextPct}% (${sessionTelemetry.estimatedTokens.toLocaleString()} / ${sessionTelemetry.contextLimit.toLocaleString()} tokens est.)`}
                aria-label={`Context window usage ${sessionTelemetry.contextPct} percent, approximately ${sessionTelemetry.estimatedTokens.toLocaleString()} of ${sessionTelemetry.contextLimit.toLocaleString()} tokens`}
                className="inline-flex items-center gap-1.5 text-[#A8ACA3] hover:text-[#F3EEDF] transition-colors focus-visible:outline-2 focus-visible:outline-[#FF790F] rounded"
              >
                {(() => {
                  const radius = 6;
                  const circumference = 2 * Math.PI * radius;
                  const offset =
                    circumference * (1 - sessionTelemetry.contextPct / 100);
                  const strokeColor =
                    sessionTelemetry.contextPct >= 85
                      ? "#F87171"
                      : sessionTelemetry.contextPct >= 65
                      ? "#FF790F"
                      : "#87C9AB";
                  return (
                    <svg
                      width="16"
                      height="16"
                      viewBox="0 0 16 16"
                      aria-hidden="true"
                      className="-rotate-90 shrink-0"
                    >
                      <circle
                        cx="8"
                        cy="8"
                        r={radius}
                        fill="none"
                        stroke="#30332E"
                        strokeWidth="2"
                      />
                      <circle
                        cx="8"
                        cy="8"
                        r={radius}
                        fill="none"
                        stroke={strokeColor}
                        strokeWidth="2"
                        strokeDasharray={circumference}
                        strokeDashoffset={offset}
                        strokeLinecap="round"
                      />
                    </svg>
                  );
                })()}
                <span className="tabular-nums text-[#DFDCD0]">
                  {sessionTelemetry.contextPct}%
                </span>
              </button>

              {contextTooltipOpen && (
                <div
                  role="tooltip"
                  className="absolute left-0 right-0 sm:left-auto sm:right-0 bottom-full mb-2 sm:w-64 rounded-lg border border-[#30332E] bg-[#1A1C1A] p-2.5 shadow-xl z-40 pointer-events-none"
                >
                  <div className="flex items-center justify-between text-[11px] text-[#F3EEDF] font-medium">
                    <span>Context Window</span>
                    <span className="tabular-nums text-[#87C9AB]">
                      {sessionTelemetry.contextPct}%
                    </span>
                  </div>
                  <div className="mt-1 text-[10.5px] tabular-nums text-[#A8ACA3]">
                    ~{sessionTelemetry.estimatedTokens.toLocaleString()} /{" "}
                    {sessionTelemetry.contextLimit.toLocaleString()} tokens est.
                  </div>
                  <div className="mt-1 text-[10px] text-[#82877D]">
                    Auto-compaction (<code className="text-[#A8ACA3]">/compact</code>) triggers near ceiling.
                  </div>
                </div>
              )}
            </div>

            {/* Compact /compact Context Compaction Button */}
            <button
              type="button"
              onClick={onCompactContext}
              title="Compact conversation context window (/compact)"
              aria-label="Compact conversation context window"
              className={`h-5 px-1.5 rounded border text-[10px] font-mono inline-flex items-center gap-1 transition-colors shrink-0 ${
                compactedRecently
                  ? "bg-[#164E3F]/50 border-[#87C9AB]/50 text-[#87C9AB]"
                  : "bg-[#101211] border-[#30332E] text-[#A8ACA3] hover:text-[#F3EEDF] hover:border-[#FF790F]/50"
              }`}
            >
              <Minimize2 className="w-2.5 h-2.5" aria-hidden="true" />
              <span>{compactedRecently ? "Compacted" : "/compact"}</span>
            </button>
          </div>
        </div>
      </div>

      {/* MOBILE NATIVE BOTTOM SHEET: Select mode */}
      <MobileBottomSheet
        open={mobileSheet === "mode"}
        title="Select mode"
        subtitle="Choose how RON-SHO Harness executes this run"
        onClose={() => setMobileSheet(null)}
      >
        <div className="divide-y divide-[#222522]">
          {MODE_OPTIONS.map((opt) => {
            const selected = opt.id === mode;
            const Icon =
              opt.id === "ask"
                ? MessageSquare
                : opt.id === "plan"
                ? ListChecks
                : opt.id === "build"
                ? Hammer
                : opt.id === "audit"
                ? ShieldAlert
                : Users;

            return (
              <button
                key={opt.id}
                type="button"
                disabled={opt.locked}
                onClick={() => {
                  if (!opt.locked) {
                    onModeChange(opt.id);
                    setMobileSheet(null);
                  }
                }}
                className={`w-full py-3.5 px-1 text-left flex items-start gap-3 transition-colors ${
                  opt.locked
                    ? "opacity-50 cursor-not-allowed"
                    : "active:bg-[#1A1C1A] rounded-xl"
                }`}
              >
                <div
                  className={`mt-0.5 w-8 h-8 rounded-xl border inline-flex items-center justify-center shrink-0 ${
                    selected
                      ? "bg-[#24160B] border-[#FF790F]/50 text-[#FF790F]"
                      : "bg-[#191C1A] border-[#2A2D28] text-[#A8ACA3]"
                  }`}
                >
                  <Icon className="w-4 h-4" aria-hidden="true" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[14px] font-medium text-[#F3EEDF]">
                      {opt.label}
                    </span>
                    {opt.locked ? (
                      <span className="inline-flex items-center gap-1 text-[10.5px] font-mono text-[#82877D]">
                        <Lock className="w-3 h-3" />
                        Wave 2+
                      </span>
                    ) : selected ? (
                      <Check className="w-4 h-4 text-[#FF790F] shrink-0" />
                    ) : null}
                  </div>
                  <p className="mt-0.5 text-[12px] text-[#82877D] leading-snug">
                    {opt.description}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </MobileBottomSheet>

      {/* MOBILE NATIVE BOTTOM SHEET: Select model */}
      <MobileBottomSheet
        open={mobileSheet === "model"}
        title="Select model"
        subtitle="Free-tier provider pools with automatic quota failover"
        onClose={() => setMobileSheet(null)}
      >
        <div className="space-y-4">
          {autoModel && (
            <button
              type="button"
              onClick={() => {
                onModelChange(autoModel.model_id);
                setMobileSheet(null);
              }}
              className={`w-full p-3.5 rounded-2xl border text-left transition-colors ${
                modelId === autoModel.model_id
                  ? "bg-[#164E3F]/30 border-[#87C9AB]/50"
                  : "bg-[#181B19] border-[#2A2D28]"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[13.5px] font-semibold text-[#F3EEDF] inline-flex items-center gap-2">
                  <Cpu className="w-4 h-4 text-[#87C9AB]" aria-hidden="true" />
                  <span>{autoModel.label}</span>
                </span>
                <span className="inline-flex items-center gap-2 font-mono text-[11px] tabular-nums text-[#87C9AB]">
                  Pool {avgRemoteQuota}%
                  {modelId === autoModel.model_id && (
                    <Check className="w-4 h-4 text-[#87C9AB]" />
                  )}
                </span>
              </div>
              <p className="mt-1 text-[12px] text-[#A8ACA3] leading-snug">
                {autoModel.tagline}
              </p>
            </button>
          )}

          {PROVIDER_GROUPS.map((group) => {
            const groupModels = models.filter((m) => m.provider === group);
            const quota = getQuotaForProvider(group);
            return (
              <div key={group} className="space-y-1.5">
                <div className="px-1 flex items-center justify-between text-[11px] font-mono">
                  <span className="uppercase tracking-wider text-[#82877D]">
                    {group}
                  </span>
                  {quota && (
                    <span
                      className={`tabular-nums ${
                        quota.remaining_pct <= 20
                          ? "text-[#F5B942]"
                          : "text-[#87C9AB]"
                      }`}
                    >
                      {quota.remaining_pct}% left
                    </span>
                  )}
                </div>
                <div className="rounded-2xl border border-[#252824] bg-[#161917] divide-y divide-[#222522] overflow-hidden">
                  {groupModels.map((item) => {
                    const selected = item.model_id === modelId;
                    return (
                      <button
                        key={item.model_id}
                        type="button"
                        onClick={() => {
                          onModelChange(item.model_id);
                          setMobileSheet(null);
                        }}
                        className={`w-full px-3.5 py-3 text-left flex items-center justify-between gap-3 transition-colors ${
                          selected ? "bg-[#1D211E]" : "active:bg-[#1A1C1A]"
                        }`}
                      >
                        <span className="text-[13px] font-medium text-[#F3EEDF] truncate">
                          {item.label}
                        </span>
                        <span className="inline-flex items-center gap-2 shrink-0">
                          <span className="text-[11px] font-mono text-[#82877D]">
                            {item.context_window}
                          </span>
                          {selected && (
                            <Check className="w-4 h-4 text-[#FF790F]" />
                          )}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </MobileBottomSheet>
    </div>
  );
};
