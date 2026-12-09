import React, { useMemo, useState } from "react";
import {
  Check,
  Copy,
  Database,
  Globe,
  Info,
  Keyboard,
  Bell,
  Moon,
  RotateCcw,
  ShieldCheck,
  Smartphone,
  Sun,
} from "lucide-react";
import type { HarnessMode } from "../../contracts/harness";
import { resolveHarnessBaseUrl } from "../../contracts/harness";
import { buildQrMatrix, QR_SIZE } from "../../utils/qrMatrix";
import type { AppearanceTheme, WorkspacePreferences } from "./types";

interface ToggleSwitchProps {
  checked: boolean;
  onChange: (next: boolean) => void;
  ariaLabel: string;
}

export const ToggleSwitch: React.FC<ToggleSwitchProps> = ({
  checked,
  onChange,
  ariaLabel,
}) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    aria-label={ariaLabel}
    onClick={() => onChange(!checked)}
    className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full border transition-colors ${
      checked
        ? "bg-[#164E3F] border-[#87C9AB]/60"
        : "bg-[#E2DFD5] dark:bg-[#1A1C1A] border-[#C9C5B9] dark:border-[#30332E]"
    }`}
  >
    <span
      className={`inline-block h-3.5 w-3.5 rounded-full transition-transform ${
        checked
          ? "translate-x-[18px] bg-[#87C9AB]"
          : "translate-x-[2px] bg-[#7A7E76] dark:bg-[#82877D]"
      }`}
    />
  </button>
);

/* ── 1. Harness & Connection ─────────────────────────────────────────────── */

interface HarnessSectionProps {
  draftMode: HarnessMode;
  onChangeMode: (mode: HarnessMode) => void;
  draftBaseUrl: string;
  onChangeBaseUrl: (url: string) => void;
  activeEpoch: string;
  sessionsCount: number;
  workspacesCount: number;
}

export const HarnessSection: React.FC<HarnessSectionProps> = ({
  draftMode,
  onChangeMode,
  draftBaseUrl,
  onChangeBaseUrl,
  activeEpoch,
  sessionsCount,
  workspacesCount,
}) => {
  const resolvedPreview = resolveHarnessBaseUrl(draftBaseUrl);

  return (
    <div className="space-y-4">
      {/* Execution Mode Card */}
      <div className="rounded-xl border border-[#D4D1C7] dark:border-[#30332E] bg-white dark:bg-[#0C0E0D] p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-1.5">
          <div>
            <h3 className="text-xs font-semibold text-[#111312] dark:text-[#F3EEDF]">
              Harness Execution Mode
            </h3>
            <p className="text-[11px] text-[#5B6059] dark:text-[#82877D] mt-0.5">
              Route all workspace calls through the headless HarnessClient contract.
            </p>
          </div>
          <span className="text-[10.5px] font-mono text-[#6E736B] dark:text-[#82877D]">
            VITE_HARNESS_MODE
          </span>
        </div>

        <div
          className="grid grid-cols-1 sm:grid-cols-2 gap-2 p-1 rounded-lg bg-[#F4F2EC] dark:bg-[#080A09] border border-[#D4D1C7] dark:border-[#30332E]"
          role="radiogroup"
          aria-label="Harness execution mode"
        >
          <button
            type="button"
            role="radio"
            aria-checked={draftMode === "mock"}
            onClick={() => onChangeMode("mock")}
            className={`h-9 px-3 rounded-md text-xs font-medium inline-flex items-center justify-center gap-2 transition-colors ${
              draftMode === "mock"
                ? "bg-[#FEF3C7] dark:bg-[#221A0E] border border-[#D97706]/50 dark:border-[#6B4A16] text-[#92400E] dark:text-[#F5B942]"
                : "text-[#555A53] dark:text-[#A8ACA3] hover:text-[#111312] dark:hover:text-[#F3EEDF]"
            }`}
          >
            <span className="w-1.5 h-1.5 rounded-full bg-[#D97706] dark:bg-[#F5B942]" aria-hidden="true" />
            MOCK (Local Simulator)
          </button>

          <button
            type="button"
            role="radio"
            aria-checked={draftMode === "live"}
            onClick={() => onChangeMode("live")}
            className={`h-9 px-3 rounded-md text-xs font-medium inline-flex items-center justify-center gap-2 transition-colors ${
              draftMode === "live"
                ? "bg-[#164E3F] border border-[#87C9AB]/50 text-[#F3EEDF] dark:text-[#87C9AB]"
                : "text-[#555A53] dark:text-[#A8ACA3] hover:text-[#111312] dark:hover:text-[#F3EEDF]"
            }`}
          >
            <span className="w-1.5 h-1.5 rounded-full bg-[#87C9AB]" aria-hidden="true" />
            LIVE (HttpHarnessClient)
          </button>
        </div>
      </div>

      {/* Base URL Card */}
      <div className="rounded-xl border border-[#D4D1C7] dark:border-[#30332E] bg-white dark:bg-[#0C0E0D] p-4 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-1.5">
          <label
            htmlFor="harness-base-url-input"
            className="text-xs font-semibold text-[#111312] dark:text-[#F3EEDF]"
          >
            Harness Base URL
          </label>
          <span className="text-[10.5px] font-mono text-[#6E736B] dark:text-[#82877D]">
            VITE_HARNESS_BASE_URL
          </span>
        </div>

        <input
          id="harness-base-url-input"
          type="text"
          value={draftBaseUrl}
          onChange={(e) => onChangeBaseUrl(e.target.value)}
          placeholder="Blank for same-origin proxy, or http://127.0.0.1:8791"
          className="w-full h-9 px-3 rounded-lg bg-[#F4F2EC] dark:bg-[#080A09] border border-[#D4D1C7] dark:border-[#30332E] text-xs font-mono text-[#111312] dark:text-[#F3EEDF] placeholder:text-[#7A7E76] dark:placeholder:text-[#82877D] focus:outline-none focus:border-[#FF790F]"
        />

        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-[#6E736B] dark:text-[#82877D]">
          <span className="truncate">
            Resolved Endpoint:{" "}
            <span className="text-[#111312] dark:text-[#A8ACA3] font-medium">
              {resolvedPreview}
            </span>
          </span>
          {draftBaseUrl && (
            <button
              type="button"
              onClick={() => onChangeBaseUrl("")}
              className="inline-flex items-center gap-1 text-[#4A4E48] dark:text-[#A8ACA3] hover:text-[#111312] dark:hover:text-[#F3EEDF] shrink-0"
            >
              <RotateCcw className="w-3 h-3" />
              Same-origin
            </button>
          )}
        </div>
      </div>

      {/* AIOS.db Status + App Version Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="rounded-xl border border-[#D4D1C7] dark:border-[#30332E] bg-white dark:bg-[#0C0E0D] p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-2 text-xs font-semibold text-[#111312] dark:text-[#F3EEDF]">
              <Database className="w-3.5 h-3.5 text-[#164E3F] dark:text-[#87C9AB]" />
              AIOS.db Status
            </span>
            <span className="inline-flex items-center gap-1.5 text-[11px] font-mono text-[#164E3F] dark:text-[#87C9AB]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#164E3F] dark:bg-[#87C9AB]" />
              WAL Healthy
            </span>
          </div>
          <dl className="grid grid-cols-2 gap-y-1.5 text-[11px] font-mono">
            <dt className="text-[#6E736B] dark:text-[#82877D]">Active Epoch</dt>
            <dd className="text-right text-[#111312] dark:text-[#F3EEDF] tabular-nums">
              {activeEpoch}
            </dd>
            <dt className="text-[#6E736B] dark:text-[#82877D]">Indexed Sessions</dt>
            <dd className="text-right text-[#111312] dark:text-[#F3EEDF] tabular-nums">
              {sessionsCount} runs
            </dd>
            <dt className="text-[#6E736B] dark:text-[#82877D]">Workspaces</dt>
            <dd className="text-right text-[#111312] dark:text-[#F3EEDF] tabular-nums">
              {workspacesCount} repos
            </dd>
          </dl>
        </div>

        <div className="rounded-xl border border-[#D4D1C7] dark:border-[#30332E] bg-white dark:bg-[#0C0E0D] p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-2 text-xs font-semibold text-[#111312] dark:text-[#F3EEDF]">
              <Info className="w-3.5 h-3.5 text-[#FF790F]" />
              App Version
            </span>
            <span className="text-[11px] font-mono text-[#6E736B] dark:text-[#82877D] tabular-nums">
              v0.1.0-w1a
            </span>
          </div>
          <dl className="grid grid-cols-2 gap-y-1.5 text-[11px] font-mono">
            <dt className="text-[#6E736B] dark:text-[#82877D]">Release</dt>
            <dd className="text-right text-[#111312] dark:text-[#F3EEDF]">
              Wave 1A MVP
            </dd>
            <dt className="text-[#6E736B] dark:text-[#82877D]">Contract</dt>
            <dd className="text-right text-[#111312] dark:text-[#F3EEDF]">
              /api/v1/workspace
            </dd>
            <dt className="text-[#6E736B] dark:text-[#82877D]">Frontend LLM</dt>
            <dd className="text-right text-[#164E3F] dark:text-[#87C9AB]">
              Zero-SDK Headless
            </dd>
          </dl>
        </div>
      </div>
    </div>
  );
};

/* ── 2. Remote & Mobile ──────────────────────────────────────────────────── */

interface RemoteMobileSectionProps {
  preferences: WorkspacePreferences;
  onUpdatePreferences: (patch: Partial<WorkspacePreferences>) => void;
}

export const RemoteMobileSection: React.FC<RemoteMobileSectionProps> = ({
  preferences,
  onUpdatePreferences,
}) => {
  const [copied, setCopied] = useState(false);

  const sanitizedHost =
    preferences.deviceName.trim().replace(/^https?:\/\//i, "").replace(/\/+$/, "") ||
    "ronsho-workstation.tail9a2f.ts.net";
  const tailscaleUrl = `https://${sanitizedHost}`;

  const qrMatrix = useMemo(() => buildQrMatrix(tailscaleUrl), [tailscaleUrl]);

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(tailscaleUrl);
    } catch {
      // Clipboard fallback in restricted iframe
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="space-y-4">
      {/* Tailscale Remote Control Toggle */}
      <div className="rounded-xl border border-[#D4D1C7] dark:border-[#30332E] bg-white dark:bg-[#0C0E0D] p-4 flex items-center justify-between gap-4">
        <div className="space-y-0.5">
          <div className="flex items-center gap-2">
            <Globe className="w-3.5 h-3.5 text-[#164E3F] dark:text-[#87C9AB]" />
            <h3 className="text-xs font-semibold text-[#111312] dark:text-[#F3EEDF]">
              Tailscale Remote Control
            </h3>
          </div>
          <p className="text-[11px] text-[#5B6059] dark:text-[#82877D]">
            Serve RON-SHO Workspace over your private Tailnet with SSE keep-alive framing for mobile devices.
          </p>
        </div>
        <ToggleSwitch
          checked={preferences.tailscaleEnabled}
          onChange={(next) => onUpdatePreferences({ tailscaleEnabled: next })}
          ariaLabel="Toggle Tailscale Remote Control"
        />
      </div>

      {/* Device Name & Copyable URL + SVG QR Code */}
      <div className="rounded-xl border border-[#D4D1C7] dark:border-[#30332E] bg-white dark:bg-[#0C0E0D] p-4 grid grid-cols-1 md:grid-cols-[1fr_180px] gap-5 items-start">
        <div className="space-y-4 min-w-0">
          <div className="space-y-1.5">
            <label
              htmlFor="tailscale-device-name"
              className="text-xs font-semibold text-[#111312] dark:text-[#F3EEDF]"
            >
              Tailscale Device Name
            </label>
            <input
              id="tailscale-device-name"
              type="text"
              value={preferences.deviceName}
              onChange={(e) =>
                onUpdatePreferences({ deviceName: e.target.value })
              }
              placeholder="ronsho-workstation.tail9a2f.ts.net"
              className="w-full h-9 px-3 rounded-lg bg-[#F4F2EC] dark:bg-[#080A09] border border-[#D4D1C7] dark:border-[#30332E] text-xs font-mono text-[#111312] dark:text-[#F3EEDF] focus:outline-none focus:border-[#FF790F]"
            />
          </div>

          <div className="space-y-1.5">
            <span className="text-xs font-semibold text-[#111312] dark:text-[#F3EEDF] block">
              Copyable Tailscale URL
            </span>
            <div className="flex items-center gap-2">
              <code className="flex-1 min-w-0 h-9 px-3 rounded-lg bg-[#F4F2EC] dark:bg-[#080A09] border border-[#D4D1C7] dark:border-[#30332E] text-xs font-mono text-[#164E3F] dark:text-[#87C9AB] flex items-center truncate">
                {tailscaleUrl}
              </code>
              <button
                type="button"
                onClick={() => void handleCopyUrl()}
                className="h-9 px-3 rounded-lg border border-[#D4D1C7] dark:border-[#30332E] bg-[#F4F2EC] dark:bg-[#1A1C1A] hover:bg-[#E7E4DA] dark:hover:bg-[#232623] text-xs font-medium text-[#111312] dark:text-[#F3EEDF] inline-flex items-center gap-1.5 shrink-0 transition-colors"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[#164E3F] dark:text-[#87C9AB]" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    Copy
                  </>
                )}
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2 text-[11px] text-[#5B6059] dark:text-[#82877D]">
            <ShieldCheck className="w-3.5 h-3.5 text-[#164E3F] dark:text-[#87C9AB] shrink-0" />
            <span>
              {preferences.tailscaleEnabled
                ? "Encrypted WireGuard tunnel · X-Accel-Buffering: no active"
                : "Remote access paused · Localhost loopback only"}
            </span>
          </div>
        </div>

        {/* Crisp SVG QR Code Card */}
        <div className="mx-auto md:mx-0 w-fit flex flex-col items-center gap-2 rounded-xl border border-[#D4D1C7] dark:border-[#30332E] bg-[#F4F2EC] dark:bg-[#080A09] p-3">
          <div
            className={`p-2 rounded-lg bg-[#F3EEDF] border border-[#30332E]/20 transition-opacity ${
              preferences.tailscaleEnabled ? "opacity-100" : "opacity-45"
            }`}
          >
            <svg
              role="img"
              aria-label={`Tailscale QR code for ${tailscaleUrl}`}
              viewBox={`0 0 ${QR_SIZE} ${QR_SIZE}`}
              width="128"
              height="128"
              shapeRendering="crispEdges"
              className="block"
            >
              <rect width={QR_SIZE} height={QR_SIZE} fill="#F3EEDF" />
              {qrMatrix.map((row, r) =>
                row.map((filled, c) =>
                  filled ? (
                    <rect
                      key={`${r}-${c}`}
                      x={c}
                      y={r}
                      width={1}
                      height={1}
                      fill="#080A09"
                    />
                  ) : null
                )
              )}
            </svg>
          </div>
          <span className="inline-flex items-center gap-1 text-[10.5px] font-mono text-[#555A53] dark:text-[#A8ACA3]">
            <Smartphone className="w-3 h-3 text-[#FF790F]" />
            Scan on Mobile
          </span>
        </div>
      </div>
    </div>
  );
};

