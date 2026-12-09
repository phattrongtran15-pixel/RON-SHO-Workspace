import React, { useEffect, useRef, useState } from "react";
import {
  Search,
  GitCompare,
  FolderOpen,
  Terminal,
  Globe,
  MessageSquarePlus,
  Plug,
  Database,
  ChevronRight,
  FileCode2,
  Plus,
  Paperclip,
  Image as ImageIcon,
  X,
  Send,
  Copy,
  Check,
  PanelRightClose,
  Activity,
  FileText,
  BookMarked,
  Crosshair,
} from "lucide-react";
import type {
  HarnessMode,
  ProviderQuota,
  SourceChip,
  WorkspaceDescriptor,
  WorkspaceSession,
} from "../contracts/harness";
import type { McpPluginEntry } from "./CockpitViews";
import { isLikelyUrl, normalizePreviewUrl } from "../utils/relativeTime";
import type { ModifiedFileEntry } from "../utils/workspaceTelemetry";
import { ChangesPanel } from "./ChangesPanel";
import { ArtifactPanel } from "./ArtifactPanel";
import { SourcesPanel } from "./SourcesPanel";

export type InspectorToolTab =
  | "overview"
  | "changes"
  | "artifact"
  | "sources"
  | "terminal"
  | "work"
  | "browser"
  | "files"
  | "side-question"
  | "plugins";

export interface HarnessActivityEntry {
  id: string;
  timestamp: string;
  method: string;
  endpoint: string;
  detail: string;
}

export interface BackgroundTaskItem {
  id: string;
  workId: string;
  title: string;
  status: "RUNNING" | "DONE" | "CANCELLED" | "ERROR";
  provider: string;
  progressPct: number;
}

export interface SessionUploadItem {
  id: string;
  name: string;
  sizeBytes: number;
  mimeType: string;
  previewUrl?: string;
}

interface SideChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
}

export const MODIFIED_FILES_BY_WORKSPACE: Record<string, ModifiedFileEntry[]> = {
  "ws-ronsho-aios": [
    {
      path: "src/contracts/harness.ts",
      status: "M",
      additions: 37,
      deletions: 27,
      diffLines: [
        "@@ -58,9 +58,14 @@ export interface RunRequest {",
        "   mode: SovereignMode;",
        "   model_id: string;",
        "   thinking_budget: ThinkingBudget;",
        "-  legacy_stream_poll?: boolean;",
        "-  fallback_timeout?: number;",
        "+  focus_mode?: FocusMode;",
        "+  workspace_id: string;",
        "+  branch: string;",
        "+  budget?: {",
        "+    max_tokens?: number;",
        "+    timeout_sec?: number;",
        "+  };",
        " }",
      ],
    },
    {
      path: "daemon/sse/stream_hub.go",
      status: "M",
      additions: 31,
      deletions: 24,
      diffLines: [
        "@@ -41,6 +41,11 @@ func (h *Hub) Cancel(id string) error {",
        "   h.mu.Lock()",
        "   defer h.mu.Unlock()",
        "-  run, ok := h.byServerID[id]",
        "+  run, ok := h.byServerID[id]",
        "+  if !ok {",
        "+    run, ok = h.byClientID[id]",
        "+  }",
        "+  if ok { run.EmitCancelled() }",
        "   if !ok { return ErrRunNotFound }",
      ],
    },
    {
      path: "src/utils/workspaceTelemetry.ts",
      status: "A",
      additions: 37,
      deletions: 0,
      diffLines: [
        "@@ -1,0 +1,9 @@",
        "+export function summarizeDiffTotals(files: DiffInput[]) {",
        "+  let additions = 0;",
        "+  let deletions = 0;",
        "+  for (const f of files) {",
        "+    additions += f.additions;",
        "+    deletions += f.deletions;",
        "+  }",
        "+  return { fileCount: files.length, additions, deletions };",
        "+}",
      ],
    },
    {
      path: "daemon/legacy/poll_bridge.go",
      status: "D",
      additions: 0,
      deletions: 37,
      diffLines: [
        "@@ -1,7 +1,0 @@",
        "-package legacy",
        "-",
        "-// Deprecated short-polling bridge removed in Wave 1A.",
        "-func PollRunStatus(runID string) (string, error) {",
        "-  return \"PENDING\", nil",
        "-}",
      ],
    },
  ],
  "ws-control-hub-v3": [
    {
      path: "mesh/failover/circuit_breaker.rs",
      status: "M",
      additions: 31,
      deletions: 9,
      diffLines: [
        "@@ -112,4 +112,8 @@ impl FailoverRouter {",
        "-  if quota.remaining_pct < 10 {",
        "+  if quota.remaining_pct < 15 || status == 429 {",
        "+    emit_quota_update(next_pool, Some(current_pool));",
        "     return self.step_pool();",
        "   }",
      ],
    },
    {
      path: "config/providers.toml",
      status: "M",
      additions: 6,
      deletions: 2,
      diffLines: [
        "@@ -14,3 +14,5 @@",
        ' priority = ["gemini_free", "openrouter_free", "groq_cerebras", "local"]',
        '+keepalive_interval_sec = 15',
        '+x_accel_buffering = "no"',
      ],
    },
  ],
  "ws-personal-ops": [
    {
      path: "caddy/Caddyfile",
      status: "M",
      additions: 8,
      deletions: 1,
      diffLines: [
        "@@ -22,3 +22,7 @@ handle /api/v1/workspace/* {",
        "   reverse_proxy 127.0.0.1:8791 {",
        "+    flush_interval -1",
        "+    header_down X-Accel-Buffering no",
        "   }",
        " }",
      ],
    },
  ],
};

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

