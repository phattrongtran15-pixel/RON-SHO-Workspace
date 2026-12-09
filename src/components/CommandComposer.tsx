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
} from "lucide-react";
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
  isRunning: boolean;
  onSubmit: () => void;
  onStop: () => void;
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
  isRunning,
  onSubmit,
  onStop,
}) => {
  const [openMenu, setOpenMenu] = useState<"mode" | "model" | "thinking" | "focus" | null>(
    null
  );
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const composerRef = useRef<HTMLDivElement | null>(null);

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

  // Detect active @ file mention or / skill trigger at end of prompt
  const mentionMatch = prompt.match(/(?:^|\s)@([\w./-]*)$/);
  const skillMatch = !mentionMatch ? prompt.match(/(?:^|\s)\/([\w-]*)$/) : null;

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
    <div ref={composerRef} className="shrink-0 px-3 sm:px-6 pt-2 pb-2.5 bg-[#080A09]">
      <div className="max-w-3xl mx-auto relative">
        {/* @ File Mention or / Skill Inline Popover */}
        {(filteredFiles.length > 0 || filteredSkills.length > 0) && (
          <div
            role="listbox"
            aria-label={filteredFiles.length > 0 ? "File mentions" : "Workspace skills"}
            className="absolute left-0 right-0 bottom-full mb-2 rounded-xl border border-[#30332E] bg-[#1A1C1A] p-1.5 shadow-2xl z-30"
          >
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
        <div className="rounded-xl border border-[#30332E] bg-[#101211] focus-within:border-[#4B5048] transition-colors">
          {/* Auto-resizing Textarea */}
          <div className="px-3.5 pt-3 pb-1.5">
            <textarea
              ref={textareaRef}
              rows={1}
              value={prompt}
              onChange={(e) => onPromptChange(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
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
              placeholder="Command RON-SHO Workspace… (@ file mention, / skill)"
              aria-label="Command prompt"
              className="w-full resize-none bg-transparent text-[14.5px] leading-relaxed text-[#F3EEDF] placeholder:text-[#82877D] focus:outline-none max-h-[180px]"
            />
          </div>

          {/* Control Bar */}
          <div className="px-2.5 pb-2.5 pt-1 flex flex-wrap items-center justify-between gap-2 border-t border-[#30332E]/50">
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
                  className="h-8 px-2.5 rounded-lg bg-[#1A1C1A] hover:bg-[#232623] border border-[#30332E] text-xs font-medium text-[#F3EEDF] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-[#FF790F]"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-[#FF790F]" aria-hidden="true" />
                  <span>{activeModeLabel}</span>
                  <ChevronDown className="w-3 h-3 text-[#82877D]" aria-hidden="true" />
                </button>

                {openMenu === "mode" && (
                  <div
                    role="listbox"
                    aria-label="Select mode"
                    className="absolute left-0 bottom-full mb-2 w-64 rounded-xl border border-[#30332E] bg-[#1A1C1A] p-1.5 shadow-2xl z-40"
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
              <div className="relative">
                <button
                  type="button"
                  onClick={() =>
                    setOpenMenu(openMenu === "model" ? null : "model")
                  }
                  aria-haspopup="listbox"
                  aria-expanded={openMenu === "model"}
                  aria-label={`Model: ${activeModel?.label ?? modelId}`}
                  className="h-8 px-2.5 rounded-lg bg-[#1A1C1A] hover:bg-[#232623] border border-[#30332E] text-xs font-medium text-[#F3EEDF] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 max-w-[210px] sm:max-w-[260px] transition-colors focus-visible:outline-2 focus-visible:outline-[#FF790F]"
                >
                  <Cpu className="w-3.5 h-3.5 text-[#87C9AB] shrink-0" aria-hidden="true" />
                  <span className="truncate">
                    {activeModel?.label ?? modelId}
                  </span>
                  <span className="font-mono text-[10px] tabular-nums text-[#87C9AB] shrink-0">
                    {avgRemoteQuota}%
                  </span>
                  <ChevronDown className="w-3 h-3 text-[#82877D] shrink-0" aria-hidden="true" />
                </button>

                {openMenu === "model" && (
                  <div
                    role="listbox"
                    aria-label="Select model"
                    className="absolute left-0 bottom-full mb-2 w-80 max-w-[88vw] max-h-[340px] overflow-y-auto rounded-xl border border-[#30332E] bg-[#1A1C1A] p-2 shadow-2xl z-40 space-y-2"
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
                          <span className="text-xs font-semibold text-[#F3EEDF] inline-flex items-center gap-1.5">
                            {autoModel.label}
                            {modelId === autoModel.model_id && (
                              <Check className="w-3 h-3 text-[#87C9AB]" />
                            )}
                          </span>
                          <span className="font-mono text-[11px] tabular-nums text-[#87C9AB]">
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
                          <div className="px-2 pt-1 flex items-center justify-between text-[11px]">
                            <span className="font-medium text-[#82877D]">
                              {group}
                            </span>
                            {quota && (
                              <span
                                className={`font-mono tabular-nums ${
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
                                <span className="text-xs truncate inline-flex items-center gap-1.5">
                                  {item.label}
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
              <div className="relative">
                <button
                  type="button"
                  onClick={() =>
                    setOpenMenu(openMenu === "thinking" ? null : "thinking")
                  }
                  aria-haspopup="listbox"
                  aria-expanded={openMenu === "thinking"}
                  aria-label={`Thinking budget: ${activeThinkingLabel}`}
                  className="h-8 px-2.5 rounded-lg bg-[#080A09] hover:bg-[#1A1C1A] border border-[#30332E] text-xs text-[#A8ACA3] hover:text-[#F3EEDF] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-[#FF790F]"
                >
                  <Brain className="w-3.5 h-3.5 text-[#82877D]" aria-hidden="true" />
                  <span>Think: {activeThinkingLabel}</span>
                </button>

                {openMenu === "thinking" && (
                  <div
                    role="listbox"
                    aria-label="Thinking budget"
                    className="absolute left-0 bottom-full mb-2 w-40 rounded-xl border border-[#30332E] bg-[#1A1C1A] p-1 shadow-2xl z-40"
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
              <div className="relative">
                <button
                  type="button"
                  onClick={() =>
                    setOpenMenu(openMenu === "focus" ? null : "focus")
                  }
                  aria-haspopup="listbox"
                  aria-expanded={openMenu === "focus"}
                  aria-label={`Focus mode: ${activeFocusLabel}`}
                  className="h-8 px-2.5 rounded-lg bg-[#080A09] hover:bg-[#1A1C1A] border border-[#30332E] text-xs text-[#A8ACA3] hover:text-[#F3EEDF] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-[#FF790F]"
                >
                  <Compass className="w-3.5 h-3.5 text-[#82877D]" aria-hidden="true" />
                  <span>Focus: {activeFocusLabel}</span>
                </button>

                {openMenu === "focus" && (
                  <div
                    role="listbox"
                    aria-label="Focus mode"
                    className="absolute left-0 bottom-full mb-2 w-44 rounded-xl border border-[#30332E] bg-[#1A1C1A] p-1 shadow-2xl z-40"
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

            {/* Right: Hints + Send / Immediate Stop Button */}
            <div className="flex items-center gap-2.5 ml-auto">
              <span className="hidden md:inline text-[11px] font-mono text-[#82877D] whitespace-nowrap">
                @ file · / skill
              </span>

              {isRunning ? (
                <button
                  type="button"
                  onClick={onStop}
                  aria-label="Stop active run"
                  className="h-8 px-3.5 rounded-lg bg-[#DC2626] hover:bg-[#EF4444] text-[#F3EEDF] text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-[#F3EEDF]"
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
                  className={`h-8 px-3.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-[#F3EEDF] ${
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
      </div>
    </div>
  );
};