/* ── 3. Appearance ───────────────────────────────────────────────────────── */

interface AppearanceSectionProps {
  preferences: WorkspacePreferences;
  onUpdatePreferences: (patch: Partial<WorkspacePreferences>) => void;
}

export const AppearanceSection: React.FC<AppearanceSectionProps> = ({
  preferences,
  onUpdatePreferences,
}) => {
  const selectTheme = (theme: AppearanceTheme) => {
    onUpdatePreferences({ theme });
  };

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-[#D4D1C7] dark:border-[#30332E] bg-white dark:bg-[#0C0E0D] p-4 space-y-3">
        <div>
          <h3 className="text-xs font-semibold text-[#111312] dark:text-[#F3EEDF]">
            Color Surface Theme
          </h3>
          <p className="text-[11px] text-[#5B6059] dark:text-[#82877D] mt-0.5">
            Default Precision in Motion Obsidian Dark or daylight Swiss Print editorial contrast.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3" role="radiogroup" aria-label="Color theme">
          {/* Dark Obsidian */}
          <button
            type="button"
            role="radio"
            aria-checked={preferences.theme === "obsidian"}
            onClick={() => selectTheme("obsidian")}
            className={`text-left rounded-xl border p-3.5 transition-colors space-y-2.5 ${
              preferences.theme === "obsidian"
                ? "border-[#FF790F] bg-[#161917] text-[#F3EEDF]"
                : "border-[#D4D1C7] dark:border-[#30332E] bg-[#F4F2EC] dark:bg-[#080A09] text-[#111312] dark:text-[#A8ACA3] hover:border-[#82877D]"
            }`}
          >
            <div className="h-12 rounded-lg bg-[#080A09] border border-[#30332E] p-2 flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#FF790F]" />
                <span className="w-8 h-1.5 rounded bg-[#F3EEDF]/80" />
              </div>
              <span className="w-6 h-3 rounded bg-[#164E3F] border border-[#87C9AB]/40" />
            </div>
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold">
                <Moon className="w-3.5 h-3.5 text-[#FF790F]" />
                Dark Obsidian
              </span>
              <span className="text-[10px] font-mono opacity-75">Default</span>
            </div>
          </button>

          {/* Light Swiss Print */}
          <button
            type="button"
            role="radio"
            aria-checked={preferences.theme === "swiss-print"}
            onClick={() => selectTheme("swiss-print")}
            className={`text-left rounded-xl border p-3.5 transition-colors space-y-2.5 ${
              preferences.theme === "swiss-print"
                ? "border-[#FF790F] bg-[#FAF8F3] text-[#111312]"
                : "border-[#D4D1C7] dark:border-[#30332E] bg-[#F4F2EC] dark:bg-[#080A09] text-[#111312] dark:text-[#A8ACA3] hover:border-[#82877D]"
            }`}
          >
            <div className="h-12 rounded-lg bg-[#F4F2EC] border border-[#D4D1C7] p-2 flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#FF790F]" />
                <span className="w-8 h-1.5 rounded bg-[#111312]/80" />
              </div>
              <span className="w-6 h-3 rounded bg-[#164E3F]" />
            </div>
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold">
                <Sun className="w-3.5 h-3.5 text-[#FF790F]" />
                Light Swiss Print
              </span>
              <span className="text-[10px] font-mono opacity-75">High-contrast</span>
            </div>
          </button>
        </div>
      </div>

      {/* Compact Density Toggle */}
      <div className="rounded-xl border border-[#D4D1C7] dark:border-[#30332E] bg-white dark:bg-[#0C0E0D] p-4 flex items-center justify-between gap-4">
        <div className="space-y-0.5">
          <h3 className="text-xs font-semibold text-[#111312] dark:text-[#F3EEDF]">
            Compact Density
          </h3>
          <p className="text-[11px] text-[#5B6059] dark:text-[#82877D]">
            Tighten sidebar rows, session lists, and message spacing for higher telemetry density.
          </p>
        </div>
        <ToggleSwitch
          checked={preferences.compactDensity}
          onChange={(next) => onUpdatePreferences({ compactDensity: next })}
          ariaLabel="Toggle compact density"
        />
      </div>
    </div>
  );
};

