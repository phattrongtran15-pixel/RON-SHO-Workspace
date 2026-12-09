import React, { useState } from "react";
import {
  Brain,
  CheckCircle2,
  Cpu,
  KeyRound,
  Loader2,
  Plus,
  ShieldAlert,
  Sparkles,
  Trash2,
  Wifi,
  XCircle,
} from "lucide-react";
import type {
  HarnessMode,
  ProviderQuota,
  SovereignMode,
  ThinkingBudget,
} from "../../contracts/harness";
import type {
  CustomGatewayProvider,
  MemoryPreferenceItem,
  WorkspacePreferences,
} from "./types";
import { ToggleSwitch } from "./GeneralSections";

const CORE_PROVIDER_META: Record<
  string,
  { envVar: string; maskedKey: string; badge: string }
> = {
  "Gemini Free Pool": {
    envVar: "GEMINI_POOL_KEY",
    maskedKey: "••••4a9c",
    badge: "Daemon Managed",
  },
  "OpenRouter Free": {
    envVar: "OPENROUTER_FREE_KEY",
    maskedKey: "••••8f1e",
    badge: "Daemon Managed",
  },
  "Groq / Cerebras": {
    envVar: "GROQ_CEREBRAS_KEY",
    maskedKey: "••••c20b",
    badge: "Daemon Managed",
  },
};

/* ── 5. AI Providers ─────────────────────────────────────────────────────── */

interface AiProvidersSectionProps {
  quotaStatus: ProviderQuota[];
  preferences: WorkspacePreferences;
  onUpdatePreferences: (patch: Partial<WorkspacePreferences>) => void;
}