interface RightInspectorProps {
  desktopOpen: boolean;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  activeTab: InspectorToolTab;
  onSelectTab: (tab: InspectorToolTab) => void;
  activeSession: WorkspaceSession | null;
  activeWorkspace: WorkspaceDescriptor | undefined;
  activeEpoch: string;
  activeClientRunId: string | null;
  activeServerRunId: string | null;
  quotaStatus: ProviderQuota[];
  harnessMode: HarnessMode;
  resolvedBaseUrl: string;
  activityLog: HarnessActivityEntry[];
  backgroundTasks: BackgroundTaskItem[];
  uploads: SessionUploadItem[];
  skillsUsed: string[];
  plugins: McpPluginEntry[];
  sessionSources: SourceChip[];
  highlightedSourceTitle: string | null;
  onTogglePlugin: (id: string) => void;
  onInsertFileMention: (filePath: string) => void;
  onRemoveUpload: (id: string) => void;
  onTriggerUploadPicker: () => void;
  onAskAiToEditArtifact: (selectedText: string, instruction: string) => void;
  onPickDesignElement: (selector: string, label: string) => void;
}

const PRIMARY_TABS: Array<{
  id:
    | "overview"
    | "changes"
    | "artifact"
    | "sources"
    | "terminal"
    | "work"
    | "browser";
  label: string;
}> = [
  { id: "overview", label: "Inspector" },
  { id: "changes", label: "Changes" },
  { id: "artifact", label: "Artifact" },
  { id: "sources", label: "Sources" },
  { id: "terminal", label: "Terminal" },
  { id: "work", label: "Work & Memory" },
  { id: "browser", label: "Browser" },
];

const EXTRA_TOOL_TABS: Array<{
  id: "side-question" | "files" | "plugins";
  label: string;
  icon: React.FC<{ className?: string }>;
}> = [
  { id: "side-question", label: "Side Question", icon: MessageSquarePlus },
  { id: "files", label: "Open File", icon: FolderOpen },
  { id: "plugins", label: "Plugins", icon: Plug },
];

const QUICK_ACTIONS: Array<{
  id: Exclude<InspectorToolTab, "overview">;
  label: string;
  hint: string;
  icon: React.FC<{ className?: string }>;
}> = [
  { id: "changes", label: "Changes", hint: "Diffs", icon: GitCompare },
  { id: "artifact", label: "Artifact", hint: "v1–v3", icon: FileText },
  { id: "sources", label: "Sources", hint: "Citations", icon: BookMarked },
  { id: "files", label: "Open File", hint: "Workspace", icon: FolderOpen },
  { id: "terminal", label: "Terminal", hint: "SSE Log", icon: Terminal },
  { id: "browser", label: "Browser", hint: "Design Mode", icon: Globe },
  {
    id: "side-question",
    label: "Side Question",
    hint: "Isolated",
    icon: MessageSquarePlus,
  },
  { id: "plugins", label: "Plugins", hint: "MCP", icon: Plug },
  { id: "work", label: "Work & Memory", hint: "Work ID", icon: Database },
];

const DESIGN_PREVIEW_ELEMENTS = [
  {
    selector: "header.top-bar",
    label: "Top Navigation & Git Diff Pill",
    dims: "100% × 48px",
  },
  {
    selector: "section.bot-room-header",
    label: "Chat & Rooms Header Bar",
    dims: "768px × 44px",
  },
  {
    selector: "article.sovereign-gate",
    label: "Sovereign Approval Gate Card",
    dims: "768px × 116px",
  },
  {
    selector: "footer.composer-telemetry",
    label: "Composer Footer & /compact",
    dims: "768px × 32px",
  },
];