/* ── 4. Shortcuts & Notifications ────────────────────────────────────────── */

const SHORTCUTS_LIST = [
  { keys: ["⌘", "K"], action: "Create a new workspace session" },
  { keys: ["Enter"], action: "Submit prompt to active harness run" },
  { keys: ["Shift", "Enter"], action: "Insert newline inside composer" },
  { keys: ["@"], action: "Open workspace file mention popover" },
  { keys: ["/"], action: "Invoke sovereign skill or /compact command" },
  { keys: ["Esc"], action: "Close Settings Center or active popover" },
];

interface ShortcutsNotificationsSectionProps {
  preferences: WorkspacePreferences;
  onUpdatePreferences: (patch: Partial<WorkspacePreferences>) => void;
}

export const ShortcutsNotificationsSection: React.FC<
  ShortcutsNotificationsSectionProps
> = ({ preferences, onUpdatePreferences }) => {
  return (
    <div className="space-y-4">
      {/* Keyboard Shortcuts */}
      <div className="rounded-xl border border-[#D4D1C7] dark:border-[#30332E] bg-white dark:bg-[#0C0E0D] overflow-hidden">
        <div className="px-4 py-3 border-b border-[#D4D1C7] dark:border-[#30332E] flex items-center gap-2">
          <Keyboard className="w-3.5 h-3.5 text-[#FF790F]" />
          <h3 className="text-xs font-semibold text-[#111312] dark:text-[#F3EEDF]">
            Keyboard Shortcuts
          </h3>
        </div>
        <div className="divide-y divide-[#E5E2D9] dark:divide-[#30332E]/60">
          {SHORTCUTS_LIST.map((item) => (
            <div
              key={item.action}
              className="px-4 py-2.5 flex items-center justify-between gap-3 text-xs"
            >
              <span className="text-[#4A4E48] dark:text-[#A8ACA3]">
                {item.action}
              </span>
              <span className="inline-flex items-center gap-1 shrink-0">
                {item.keys.map((k) => (
                  <kbd
                    key={k}
                    className="px-1.5 py-0.5 rounded bg-[#F4F2EC] dark:bg-[#1A1C1A] border border-[#D4D1C7] dark:border-[#30332E] font-mono text-[10.5px] text-[#111312] dark:text-[#F3EEDF]"
                  >
                    {k}
                  </kbd>
                ))}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Alert Toggles */}
      <div className="rounded-xl border border-[#D4D1C7] dark:border-[#30332E] bg-white dark:bg-[#0C0E0D] overflow-hidden">
        <div className="px-4 py-3 border-b border-[#D4D1C7] dark:border-[#30332E] flex items-center gap-2">
          <Bell className="w-3.5 h-3.5 text-[#164E3F] dark:text-[#87C9AB]" />
          <h3 className="text-xs font-semibold text-[#111312] dark:text-[#F3EEDF]">
            Alert Notifications
          </h3>
        </div>
        <div className="divide-y divide-[#E5E2D9] dark:divide-[#30332E]/60">
          <div className="px-4 py-3 flex items-center justify-between gap-3">
            <div>
              <div className="text-xs font-medium text-[#111312] dark:text-[#F3EEDF]">
                Run completion notice
              </div>
              <p className="text-[11px] text-[#5B6059] dark:text-[#82877D]">
                Notify when long-running Plan or Audit SSE streams finish.
              </p>
            </div>
            <ToggleSwitch
              checked={preferences.notifyRunComplete}
              onChange={(next) =>
                onUpdatePreferences({ notifyRunComplete: next })
              }
              ariaLabel="Toggle run completion notifications"
            />
          </div>

          <div className="px-4 py-3 flex items-center justify-between gap-3">
            <div>
              <div className="text-xs font-medium text-[#111312] dark:text-[#F3EEDF]">
                Quota failover warning (&lt;20%)
              </div>
              <p className="text-[11px] text-[#5B6059] dark:text-[#82877D]">
                Surface an inline indicator whenever Auto Quota Saver fails over between free pools.
              </p>
            </div>
            <ToggleSwitch
              checked={preferences.notifyQuotaFailover}
              onChange={(next) =>
                onUpdatePreferences({ notifyQuotaFailover: next })
              }
              ariaLabel="Toggle quota failover notifications"
            />
          </div>

          <div className="px-4 py-3 flex items-center justify-between gap-3">
            <div>
              <div className="text-xs font-medium text-[#111312] dark:text-[#F3EEDF]">
                Background task updates
              </div>
              <p className="text-[11px] text-[#5B6059] dark:text-[#82877D]">
                Alert when scheduled 24/7 recipes complete in the Right Inspector.
              </p>
            </div>
            <ToggleSwitch
              checked={preferences.notifyBackgroundTask}
              onChange={(next) =>
                onUpdatePreferences({ notifyBackgroundTask: next })
              }
              ariaLabel="Toggle background task notifications"
            />
          </div>
        </div>
      </div>
    </div>
  );
};
