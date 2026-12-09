import React, { useEffect, useState } from "react";
import {
  Terminal,
  Database,
  Globe,
  FolderOpen,
  X,
  Copy,
  Check,
  FileCode2,
  Plus,
} from "lucide-react";
import type {
  HarnessMode,
  ProviderQuota,
  WorkspaceDescriptor,
  WorkspaceSession,
} from "../contracts/harness";

export type QuickDockTab = "terminal" | "work" | "browser" | "files";

export interface HarnessActivityEntry {
  id: string;
  timestamp: string;
  method: string;
  endpoint: string;
  detail: string;
}

interface QuickDockProps {
  activeTab: QuickDockTab | null;
  onSelectTab: (tab: QuickDockTab | null) => void;
  activeSession: WorkspaceSession | null;
  activeWorkspace: WorkspaceDescriptor | undefined;
  activeEpoch: string;
  activeClientRunId: string | null;
  activeServerRunId: string | null;
  quotaStatus: ProviderQuota[];
  harnessMode: HarnessMode;
  resolvedBaseUrl: string;
  activityLog: HarnessActivityEntry[];
  onInsertFileMention: (filePath: string) => void;
}

const DOCK_ITEMS: Array<{
  id: QuickDockTab;
  label: string;
  icon: React.FC<{ className?: string }>;
}> = [
  { id: "terminal", label: "Terminal", icon: Terminal },
  { id: "work", label: "Work & Memory", icon: Database },
  { id: "browser", label: "Browser", icon: Globe },
  { id: "files", label: "Files", icon: FolderOpen },
];