export const AiProvidersSection: React.FC<AiProvidersSectionProps> = ({
  quotaStatus,
  preferences,
  onUpdatePreferences,
}) => {
  const [showAddForm, setShowAddForm] = useState(false);
  const [newName, setNewName] = useState("");
  const [newEndpoint, setNewEndpoint] = useState("http://127.0.0.1:8791/v1/custom");
  const [newEnvVar, setNewEnvVar] = useState("RONSHO_PROVIDER_KEY");

  const coreThree = quotaStatus.filter((q) => q.provider !== "Local Offline");

  const handleAddProvider = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = newName.trim();
    if (!trimmedName) return;
    const created: CustomGatewayProvider = {
      id: `gw-${Date.now().toString(36)}`,
      name: trimmedName,
      endpointUrl: newEndpoint.trim() || "http://127.0.0.1:8791/v1/proxy",
      envVarName:
        newEnvVar.trim().toUpperCase().replace(/[^A-Z0-9_]/g, "_") ||
        "RONSHO_CUSTOM_KEY",
      resetWindow: "Custom Pool",
      remainingPct: 100,
    };
    onUpdatePreferences({
      customProviders: [...preferences.customProviders, created],
    });
    setNewName("");
    setShowAddForm(false);
  };

  const handleRemoveCustomProvider = (id: string) => {
    onUpdatePreferences({
      customProviders: preferences.customProviders.filter((p) => p.id !== id),
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-[11.5px] text-[#5B6059] dark:text-[#82877D]">
          Keys remain sealed in the backend harness daemon; frontend displays masked env references only.
        </p>
        <button
          type="button"
          onClick={() => setShowAddForm((prev) => !prev)}
          className="h-8 px-3 rounded-lg bg-[#FF790F] hover:bg-[#FF8C31] text-[#080A09] text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 transition-colors"
        >
          <Plus className="w-3.5 h-3.5" />
          Add AI Provider
        </button>
      </div>

      {/* Inline Add Custom Gateway Form (Env Var reference only — zero raw secret input) */}
      {showAddForm && (
        <form
          onSubmit={handleAddProvider}
          className="rounded-xl border border-[#FF790F]/50 bg-[#FFF8F1] dark:bg-[#16120E] p-4 space-y-3"
        >
          <div className="text-xs font-semibold text-[#111312] dark:text-[#F3EEDF]">
            Register Daemon-Managed Gateway
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <input
              type="text"
              required
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Provider name (e.g. Together Pool)"
              aria-label="New provider name"
              className="h-8 px-2.5 rounded-lg bg-white dark:bg-[#080A09] border border-[#D4D1C7] dark:border-[#30332E] text-xs text-[#111312] dark:text-[#F3EEDF] focus:outline-none focus:border-[#FF790F]"
            />
            <input
              type="text"
              value={newEndpoint}
              onChange={(e) => setNewEndpoint(e.target.value)}
              placeholder="Gateway endpoint URL"
              aria-label="Gateway endpoint URL"
              className="h-8 px-2.5 rounded-lg bg-white dark:bg-[#080A09] border border-[#D4D1C7] dark:border-[#30332E] text-xs font-mono text-[#111312] dark:text-[#F3EEDF] focus:outline-none focus:border-[#FF790F]"
            />
            <input
              type="text"
              value={newEnvVar}
              onChange={(e) => setNewEnvVar(e.target.value)}
              placeholder="Daemon ENV var name"
              aria-label="Daemon environment variable name"
              className="h-8 px-2.5 rounded-lg bg-white dark:bg-[#080A09] border border-[#D4D1C7] dark:border-[#30332E] text-xs font-mono text-[#111312] dark:text-[#F3EEDF] focus:outline-none focus:border-[#FF790F]"
            />
          </div>
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="h-7 px-3 rounded-lg border border-[#D4D1C7] dark:border-[#30332E] text-xs text-[#4A4E48] dark:text-[#A8ACA3]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="h-7 px-3 rounded-lg bg-[#164E3F] text-[#F3EEDF] text-xs font-semibold hover:bg-[#1B5E4C]"
            >
              Register Pool
            </button>
          </div>
        </form>
      )}

      {/* 4-Provider Cards (3 Sovereign Pools + Custom Gateway(s)) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {coreThree.map((q) => {
          const meta = CORE_PROVIDER_META[q.provider] ?? {
            envVar: "HARNESS_POOL_KEY",
            maskedKey: "••••0000",
            badge: "Daemon Managed",
          };
          const isLow = q.remaining_pct <= 20;
          return (
            <div
              key={q.provider}
              className="rounded-xl border border-[#D4D1C7] dark:border-[#30332E] bg-white dark:bg-[#0C0E0D] p-4 space-y-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-xs font-semibold text-[#111312] dark:text-[#F3EEDF]">
                    {q.provider}
                  </h3>
                  <div className="text-[11px] font-mono text-[#6E736B] dark:text-[#82877D] mt-0.5">
                    Reset: {q.reset_window}
                  </div>
                </div>
                <span
                  className={`font-mono text-xs font-semibold tabular-nums ${
                    isLow
                      ? "text-[#D97706] dark:text-[#F5B942]"
                      : "text-[#164E3F] dark:text-[#87C9AB]"
                  }`}
                >
                  {q.remaining_pct}%
                </span>
              </div>

              {/* Live Quota Bar */}
              <div className="h-1.5 w-full rounded-full bg-[#E5E2D9] dark:bg-[#1A1C1A] overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-200 ${
                    isLow ? "bg-[#F5B942]" : "bg-[#164E3F] dark:bg-[#87C9AB]"
                  }`}
                  style={{
                    width: `${Math.min(100, Math.max(0, q.remaining_pct))}%`,
                  }}
                />
              </div>

              {/* Masked Env / Key Status */}
              <div className="pt-1 border-t border-[#ECE9E0] dark:border-[#30332E]/60 flex items-center justify-between gap-2 text-[10.5px] font-mono">
                <span className="inline-flex items-center gap-1.5 text-[#555A53] dark:text-[#A8ACA3] truncate">
                  <KeyRound className="w-3 h-3 text-[#FF790F] shrink-0" />
                  <span className="truncate">
                    {meta.envVar} · {meta.maskedKey}
                  </span>
                </span>
                <span className="text-[#164E3F] dark:text-[#87C9AB] shrink-0">
                  {q.status}
                </span>
              </div>
            </div>
          );
        })}

        {preferences.customProviders.map((gw, idx) => (
          <div
            key={gw.id}
            className="rounded-xl border border-[#D4D1C7] dark:border-[#30332E] bg-white dark:bg-[#0C0E0D] p-4 space-y-3"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <h3 className="text-xs font-semibold text-[#111312] dark:text-[#F3EEDF] truncate">
                  {gw.name}
                </h3>
                <div className="text-[11px] font-mono text-[#6E736B] dark:text-[#82877D] mt-0.5 truncate">
                  {gw.resetWindow} · {gw.endpointUrl}
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <span className="font-mono text-xs font-semibold tabular-nums text-[#164E3F] dark:text-[#87C9AB]">
                  {gw.remainingPct}%
                </span>
                {idx > 0 && (
                  <button
                    type="button"
                    onClick={() => handleRemoveCustomProvider(gw.id)}
                    aria-label={`Remove ${gw.name}`}
                    className="p-1 rounded text-[#6E736B] hover:text-[#DC2626] dark:hover:text-[#FCA5A5]"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                )}
              </div>
            </div>

            <div className="h-1.5 w-full rounded-full bg-[#E5E2D9] dark:bg-[#1A1C1A] overflow-hidden">
              <div
                className="h-full rounded-full bg-[#164E3F] dark:bg-[#87C9AB]"
                style={{ width: `${gw.remainingPct}%` }}
              />
            </div>

            <div className="pt-1 border-t border-[#ECE9E0] dark:border-[#30332E]/60 flex items-center justify-between gap-2 text-[10.5px] font-mono">
              <span className="inline-flex items-center gap-1.5 text-[#555A53] dark:text-[#A8ACA3] truncate">
                <KeyRound className="w-3 h-3 text-[#FF790F] shrink-0" />
                <span className="truncate">{gw.envVarName} · ••••proxy</span>
              </span>
              <span className="text-[#164E3F] dark:text-[#87C9AB] shrink-0">
                READY
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

/* ── 6. Local Model Server ───────────────────────────────────────────────── */

const LOCAL_FALLBACK_MODELS = [
  { id: "local/deepseek-r1-8b", label: "local/deepseek-r1-8b (Recommended · 64K)" },
  { id: "ollama/qwen2.5-coder:14b", label: "ollama/qwen2.5-coder:14b (Code · 32K)" },
  { id: "lmstudio/llama-3.1-8b-instruct", label: "lmstudio/llama-3.1-8b-instruct (Fast · 128K)" },
  { id: "local/gemma-3-12b-it", label: "local/gemma-3-12b-it (Balanced · 128K)" },
];

interface LocalServerSectionProps {
  harnessMode: HarnessMode;
  preferences: WorkspacePreferences;
  onUpdatePreferences: (patch: Partial<WorkspacePreferences>) => void;
}

export const LocalServerSection: React.FC<LocalServerSectionProps> = ({
  harnessMode,
  preferences,
  onUpdatePreferences,
}) => {
  const [probeState, setProbeState] = useState<
    | { status: "idle" }
    | { status: "testing" }
    | { status: "ok"; detail: string }
    | { status: "error"; detail: string }
  >({ status: "idle" });

  const handleTestConnection = async () => {
    const target = preferences.localServerUrl.trim();
    if (!target) {
      setProbeState({ status: "error", detail: "Enter a local server URL first." });
      return;
    }

    setProbeState({ status: "testing" });

    if (harnessMode === "mock") {
      await new Promise((r) => setTimeout(r, 320));
      setProbeState({
        status: "ok",
        detail: `Mock loopback reachable · 18ms · 3 local models detected (${preferences.localFallbackModel})`,
      });
      return;
    }

    const started = performance.now();
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 2500);
    try {
      const clean = target.replace(/\/+$/, "");
      const res = await fetch(`${clean}/api/tags`, { signal: controller.signal });
      const elapsed = Math.round(performance.now() - started);
      if (!res.ok) {
        setProbeState({
          status: "error",
          detail: `Server responded HTTP ${res.status} (${elapsed}ms)`,
        });
      } else {
        setProbeState({
          status: "ok",
          detail: `Connected to ${clean} · ${elapsed}ms · Ready for offline fallback`,
        });
      }
    } catch {
      setProbeState({
        status: "error",
        detail: `No local daemon reachable at ${target}. Ensure Ollama or LM Studio is running.`,
      });
    } finally {
      window.clearTimeout(timer);
    }
  };

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-[#D4D1C7] dark:border-[#30332E] bg-white dark:bg-[#0C0E0D] p-4 space-y-3">
        <div className="flex items-center gap-2">
          <Cpu className="w-3.5 h-3.5 text-[#FF790F]" />
          <h3 className="text-xs font-semibold text-[#111312] dark:text-[#F3EEDF]">
            Ollama / LM Studio Endpoint
          </h3>
        </div>

        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            aria-label="Local model server base URL"
            value={preferences.localServerUrl}
            onChange={(e) => {
              onUpdatePreferences({ localServerUrl: e.target.value });
              setProbeState({ status: "idle" });
            }}
            placeholder="http://127.0.0.1:11434"
            className="flex-1 h-9 px-3 rounded-lg bg-[#F4F2EC] dark:bg-[#080A09] border border-[#D4D1C7] dark:border-[#30332E] text-xs font-mono text-[#111312] dark:text-[#F3EEDF] focus:outline-none focus:border-[#FF790F]"
          />
          <button
            type="button"
            onClick={() => void handleTestConnection()}
            disabled={probeState.status === "testing"}
            className="h-9 px-3.5 rounded-lg border border-[#D4D1C7] dark:border-[#30332E] bg-[#F4F2EC] dark:bg-[#1A1C1A] hover:bg-[#E7E4DA] dark:hover:bg-[#232623] text-xs font-medium text-[#111312] dark:text-[#F3EEDF] inline-flex items-center justify-center gap-1.5 shrink-0 transition-colors"
          >
            {probeState.status === "testing" ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin text-[#FF790F]" />
            ) : (
              <Wifi className="w-3.5 h-3.5 text-[#164E3F] dark:text-[#87C9AB]" />
            )}
            Test Connection
          </button>
        </div>

        {probeState.status === "ok" && (
          <div className="rounded-lg border border-[#164E3F]/40 bg-[#164E3F]/10 dark:bg-[#164E3F]/25 px-3 py-2 text-[11.5px] font-mono text-[#164E3F] dark:text-[#87C9AB] flex items-center gap-2">
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
            <span>{probeState.detail}</span>
          </div>
        )}

        {probeState.status === "error" && (
          <div className="rounded-lg border border-[#B91C1C]/40 bg-[#FEF2F2] dark:bg-[#220E0E] px-3 py-2 text-[11.5px] font-mono text-[#991B1B] dark:text-[#FCA5A5] flex items-center gap-2">
            <XCircle className="w-3.5 h-3.5 shrink-0" />
            <span>{probeState.detail}</span>
          </div>
        )}
      </div>

      {/* Fallback Model Selector */}
      <div className="rounded-xl border border-[#D4D1C7] dark:border-[#30332E] bg-white dark:bg-[#0C0E0D] p-4 space-y-2.5">
        <label
          htmlFor="local-fallback-model"
          className="text-xs font-semibold text-[#111312] dark:text-[#F3EEDF] block"
        >
          Local Fallback Model
        </label>
        <p className="text-[11px] text-[#5B6059] dark:text-[#82877D]">
          Engaged automatically when all cloud free-tier quota pools hit exhaustion or Tailnet is offline.
        </p>
        <select
          id="local-fallback-model"
          value={preferences.localFallbackModel}
          onChange={(e) =>
            onUpdatePreferences({ localFallbackModel: e.target.value })
          }
          className="w-full h-9 px-3 rounded-lg bg-[#F4F2EC] dark:bg-[#080A09] border border-[#D4D1C7] dark:border-[#30332E] text-xs font-mono text-[#111312] dark:text-[#F3EEDF] focus:outline-none focus:border-[#FF790F]"
        >
          {LOCAL_FALLBACK_MODELS.map((m) => (
            <option key={m.id} value={m.id}>
              {m.label}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
};

/* ── 7. Agent Behavior ───────────────────────────────────────────────────── */

const BUDGET_OPTIONS: { value: ThinkingBudget; label: string }[] = [
  { value: "off", label: "Off" },
  { value: "low", label: "Low" },
  { value: "medium", label: "Med" },
  { value: "high", label: "High" },
];

interface AgentBehaviorSectionProps {
  preferences: WorkspacePreferences;
  onUpdatePreferences: (patch: Partial<WorkspacePreferences>) => void;
}

export const AgentBehaviorSection: React.FC<AgentBehaviorSectionProps> = ({
  preferences,
  onUpdatePreferences,
}) => {
  return (
    <div className="space-y-4">
      {/* Default Mode & Thinking Budget */}
      <div className="rounded-xl border border-[#D4D1C7] dark:border-[#30332E] bg-white dark:bg-[#0C0E0D] p-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-2">
          <span className="text-xs font-semibold text-[#111312] dark:text-[#F3EEDF] block">
            Default Mode
          </span>
          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-lg bg-[#F4F2EC] dark:bg-[#080A09] border border-[#D4D1C7] dark:border-[#30332E]">
            {(["ask", "plan"] as SovereignMode[]).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => onUpdatePreferences({ defaultMode: m })}
                className={`h-8 rounded-md text-xs font-medium capitalize transition-colors ${
                  preferences.defaultMode === m
                    ? "bg-[#FF790F] text-[#080A09] font-semibold"
                    : "text-[#555A53] dark:text-[#A8ACA3] hover:text-[#111312] dark:hover:text-[#F3EEDF]"
                }`}
              >
                {m}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <span className="text-xs font-semibold text-[#111312] dark:text-[#F3EEDF] block">
            Default Thinking Budget
          </span>
          <div className="grid grid-cols-4 gap-1 p-1 rounded-lg bg-[#F4F2EC] dark:bg-[#080A09] border border-[#D4D1C7] dark:border-[#30332E]">
            {BUDGET_OPTIONS.map((b) => (
              <button
                key={b.value}
                type="button"
                onClick={() =>
                  onUpdatePreferences({ defaultThinkingBudget: b.value })
                }
                className={`h-8 rounded-md text-xs font-medium transition-colors ${
                  preferences.defaultThinkingBudget === b.value
                    ? "bg-[#164E3F] text-[#F3EEDF] dark:text-[#87C9AB] font-semibold"
                    : "text-[#555A53] dark:text-[#A8ACA3] hover:text-[#111312] dark:hover:text-[#F3EEDF]"
                }`}
              >
                {b.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Auto-compaction /compact Threshold */}
      <div className="rounded-xl border border-[#D4D1C7] dark:border-[#30332E] bg-white dark:bg-[#0C0E0D] p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="text-xs font-semibold text-[#111312] dark:text-[#F3EEDF] inline-flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-[#FF790F]" />
              Auto-compaction (<code className="font-mono">/compact</code>) Threshold
            </h3>
            <p className="text-[11px] text-[#5B6059] dark:text-[#82877D] mt-0.5">
              Automatically summarize older turns into Work ID memory when context reaches this ceiling.
            </p>
          </div>
          <span className="font-mono text-sm font-semibold tabular-nums text-[#FF790F]">
            {preferences.compactThresholdPct}%
          </span>
        </div>

        <input
          type="range"
          min={60}
          max={95}
          step={5}
          aria-label="Auto-compaction threshold percentage"
          value={preferences.compactThresholdPct}
          onChange={(e) =>
            onUpdatePreferences({
              compactThresholdPct: Number(e.target.value),
            })
          }
          className="w-full accent-[#FF790F] cursor-pointer"
        />
        <div className="flex justify-between text-[10.5px] font-mono tabular-nums text-[#6E736B] dark:text-[#82877D]">
          <span>60% (Aggressive)</span>
          <span>80% (Balanced)</span>
          <span>95% (Max Context)</span>
        </div>
      </div>

      {/* Approval Gate Guardrails */}
      <div className="rounded-xl border border-[#D4D1C7] dark:border-[#30332E] bg-white dark:bg-[#0C0E0D] p-4 flex items-center justify-between gap-4">
        <div className="space-y-0.5">
          <div className="flex items-center gap-2">
            <ShieldAlert className="w-3.5 h-3.5 text-[#164E3F] dark:text-[#87C9AB]" />
            <h3 className="text-xs font-semibold text-[#111312] dark:text-[#F3EEDF]">
              Approval Gate Guardrails
            </h3>
          </div>
          <p className="text-[11px] text-[#5B6059] dark:text-[#82877D]">
            Require explicit Accept / RUN A1 confirmation before writing patches, running shell recipes, or modifying git branches.
          </p>
        </div>
        <ToggleSwitch
          checked={preferences.approvalGateEnabled}
          onChange={(next) =>
            onUpdatePreferences({ approvalGateEnabled: next })
          }
          ariaLabel="Toggle Approval Gate guardrails"
        />
      </div>
    </div>
  );
};

/* ── 8. Personal Memory ──────────────────────────────────────────────────── */

interface PersonalMemorySectionProps {
  preferences: WorkspacePreferences;
  onUpdatePreferences: (patch: Partial<WorkspacePreferences>) => void;
}

export const PersonalMemorySection: React.FC<PersonalMemorySectionProps> = ({
  preferences,
  onUpdatePreferences,
}) => {
  const [draftText, setDraftText] = useState("");
  const [draftScope, setDraftScope] =
    useState<MemoryPreferenceItem["scope"]>("Global");

  const handleAddMemory = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = draftText.trim();
    if (!cleaned) return;
    const item: MemoryPreferenceItem = {
      id: `mem-${Date.now().toString(36)}`,
      text: cleaned,
      scope: draftScope,
      addedAt: "Just now",
    };
    onUpdatePreferences({
      memories: [item, ...preferences.memories],
    });
    setDraftText("");
  };

  const handleDeleteMemory = (id: string) => {
    onUpdatePreferences({
      memories: preferences.memories.filter((m) => m.id !== id),
    });
  };

  return (
    <div className="space-y-4">
      {/* Add Preference Form */}
      <form
        onSubmit={handleAddMemory}
        className="rounded-xl border border-[#D4D1C7] dark:border-[#30332E] bg-white dark:bg-[#0C0E0D] p-4 space-y-2.5"
      >
        <div className="flex flex-wrap items-center justify-between gap-1.5">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#111312] dark:text-[#F3EEDF]">
            <Brain className="w-3.5 h-3.5 text-[#FF790F] shrink-0" />
            Add Captain Ron Preference
          </span>
          <span className="text-[10.5px] font-mono text-[#164E3F] dark:text-[#87C9AB]">
            Wave 1B Memory Sync Ready
          </span>
        </div>

        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            value={draftText}
            onChange={(e) => setDraftText(e.target.value)}
            placeholder="e.g., Always format SQL diffs with rollback instructions..."
            aria-label="New personal memory preference"
            className="flex-1 h-9 px-3 rounded-lg bg-[#F4F2EC] dark:bg-[#080A09] border border-[#D4D1C7] dark:border-[#30332E] text-xs text-[#111312] dark:text-[#F3EEDF] placeholder:text-[#7A7E76] dark:placeholder:text-[#82877D] focus:outline-none focus:border-[#FF790F]"
          />
          <select
            aria-label="Memory scope"
            value={draftScope}
            onChange={(e) =>
              setDraftScope(e.target.value as MemoryPreferenceItem["scope"])
            }
            className="h-9 px-2.5 rounded-lg bg-[#F4F2EC] dark:bg-[#080A09] border border-[#D4D1C7] dark:border-[#30332E] text-xs font-mono text-[#111312] dark:text-[#F3EEDF]"
          >
            <option value="Global">Global</option>
            <option value="Code">Code</option>
            <option value="Ops">Ops</option>
          </select>
          <button
            type="submit"
            disabled={!draftText.trim()}
            className="h-9 px-3.5 rounded-lg bg-[#FF790F] hover:bg-[#FF8C31] disabled:opacity-45 text-[#080A09] text-xs font-semibold inline-flex items-center justify-center gap-1 shrink-0 transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            Add
          </button>
        </div>
      </form>

      {/* Memory Items List */}
      <div className="rounded-xl border border-[#D4D1C7] dark:border-[#30332E] bg-white dark:bg-[#0C0E0D] divide-y divide-[#E5E2D9] dark:divide-[#30332E]/60">
        {preferences.memories.length === 0 ? (
          <div className="p-6 text-center text-xs text-[#6E736B] dark:text-[#82877D]">
            No cross-session preferences stored yet. Add one above to guide future runs.
          </div>
        ) : (
          preferences.memories.map((item) => (
            <div
              key={item.id}
              className="px-4 py-3 flex items-start justify-between gap-3"
            >
              <div className="space-y-1 min-w-0">
                <p className="text-xs text-[#111312] dark:text-[#F3EEDF] leading-relaxed">
                  {item.text}
                </p>
                <div className="flex items-center gap-2 text-[10.5px] font-mono text-[#6E736B] dark:text-[#82877D]">
                  <span className="text-[#164E3F] dark:text-[#87C9AB]">
                    [{item.scope}]
                  </span>
                  <span>·</span>
                  <span>{item.addedAt}</span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => handleDeleteMemory(item.id)}
                aria-label={`Delete preference: ${item.text}`}
                className="p-1.5 rounded-md text-[#6E736B] hover:text-[#DC2626] dark:hover:text-[#FCA5A5] hover:bg-[#F4F2EC] dark:hover:bg-[#1A1C1A] shrink-0 transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