export const RightInspector: React.FC<RightInspectorProps> = ({
  desktopOpen,
  mobileOpen,
  onCloseMobile,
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
  backgroundTasks,
  uploads,
  skillsUsed,
  plugins,
  sessionSources,
  highlightedSourceTitle,
  onTogglePlugin,
  onInsertFileMention,
  onRemoveUpload,
  onTriggerUploadPicker,
  onAskAiToEditArtifact,
  onPickDesignElement,
}) => {
  const [quickBarValue, setQuickBarValue] = useState("");
  const [browserUrl, setBrowserUrl] = useState(resolvedBaseUrl);
  const [designModeActive, setDesignModeActive] = useState(false);
  const [pickedElement, setPickedElement] = useState<
    (typeof DESIGN_PREVIEW_ELEMENTS)[number] | null
  >(null);
  const [selectedDiffPath, setSelectedDiffPath] = useState<string | null>(null);
  const [copiedWorkId, setCopiedWorkId] = useState(false);
  const [addMenuOpen, setAddMenuOpen] = useState(false);
  const [pinnedExtras, setPinnedExtras] = useState<
    Array<"side-question" | "files" | "plugins">
  >([]);
  const addMenuRef = useRef<HTMLDivElement | null>(null);

  // Isolated Side Question state (never mutates main chat thread)
  const [sideInput, setSideInput] = useState("");
  const [sideMessages, setSideMessages] = useState<SideChatMessage[]>([
    {
      id: "side-welcome",
      role: "assistant",
      content:
        "Isolated scratchpad active. Questions asked here stay out of your main session history and Work ID transcript.",
    },
  ]);

  useEffect(() => {
    if (!addMenuOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (addMenuRef.current && !addMenuRef.current.contains(e.target as Node)) {
        setAddMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, [addMenuOpen]);

  // If an extra tool tab becomes active via quick action, ensure it appears in the tab bar
  useEffect(() => {
    if (
      (activeTab === "side-question" ||
        activeTab === "files" ||
        activeTab === "plugins") &&
      !pinnedExtras.includes(activeTab)
    ) {
      setPinnedExtras((prev) => [...prev, activeTab]);
    }
  }, [activeTab, pinnedExtras]);

  const modifiedFiles =
    MODIFIED_FILES_BY_WORKSPACE[activeWorkspace?.workspace_id ?? "ws-ronsho-aios"] ??
    MODIFIED_FILES_BY_WORKSPACE["ws-ronsho-aios"];

  const handleQuickBarSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = quickBarValue.trim();
    if (!trimmed) return;
    if (isLikelyUrl(trimmed)) {
      setBrowserUrl(normalizePreviewUrl(trimmed));
      onSelectTab("browser");
    } else {
      onSelectTab("files");
    }
  };

  const handleSendSideQuestion = (e: React.FormEvent) => {
    e.preventDefault();
    const q = sideInput.trim();
    if (!q) return;

    const wsName = activeWorkspace?.name ?? "RONSHO-AIOS";
    const userEntry: SideChatMessage = {
      id: `sq-u-${Date.now()}`,
      role: "user",
      content: q,
    };
    const replyEntry: SideChatMessage = {
      id: `sq-a-${Date.now() + 1}`,
      role: "assistant",
      content: `Side note (${wsName} · ${activeSession?.work_id ?? activeEpoch}): "${q}" — scoped locally without appending to the main thread. Use @mentions or main composer to commit this to session history.`,
    };
    setSideMessages((prev) => [...prev, userEntry, replyEntry]);
    setSideInput("");
  };

  const copyWorkId = async (value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedWorkId(true);
      setTimeout(() => setCopiedWorkId(false), 1500);
    } catch {
      // Clipboard unavailable
    }
  };

  const filteredFiles = (activeWorkspace?.files ?? []).filter((f) =>
    f.toLowerCase().includes(quickBarValue.trim().toLowerCase())
  );

  const openDiffForFile = (filePath: string) => {
    setSelectedDiffPath(filePath);
    onSelectTab("changes");
  };

  const handleOpenExtraTab = (tabId: "side-question" | "files" | "plugins") => {
    if (!pinnedExtras.includes(tabId)) {
      setPinnedExtras((prev) => [...prev, tabId]);
    }
    onSelectTab(tabId);
    setAddMenuOpen(false);
  };

  const handleCloseExtraTab = (
    e: React.MouseEvent,
    tabId: "side-question" | "files" | "plugins"
  ) => {
    e.stopPropagation();
    setPinnedExtras((prev) => prev.filter((id) => id !== tabId));
    if (activeTab === tabId) {
      onSelectTab("overview");
    }
  };

  const isChangesExpanded = activeTab === "changes";
  const isWideTab = activeTab === "artifact" || activeTab === "sources";

  const inspectorContent = (
    <aside
      aria-label="Right inspector panel"
      className={`h-full bg-[#101211] border-l border-[#30332E] flex flex-col shrink-0 ${
        isChangesExpanded
          ? "w-[92vw] sm:w-[460px] xl:w-[540px]"
          : isWideTab
          ? "w-[92vw] sm:w-[360px]"
          : "w-[92vw] max-w-[340px] sm:w-[320px]"
      }`}
    >
      {/* Top Quick Bar: Search or enter a URL */}
      <div className="h-12 px-2.5 border-b border-[#30332E] flex items-center gap-1.5 shrink-0">
        <form onSubmit={handleQuickBarSubmit} className="relative flex-1 min-w-0">
          <Search
            className="w-3.5 h-3.5 text-[#82877D] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="text"
            value={quickBarValue}
            onChange={(e) => setQuickBarValue(e.target.value)}
            placeholder="Search or enter a URL"
            aria-label="Search or enter a URL"
            className="w-full h-8 pl-8 pr-6 rounded-lg bg-[#080A09] border border-[#30332E] text-xs text-[#F3EEDF] placeholder:text-[#82877D] focus:outline-none focus:border-[#FF790F]/70 transition-colors"
          />
          {quickBarValue && (
            <button
              type="button"
              onClick={() => setQuickBarValue("")}
              aria-label="Clear quick bar"
              className="absolute right-1.5 top-1/2 -translate-y-1/2 h-5 w-5 inline-flex items-center justify-center rounded text-[#82877D] hover:text-[#F3EEDF]"
            >
              <X className="w-3 h-3" />
            </button>
          )}
        </form>

        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close inspector"
          className="lg:hidden h-8 w-8 inline-flex items-center justify-center rounded-md text-[#A8ACA3] hover:text-[#F3EEDF] hover:bg-[#1A1C1A] shrink-0"
        >
          <PanelRightClose className="w-4 h-4" />
        </button>
      </div>

      {/* Tabbed Right Panel Navigation Bar + '+' Tab Button */}
      <div
        role="tablist"
        aria-label="Right panel tabs"
        className="h-9 px-2 border-b border-[#30332E] bg-[#0B0D0C] flex items-center gap-1 shrink-0"
      >
        <div className="flex-1 min-w-0 flex items-center gap-0.5 overflow-x-auto no-scrollbar">
          {PRIMARY_TABS.map((tab) => {
            const selected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => onSelectTab(tab.id)}
                className={`h-7 px-2 rounded-md text-[11px] font-medium inline-flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors ${
                  selected
                    ? "bg-[#1A1C1A] text-[#F3EEDF] border border-[#30332E]"
                    : "text-[#82877D] hover:text-[#DFDCD0] hover:bg-[#141715] border border-transparent"
                }`}
              >
                <span>{tab.label}</span>
                {tab.id === "changes" && (
                  <span
                    className={`font-mono text-[10px] tabular-nums ${
                      selected ? "text-[#FF790F]" : "text-[#87C9AB]"
                    }`}
                  >
                    {modifiedFiles.length}
                  </span>
                )}
              </button>
            );
          })}

          {pinnedExtras.map((extraId) => {
            const meta = EXTRA_TOOL_TABS.find((t) => t.id === extraId);
            if (!meta) return null;
            const selected = activeTab === extraId;
            return (
              <button
                key={extraId}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => onSelectTab(extraId)}
                className={`h-7 pl-2 pr-1 rounded-md text-[11px] font-medium inline-flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors ${
                  selected
                    ? "bg-[#1A1C1A] text-[#F3EEDF] border border-[#30332E]"
                    : "text-[#82877D] hover:text-[#DFDCD0] hover:bg-[#141715] border border-transparent"
                }`}
              >
                <span>{meta.label}</span>
                <span
                  role="button"
                  tabIndex={0}
                  aria-label={`Close ${meta.label} tab`}
                  onClick={(e) => handleCloseExtraTab(e, extraId)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      handleCloseExtraTab(
                        e as unknown as React.MouseEvent,
                        extraId
                      );
                    }
                  }}
                  className="h-4 w-4 inline-flex items-center justify-center rounded hover:bg-[#2A2D29] text-[#82877D] hover:text-[#F3EEDF]"
                >
                  <X className="w-2.5 h-2.5" />
                </span>
              </button>
            );
          })}
        </div>

        {/* '+' New Tab Popover Button */}
        <div ref={addMenuRef} className="relative shrink-0">
          <button
            type="button"
            onClick={() => setAddMenuOpen((prev) => !prev)}
            aria-label="Add panel tab"
            aria-expanded={addMenuOpen}
            title="Open additional tool tab"
            className="h-7 w-7 inline-flex items-center justify-center rounded-md text-[#A8ACA3] hover:text-[#F3EEDF] hover:bg-[#1A1C1A] transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>

          {addMenuOpen && (
            <div
              role="menu"
              aria-label="Open tool tab"
              className="absolute right-0 mt-1.5 w-44 rounded-lg border border-[#30332E] bg-[#1A1C1A] p-1 shadow-2xl z-40"
            >
              {EXTRA_TOOL_TABS.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="menuitem"
                    onClick={() => handleOpenExtraTab(item.id)}
                    className="w-full px-2.5 py-1.5 rounded-md text-left text-xs text-[#DFDCD0] hover:text-[#F3EEDF] hover:bg-[#101211] flex items-center gap-2 transition-colors"
                  >
                    <Icon className="w-3.5 h-3.5 text-[#FF790F] shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Main Panel Body */}
      <div className="flex-1 min-h-0 overflow-y-auto">
        {activeTab === "overview" && (
          <div className="p-3 space-y-4">
            {/* Vertical Quick-Actions List */}
            <section aria-label="Inspector quick actions">
              <div className="px-1 pb-1.5 text-[11px] font-medium text-[#82877D]">
                Quick Actions
              </div>
              <div className="space-y-0.5">
                {QUICK_ACTIONS.map((action) => {
                  const Icon = action.icon;
                  return (
                    <button
                      key={action.id}
                      type="button"
                      onClick={() => onSelectTab(action.id)}
                      className="w-full h-8 px-2.5 rounded-lg text-xs text-[#DFDCD0] hover:text-[#F3EEDF] hover:bg-[#1A1C1A] flex items-center justify-between gap-2 transition-colors group"
                    >
                      <span className="inline-flex items-center gap-2 min-w-0">
                        <Icon className="w-3.5 h-3.5 text-[#82877D] group-hover:text-[#FF790F] shrink-0 transition-colors" />
                        <span className="truncate">{action.label}</span>
                      </span>
                      <span className="inline-flex items-center gap-1 text-[10.5px] font-mono text-[#82877D] shrink-0">
                        {action.hint}
                        <ChevronRight className="w-3 h-3 opacity-60" />
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Live Section 1: Background Tasks */}
            <section
              aria-label="Background tasks"
              className="pt-3 border-t border-[#30332E] space-y-2"
            >
              <div className="px-1 flex items-center justify-between text-[11px]">
                <span className="font-medium text-[#A8ACA3] inline-flex items-center gap-1.5">
                  <Activity className="w-3 h-3 text-[#FF790F]" />
                  Background Tasks
                </span>
                <button
                  type="button"
                  onClick={() => onSelectTab("work")}
                  className="font-mono text-[10.5px] text-[#87C9AB] hover:underline"
                >
                  Work ID
                </button>
              </div>

              <div className="space-y-1.5">
                {backgroundTasks.length === 0 ? (
                  <p className="px-1 text-[11px] text-[#82877D]">
                    No active harness runs.
                  </p>
                ) : (
                  backgroundTasks.slice(0, 4).map((task) => (
                    <div
                      key={task.id}
                      className="rounded-lg border border-[#30332E] bg-[#080A09] p-2.5 space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[11px] text-[#F3EEDF] tabular-nums">
                          {task.workId}
                        </span>
                        <span
                          className={`font-mono text-[10px] ${
                            task.status === "RUNNING"
                              ? "text-[#FF790F]"
                              : task.status === "DONE"
                              ? "text-[#87C9AB]"
                              : "text-[#F5B942]"
                          }`}
                        >
                          {task.status}
                        </span>
                      </div>
                      <p className="text-[11.5px] text-[#A8ACA3] truncate">
                        {task.title}
                      </p>
                      <div className="h-1 w-full rounded-full bg-[#1A1C1A] overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${
                            task.status === "RUNNING"
                              ? "bg-[#FF790F]"
                              : task.status === "DONE"
                              ? "bg-[#87C9AB]"
                              : "bg-[#82877D]"
                          }`}
                          style={{ width: `${task.progressPct}%` }}
                        />
                      </div>
                    </div>
                  ))
                )}
              </div>
            </section>

            {/* Live Section 2: Modified Files */}
            <section
              aria-label="Modified files"
              className="pt-3 border-t border-[#30332E] space-y-1.5"
            >
              <div className="px-1 flex items-center justify-between text-[11px]">
                <span className="font-medium text-[#A8ACA3]">
                  Modified Files
                </span>
                <button
                  type="button"
                  onClick={() => onSelectTab("changes")}
                  className="font-mono text-[10.5px] tabular-nums text-[#87C9AB] hover:underline"
                >
                  {modifiedFiles.length} files
                </button>
              </div>

              <div className="space-y-1">
                {modifiedFiles.map((file) => (
                  <button
                    key={file.path}
                    type="button"
                    onClick={() => openDiffForFile(file.path)}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-[#30332E]/80 bg-[#080A09] hover:bg-[#1A1C1A] text-left flex items-center justify-between gap-2 transition-colors"
                  >
                    <span className="font-mono text-[11px] text-[#DFDCD0] truncate">
                      {file.path.split("/").pop()}
                    </span>
                    <span className="font-mono text-[10.5px] tabular-nums shrink-0 space-x-1">
                      <span className="text-[#87C9AB]">+{file.additions}</span>
                      <span className="text-[#F87171]">-{file.deletions}</span>
                    </span>
                  </button>
                ))}
              </div>
            </section>

            {/* Live Section 3: Uploads */}
            <section
              aria-label="Session uploads"
              className="pt-3 border-t border-[#30332E] space-y-1.5"
            >
              <div className="px-1 flex items-center justify-between text-[11px]">
                <span className="font-medium text-[#A8ACA3]">Uploads</span>
                <button
                  type="button"
                  onClick={onTriggerUploadPicker}
                  className="text-[10.5px] font-mono text-[#FF790F] hover:underline inline-flex items-center gap-0.5"
                >
                  <Plus className="w-3 h-3" />
                  Attach
                </button>
              </div>

              {uploads.length === 0 ? (
                <p className="px-1 text-[11px] text-[#82877D]">
                  No files attached in this session.
                </p>
              ) : (
                <ul className="space-y-1.5" role="list">
                  {uploads.map((item) => (
                    <li
                      key={item.id}
                      className="px-2 py-1.5 rounded-lg border border-[#30332E] bg-[#080A09] flex items-center justify-between gap-2"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        {item.previewUrl ? (
                          <img
                            src={item.previewUrl}
                            alt={item.name}
                            className="w-6 h-6 rounded object-cover border border-[#30332E] shrink-0"
                          />
                        ) : item.mimeType.startsWith("image/") ? (
                          <ImageIcon className="w-3.5 h-3.5 text-[#87C9AB] shrink-0" />
                        ) : (
                          <Paperclip className="w-3.5 h-3.5 text-[#87C9AB] shrink-0" />
                        )}
                        <div className="min-w-0">
                          <div className="text-[11px] font-mono text-[#F3EEDF] truncate">
                            {item.name}
                          </div>
                          <div className="text-[10px] font-mono tabular-nums text-[#82877D]">
                            {formatBytes(item.sizeBytes)}
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onRemoveUpload(item.id)}
                        aria-label={`Remove upload ${item.name}`}
                        className="h-5 w-5 inline-flex items-center justify-center rounded text-[#82877D] hover:text-[#F3EEDF]"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            {/* Live Section 4: Skills Used */}
            <section
              aria-label="Skills used"
              className="pt-3 border-t border-[#30332E] space-y-2"
            >
              <div className="px-1 flex items-center justify-between text-[11px]">
                <span className="font-medium text-[#A8ACA3]">Skills Used</span>
                <span className="font-mono tabular-nums text-[#82877D]">
                  {skillsUsed.length}
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {skillsUsed.map((skill) => (
                  <span
                    key={skill}
                    className="px-2 py-0.5 rounded-md border border-[#30332E] bg-[#080A09] font-mono text-[10.5px] text-[#A8ACA3]"
                  >
                    {skill}
                  </span>
                ))}
              </div>
            </section>
          </div>
        )}

        {/* FOCUSED PANEL: CHANGES (Unified Diff Viewer + Changed Files Tree) */}
        {activeTab === "changes" && (
          <ChangesPanel
            modifiedFiles={modifiedFiles}
            selectedPath={selectedDiffPath}
            onSelectPath={setSelectedDiffPath}
          />
        )}

        {/* FOCUSED PANEL: ARTIFACT (Claude-style v1/v2/v3 Live Preview + Diff + Edit) */}
        {activeTab === "artifact" && (
          <ArtifactPanel onAskAiToEdit={onAskAiToEditArtifact} />
        )}

        {/* FOCUSED PANEL: SOURCES (Perplexity/Liner Ranked Citations Internal vs Web) */}
        {activeTab === "sources" && (
          <SourcesPanel
            sessionSources={sessionSources}
            highlightedSourceTitle={highlightedSourceTitle}
            onInsertFileMention={onInsertFileMention}
          />
        )}

        {/* FOCUSED PANEL: OPEN FILE (Workspace Files) */}
        {activeTab === "files" && (
          <div className="p-3 space-y-2">
            <div className="text-[11px] font-mono text-[#82877D] truncate">
              {activeWorkspace?.repo_path ?? "~/src/ronsho-aios"}
            </div>
            <p className="text-[11px] text-[#82877D]">
              Click a file to insert <code className="text-[#A8ACA3]">@path</code> into the command composer.
            </p>
            <div className="space-y-1">
              {filteredFiles.map((filePath) => (
                <button
                  key={filePath}
                  type="button"
                  onClick={() => onInsertFileMention(filePath)}
                  className="w-full px-2.5 py-2 rounded-lg border border-[#30332E] bg-[#080A09] hover:bg-[#1A1C1A] text-left flex items-center justify-between gap-2 transition-colors group"
                >
                  <span className="inline-flex items-center gap-2 min-w-0 font-mono text-[11px] text-[#DFDCD0]">
                    <FileCode2 className="w-3.5 h-3.5 text-[#87C9AB] shrink-0" />
                    <span className="truncate">{filePath}</span>
                  </span>
                  <Plus className="w-3.5 h-3.5 text-[#82877D] group-hover:text-[#FF790F] shrink-0" />
                </button>
              ))}
            </div>
          </div>
        )}

        {/* FOCUSED PANEL: TERMINAL (Harness Request Transcript) */}
        {activeTab === "terminal" && (
          <div className="p-3 font-mono text-[11px] space-y-2">
            {activityLog.length === 0 ? (
              <p className="text-[#82877D]">
                No harness requests logged yet.
              </p>
            ) : (
              activityLog.map((entry) => (
                <div
                  key={entry.id}
                  className="rounded-md border border-[#30332E]/70 bg-[#080A09] p-2 space-y-0.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[#FF790F] font-semibold">
                      {entry.method}
                    </span>
                    <span className="text-[#82877D] tabular-nums text-[10px]">
                      {entry.timestamp}
                    </span>
                  </div>
                  <div className="text-[#F3EEDF] break-all">{entry.endpoint}</div>
                  <div className="text-[#87C9AB] break-words">{entry.detail}</div>
                </div>
              ))
            )}
          </div>
        )}

        {/* FOCUSED PANEL: BROWSER (Headless Endpoint + Design Mode Pick Element) */}
        {activeTab === "browser" && (
          <div className="p-3 space-y-3 text-xs">
            {/* Design Mode (Pick Element) Toggle */}
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-medium text-[#A8ACA3]">
                  Live DOM Inspector
                </span>
                <span className="font-mono text-[10px] text-[#82877D]">
                  {designModeActive ? "Active" : "Standby"}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setDesignModeActive((prev) => !prev)}
                aria-pressed={designModeActive}
                className={`w-full h-8 px-3 rounded-lg border text-[11.5px] font-mono font-medium inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors ${
                  designModeActive
                    ? "bg-[#24160B] border-[#FF790F] text-[#FF790F]"
                    : "bg-[#080A09] border-[#30332E] text-[#DFDCD0] hover:bg-[#1A1C1A]"
                }`}
              >
                <Crosshair className="w-3.5 h-3.5 shrink-0" />
                Design Mode (Pick Element)
              </button>
            </div>

            {designModeActive && (
              <div
                aria-label="Design Mode element picker"
                className="rounded-lg border border-[#FF790F]/45 bg-[#16110B] p-2.5 space-y-2"
              >
                <div className="flex items-center justify-between text-[10.5px] font-mono text-[#FF790F]">
                  <span>PICK ELEMENT ACTIVE</span>
                  <span>Click region below</span>
                </div>
                <div className="space-y-1.5">
                  {DESIGN_PREVIEW_ELEMENTS.map((el) => {
                    const selected = pickedElement?.selector === el.selector;
                    return (
                      <button
                        key={el.selector}
                        type="button"
                        onClick={() => setPickedElement(el)}
                        className={`w-full px-2.5 py-2 rounded-md border text-left transition-colors ${
                          selected
                            ? "border-[#FF790F] bg-[#24160B] text-[#F3EEDF]"
                            : "border-[#30332E] bg-[#080A09] hover:border-[#FF790F]/50 text-[#DFDCD0]"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 font-mono text-[10.5px]">
                          <span className="text-[#87C9AB] truncate">
                            {el.selector}
                          </span>
                          <span className="text-[#82877D] tabular-nums shrink-0">
                            {el.dims}
                          </span>
                        </div>
                        <div className="text-[11px] text-[#A8ACA3] mt-0.5 truncate">
                          {el.label}
                        </div>
                      </button>
                    );
                  })}
                </div>

                {pickedElement && (
                  <div className="pt-1.5 border-t border-[#30332E] flex items-center justify-between gap-2">
                    <span className="font-mono text-[10.5px] text-[#F3EEDF] truncate">
                      {pickedElement.selector}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        onPickDesignElement(
                          pickedElement.selector,
                          pickedElement.label
                        )
                      }
                      className="h-6 px-2.5 rounded bg-[#FF790F] hover:bg-[#FF8C31] text-[#080A09] font-mono text-[10.5px] font-semibold shrink-0"
                    >
                      Send to Chat
                    </button>
                  </div>
                )}
              </div>
            )}

            <div className="rounded-lg border border-[#30332E] bg-[#080A09] p-2.5 space-y-1.5">
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-[#82877D]">Target URL</span>
                <span
                  className={`font-mono font-semibold ${
                    harnessMode === "live"
                      ? "text-[#87C9AB]"
                      : "text-[#F5B942]"
                  }`}
                >
                  {harnessMode.toUpperCase()}
                </span>
              </div>
              <div className="font-mono text-[11px] text-[#F3EEDF] break-all">
                {browserUrl || resolvedBaseUrl}
              </div>
            </div>

            <div className="rounded-lg border border-[#30332E] bg-[#080A09] p-2.5 space-y-1.5 font-mono text-[11px]">
              <div className="text-[#82877D]">Locked Contract Routes</div>
              <div className="text-[#A8ACA3]">GET  /bootstrap</div>
              <div className="text-[#A8ACA3]">GET  /sessions</div>
              <div className="text-[#A8ACA3]">POST /sessions/:id/runs (SSE)</div>
              <div className="text-[#A8ACA3]">POST /runs/:id/cancel</div>
            </div>
          </div>
        )}

        {/* FOCUSED PANEL: SIDE QUESTION (Isolated Lightweight Side-Chat) */}
        {activeTab === "side-question" && (
          <div className="h-full flex flex-col p-3 gap-2.5">
            <div className="flex-1 overflow-y-auto space-y-2">
              {sideMessages.map((m) => (
                <div
                  key={m.id}
                  className={`rounded-lg p-2.5 text-xs leading-relaxed ${
                    m.role === "user"
                      ? "bg-[#1A1C1A] border border-[#30332E] text-[#F3EEDF] ml-4"
                      : "bg-[#080A09] border border-[#30332E]/70 text-[#A8ACA3] mr-2"
                  }`}
                >
                  {m.content}
                </div>
              ))}
            </div>

            <form
              onSubmit={handleSendSideQuestion}
              className="flex items-center gap-1.5 pt-2 border-t border-[#30332E]"
            >
              <input
                type="text"
                value={sideInput}
                onChange={(e) => setSideInput(e.target.value)}
                placeholder="Ask a side question..."
                aria-label="Side question input"
                className="flex-1 min-w-0 h-8 px-2.5 rounded-lg bg-[#080A09] border border-[#30332E] text-xs text-[#F3EEDF] placeholder:text-[#82877D] focus:outline-none focus:border-[#FF790F]/70"
              />
              <button
                type="submit"
                disabled={!sideInput.trim()}
                aria-label="Send side question"
                className="h-8 w-8 inline-flex items-center justify-center rounded-lg bg-[#FF790F] disabled:bg-[#1A1C1A] disabled:text-[#82877D] text-[#080A09] shrink-0 transition-colors"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>
          </div>
        )}

        {/* FOCUSED PANEL: PLUGINS (MCP Quick Toggle) */}
        {activeTab === "plugins" && (
          <div className="p-3 space-y-2">
            {plugins.map((plugin) => (
              <div
                key={plugin.id}
                className="rounded-lg border border-[#30332E] bg-[#080A09] p-2.5 space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] font-medium text-[#F3EEDF] truncate">
                    {plugin.name}
                  </span>
                  <button
                    type="button"
                    onClick={() => onTogglePlugin(plugin.id)}
                    className={`font-mono text-[10px] px-1.5 py-0.5 rounded border ${
                      plugin.connected
                        ? "bg-[#164E3F]/50 border-[#87C9AB]/40 text-[#87C9AB]"
                        : "bg-[#1A1C1A] border-[#30332E] text-[#82877D]"
                    }`}
                  >
                    {plugin.connected ? "ON" : "OFF"}
                  </button>
                </div>
                <p className="text-[11px] text-[#82877D] leading-snug">
                  {plugin.scope}
                </p>
              </div>
            ))}
          </div>
        )}

        {/* FOCUSED PANEL: WORK & MEMORY (Live Work ID Viewer + Quota) */}
        {activeTab === "work" && (
          <div className="p-3 space-y-3">
            <div className="rounded-lg border border-[#30332E] bg-[#080A09] p-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] text-[#82877D]">
                  Active Work Identity
                </span>
                {activeSession?.work_id && (
                  <button
                    type="button"
                    onClick={() => void copyWorkId(activeSession.work_id)}
                    className="text-[10.5px] font-mono text-[#87C9AB] inline-flex items-center gap-1"
                  >
                    {copiedWorkId ? (
                      <>
                        <Check className="w-3 h-3" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        Copy
                      </>
                    )}
                  </button>
                )}
              </div>

              <div className="font-mono text-base font-semibold text-[#F3EEDF] tabular-nums">
                {activeSession?.work_id ?? "Pending first run"}
              </div>

              <dl className="grid grid-cols-2 gap-2 pt-1 text-[10.5px] font-mono">
                <div>
                  <dt className="text-[#82877D]">Epoch</dt>
                  <dd className="text-[#F3EEDF] truncate">{activeEpoch}</dd>
                </div>
                <div>
                  <dt className="text-[#82877D]">Status</dt>
                  <dd className="text-[#87C9AB]">
                    {activeSession?.status ?? "IDLE"}
                  </dd>
                </div>
                <div className="col-span-2">
                  <dt className="text-[#82877D]">Active Run ID</dt>
                  <dd className="text-[#A8ACA3] truncate">
                    {activeServerRunId || activeClientRunId || "—"}
                  </dd>
                </div>
              </dl>
            </div>

            <div className="rounded-lg border border-[#30332E] bg-[#080A09] p-3 space-y-2">
              <div className="text-[11px] font-medium text-[#A8ACA3]">
                Provider Quota Pools
              </div>
              {quotaStatus.map((q) => (
                <div key={q.provider} className="space-y-1">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-[#DFDCD0] truncate">{q.provider}</span>
                    <span className="font-mono tabular-nums text-[#87C9AB]">
                      {q.remaining_pct}%
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-[#1A1C1A] overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        q.remaining_pct <= 20 ? "bg-[#F5B942]" : "bg-[#87C9AB]"
                      }`}
                      style={{ width: `${q.remaining_pct}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </aside>
  );

  return (
    <>
      {/* Desktop collapsible tabbed right panel */}
      <div
        className={`hidden lg:block h-full shrink-0 transition-[width] duration-150 overflow-hidden ${
          !desktopOpen
            ? "w-0"
            : isChangesExpanded
            ? "w-[460px] xl:w-[540px]"
            : isWideTab
            ? "w-[360px]"
            : "w-[320px]"
        }`}
      >
        {desktopOpen && inspectorContent}
      </div>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex justify-end">
          <div
            className="fixed inset-0 bg-black/75"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 h-full max-w-[92vw]">
            {inspectorContent}
          </div>
        </div>
      )}
    </>
  );
};