export const QuickDock: React.FC<QuickDockProps> = ({
  activeTab,
  onSelectTab,
  activeSession,
  activeWorkspace,
  activeEpoch,
  activeClientRunId,
  activeServerRunId,
  quotaStatus,
  harnessMode,
  resolvedBaseUrl,
  activityLog,
  onInsertFileMention,
}) => {
  const [copiedWorkId, setCopiedWorkId] = useState(false);

  useEffect(() => {
    if (!activeTab) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onSelectTab(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeTab, onSelectTab]);

  const copyWorkId = async (value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedWorkId(true);
      setTimeout(() => setCopiedWorkId(false), 1500);
    } catch {
      // Clipboard unavailable
    }
  };

  const toggleTab = (tab: QuickDockTab) => {
    onSelectTab(activeTab === tab ? null : tab);
  };

  return (
    <div className="shrink-0 bg-[#080A09] border-t border-[#30332E]">
      {/* Expandable Drawer Preview */}
      {activeTab && (
        <section
          aria-label={`${DOCK_ITEMS.find((d) => d.id === activeTab)?.label} panel`}
          className="border-b border-[#30332E] bg-[#101211] max-h-[260px] flex flex-col"
        >
          <div className="h-9 px-4 border-b border-[#30332E] flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2 text-xs font-medium text-[#F3EEDF]">
              <span>{DOCK_ITEMS.find((d) => d.id === activeTab)?.label}</span>
              <span className="text-[#30332E]" aria-hidden="true">
                ·
              </span>
              <span className="font-mono text-[11px] text-[#82877D]">
                {activeTab === "work"
                  ? "Live Work ID Ledger"
                  : activeTab === "files"
                  ? activeWorkspace?.repo_path ?? "~/workspace"
                  : activeTab === "terminal"
                  ? "Harness Request Transcript"
                  : "Headless Endpoint Inspector"}
              </span>
            </div>
            <button
              type="button"
              onClick={() => onSelectTab(null)}
              aria-label="Close drawer"
              className="h-6 w-6 inline-flex items-center justify-center rounded text-[#82877D] hover:text-[#F3EEDF] hover:bg-[#1A1C1A] transition-colors"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-4">
            {/* WORK & MEMORY — Live Work ID Viewer + Provider Quota */}
            {activeTab === "work" && (
              <div className="max-w-4xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="rounded-lg border border-[#30332E] bg-[#080A09] p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-[#A8ACA3]">
                      Active Work Identity
                    </span>
                    {activeSession?.work_id && (
                      <button
                        type="button"
                        onClick={() => void copyWorkId(activeSession.work_id)}
                        className="text-[11px] font-mono text-[#87C9AB] hover:text-[#F3EEDF] inline-flex items-center gap-1"
                      >
                        {copiedWorkId ? (
                          <>
                            <Check className="w-3 h-3" />
                            Copied
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3" />
                            Copy Work ID
                          </>
                        )}
                      </button>
                    )}
                  </div>

                  <div className="font-mono text-lg font-semibold text-[#F3EEDF] tabular-nums">
                    {activeSession?.work_id ?? "Pending first session"}
                  </div>

                  <dl className="grid grid-cols-2 gap-x-4 gap-y-1.5 pt-1 text-[11.5px] font-mono">
                    <div>
                      <dt className="text-[#82877D]">Epoch</dt>
                      <dd className="text-[#F3EEDF] tabular-nums">{activeEpoch}</dd>
                    </div>
                    <div>
                      <dt className="text-[#82877D]">Status</dt>
                      <dd className="text-[#87C9AB]">
                        {activeSession?.status ?? "IDLE"}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[#82877D]">Session ID</dt>
                      <dd className="text-[#A8ACA3] truncate">
                        {activeSession?.session_id ?? "—"}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[#82877D]">Active Run ID</dt>
                      <dd className="text-[#A8ACA3] truncate">
                        {activeServerRunId || activeClientRunId || "—"}
                      </dd>
                    </div>
                  </dl>
                </div>

                {/* Live Quota Ledger */}
                <div className="rounded-lg border border-[#30332E] bg-[#080A09] p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-[#A8ACA3]">
                      Provider Quota Pools
                    </span>
                    <span className="font-mono text-[11px] text-[#82877D]">
                      Live SSE updates
                    </span>
                  </div>
                  <div className="space-y-2">
                    {quotaStatus.map((q) => (
                      <div key={q.provider} className="space-y-1">
                        <div className="flex items-center justify-between text-[11.5px]">
                          <span className="text-[#DFDCD0]">{q.provider}</span>
                          <span className="font-mono tabular-nums text-[#A8ACA3]">
                            {q.remaining_pct}% ·{" "}
                            <span className="text-[#82877D]">{q.reset_window}</span>
                          </span>
                        </div>
                        <div className="h-1.5 w-full rounded-full bg-[#1A1C1A] overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-200 ${
                              q.remaining_pct <= 20
                                ? "bg-[#F5B942]"
                                : "bg-[#87C9AB]"
                            }`}
                            style={{ width: `${Math.min(100, Math.max(0, q.remaining_pct))}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* FILES — Workspace file list with click-to-@mention */}
            {activeTab === "files" && (
              <div className="max-w-4xl mx-auto">
                <p className="text-xs text-[#82877D] mb-2.5">
                  Select a file to attach an <code className="text-[#A8ACA3]">@mention</code> in the command composer.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {(activeWorkspace?.files ?? []).map((filePath) => (
                    <button
                      key={filePath}
                      type="button"
                      onClick={() => onInsertFileMention(filePath)}
                      className="px-3 py-2 rounded-lg border border-[#30332E] bg-[#080A09] hover:bg-[#1A1C1A] text-left flex items-center justify-between gap-2 transition-colors group"
                    >
                      <span className="inline-flex items-center gap-2 min-w-0 font-mono text-xs text-[#DFDCD0]">
                        <FileCode2 className="w-3.5 h-3.5 text-[#87C9AB] shrink-0" />
                        <span className="truncate">{filePath}</span>
                      </span>
                      <Plus className="w-3.5 h-3.5 text-[#82877D] group-hover:text-[#FF790F] shrink-0" />
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* TERMINAL — Real Harness Client Event Transcript */}
            {activeTab === "terminal" && (
              <div className="max-w-4xl mx-auto font-mono text-xs space-y-1.5">
                {activityLog.length === 0 ? (
                  <p className="text-[#82877D]">
                    No harness calls logged yet. Submit a prompt or switch sessions to inspect live contract calls.
                  </p>
                ) : (
                  activityLog.map((entry) => (
                    <div
                      key={entry.id}
                      className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5 text-[11.5px] border-b border-[#30332E]/40 pb-1 last:border-b-0"
                    >
                      <span className="text-[#82877D] tabular-nums">
                        {entry.timestamp}
                      </span>
                      <span className="text-[#FF790F] font-semibold">
                        {entry.method}
                      </span>
                      <span className="text-[#F3EEDF]">{entry.endpoint}</span>
                      <span className="text-[#87C9AB]">{entry.detail}</span>
                    </div>
                  ))
                )}
              </div>
            )}

            {/* BROWSER — Headless Endpoint & Proxy Preview */}
            {activeTab === "browser" && (
              <div className="max-w-4xl mx-auto space-y-2.5 text-xs">
                <div className="rounded-lg border border-[#30332E] bg-[#080A09] px-3 py-2 flex flex-wrap items-center justify-between gap-2 font-mono">
                  <span className="text-[#A8ACA3] break-all">{resolvedBaseUrl}</span>
                  <span
                    className={
                      harnessMode === "live"
                        ? "text-[#87C9AB] font-semibold"
                        : "text-[#F5B942] font-semibold"
                    }
                  >
                    {harnessMode.toUpperCase()} MODE
                  </span>
                </div>
                <p className="text-[#82877D] leading-relaxed">
                  Wave 1A connects exclusively over the locked <code className="text-[#A8ACA3]">/api/v1/workspace</code> REST + SSE contract. In <strong className="text-[#F3EEDF]">LIVE</strong> mode, point <code className="text-[#A8ACA3]">VITE_HARNESS_BASE_URL</code> at your local daemon (<code className="text-[#A8ACA3]">http://127.0.0.1:8791</code>) or Tailscale HTTPS proxy with <code className="text-[#A8ACA3]">X-Accel-Buffering: no</code>.
                </p>
              </div>
            )}
          </div>
        </section>
      )}

      {/* Bottom 4 Quick-Dock Buttons */}
      <nav
        aria-label="Workspace quick-dock"
        className="h-10 px-3 sm:px-6 flex items-center justify-center sm:justify-start gap-1.5 max-w-3xl mx-auto"
      >
        {DOCK_ITEMS.map((item) => {
          const Icon = item.icon;
          const isOpen = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => toggleTab(item.id)}
              aria-expanded={isOpen}
              className={`h-7 px-2.5 rounded-md text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-[#FF790F] ${
                isOpen
                  ? "bg-[#1A1C1A] text-[#F3EEDF] border border-[#30332E]"
                  : "text-[#82877D] hover:text-[#F3EEDF] hover:bg-[#101211] border border-transparent"
              }`}
            >
              <Icon
                className={`w-3.5 h-3.5 ${
                  isOpen ? "text-[#FF790F]" : "text-[#82877D]"
                }`}
              />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
};
