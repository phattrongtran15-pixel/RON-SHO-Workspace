import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  X,
  FolderGit2,
  GitBranch,
  Brain,
  Compass,
  MessageSquare,
  Users,
  Minimize2,
  Check,
} from "lucide-react";
import { MobileBottomNav, type MobileTabId } from "./components/MobileBottomNav";
import { MobileBottomSheet } from "./components/MobileBottomSheet";
import {
  MobileHomeView,
  MobileHubView,
  MobileReviewView,
} from "./components/MobileViews";
import type {
  FocusMode,
  HarnessEvent,
  HarnessMode,
  ModelDescriptor,
  ProviderQuota,
  RunRequest,
  SourceChip,
  SovereignMode,
  ThinkingBudget,
  WorkspaceDescriptor,
  WorkspaceMessage,
  WorkspaceSession,
} from "./contracts/harness";
import { resolveHarnessBaseUrl } from "./contracts/harness";
import {
  createHarnessClient,
  getHarnessEnvironmentConfig,
} from "./clients/createHarnessClient";
import { TopBar } from "./components/TopBar";
import { Sidebar, type PrimaryNavView } from "./components/Sidebar";
import {
  MessageList,
  type FailoverNotice,
  type MessageActionKind,
} from "./components/MessageList";
import { CommandComposer } from "./components/CommandComposer";
import {
  MODIFIED_FILES_BY_WORKSPACE,
  RightInspector,
  type BackgroundTaskItem,
  type HarnessActivityEntry,
  type InspectorToolTab,
  type SessionUploadItem,
} from "./components/RightInspector";
import {
  estimateSessionTelemetry,
  summarizeDiffTotals,
} from "./utils/workspaceTelemetry";
import { SettingsModal } from "./components/SettingsModal";
import {
  DEFAULT_WORKSPACE_PREFERENCES,
  type SettingsSectionId,
  type WorkspacePreferences,
} from "./components/settings/types";
import {
  AutomationsView,
  CockpitOverview,
  INITIAL_MCP_PLUGINS,
  INITIAL_RECIPES,
  PluginsView,
  type AutomationRecipe,
  type McpPluginEntry,
} from "./components/CockpitViews";
import { PlanIssuesView } from "./components/PlanIssuesView";
import { SpacesView } from "./components/SpacesView";
import { CommandPaletteModal } from "./components/CommandPaletteModal";
import {
  buildCommandPaletteItems,
  INITIAL_ISSUES,
  INITIAL_SPACES,
  INITIAL_WATCHLIST_ALERTS,
  type CommandPaletteItem,
  type IssueStatus,
  type KnowledgeSpace,
  type WatchlistAlert,
  type WorkspaceIssue,
} from "./utils/workspaceShellData";

interface ActiveRunState {
  clientRunId: string;
  serverRunId: string | null;
  sessionId: string | null;
  assistantMessageId: string;
  controller: AbortController;
  cancelled: boolean;
}

function formatClockTime(): string {
  return new Date().toTimeString().slice(0, 8);
}

export default function App() {
  const initialEnv = useMemo(() => getHarnessEnvironmentConfig(), []);

  // Runtime harness mode & base URL (adjustable via Settings modal)
  const [harnessMode, setHarnessMode] = useState<HarnessMode>(initialEnv.mode);
  const [rawBaseUrl, setRawBaseUrl] = useState<string>(initialEnv.rawBaseUrl);
  const resolvedBaseUrl = useMemo(
    () => resolveHarnessBaseUrl(rawBaseUrl),
    [rawBaseUrl]
  );

  const client = useMemo(
    () => createHarnessClient({ mode: harnessMode, rawBaseUrl }),
    [harnessMode, rawBaseUrl]
  );

  // 3-Column Sovereign Cockpit Layout State
  const [desktopSidebarOpen, setDesktopSidebarOpen] = useState<boolean>(true);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState<boolean>(false);
  const [desktopInspectorOpen, setDesktopInspectorOpen] = useState<boolean>(true);
  const [mobileInspectorOpen, setMobileInspectorOpen] = useState<boolean>(false);
  const [inspectorTab, setInspectorTab] = useState<InspectorToolTab>("overview");
  const [activeNav, setActiveNav] = useState<PrimaryNavView>("chat");
  const [mobileTab, setMobileTab] = useState<MobileTabId>("chat");
  const [mobileSubView, setMobileSubView] = useState<PrimaryNavView | null>(null);
  const [mobileContextSheetOpen, setMobileContextSheetOpen] =
    useState<boolean>(false);
  const [chatMode, setChatMode] = useState<"session" | "room">("session");
  const [settingsOpen, setSettingsOpen] = useState<boolean>(false);
  const [settingsInitialSection, setSettingsInitialSection] = useState<
    SettingsSectionId | undefined
  >(undefined);
  const [commandPaletteOpen, setCommandPaletteOpen] = useState<boolean>(false);
  const [highlightedSourceTitle, setHighlightedSourceTitle] = useState<
    string | null
  >(null);
  const [compactedFactor, setCompactedFactor] = useState<number>(1);
  const [compactedRecently, setCompactedRecently] = useState<boolean>(false);

  // Bootstrap state
  const [workspaces, setWorkspaces] = useState<WorkspaceDescriptor[]>([]);
  const [models, setModels] = useState<ModelDescriptor[]>([]);
  const [quotaStatus, setQuotaStatus] = useState<ProviderQuota[]>([]);
  const [activeEpoch, setActiveEpoch] = useState<string>("EPOCH-2026.12-W1A");

  // Sessions & search state
  const [sessions, setSessions] = useState<WorkspaceSession[]>([]);
  const [sessionsLoading, setSessionsLoading] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState<string>("");

  // Active execution context
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [activeWorkspaceId, setActiveWorkspaceId] =
    useState<string>("ws-ronsho-aios");
  const [activeBranch, setActiveBranch] = useState<string>("wave-1a-mvp");
  const [mode, setMode] = useState<SovereignMode>("ask");
  const [modelId, setModelId] = useState<string>("auto");
  const [thinkingBudget, setThinkingBudget] = useState<ThinkingBudget>("medium");
  const [focusMode, setFocusMode] = useState<FocusMode>("internal");

  // Messages, action pills, streaming, uploads & inspector live state
  const [messages, setMessages] = useState<WorkspaceMessage[]>([]);
  const [prompt, setPrompt] = useState<string>("");
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [activeClientRunId, setActiveClientRunId] = useState<string | null>(null);
  const [activeServerRunId, setActiveServerRunId] = useState<string | null>(null);
  const [failoverByRunId, setFailoverByRunId] = useState<
    Record<string, FailoverNotice>
  >({});
  const [decisionByMessageId, setDecisionByMessageId] = useState<
    Record<string, "ACCEPTED" | "REJECTED">
  >({});
  const [gateCommentByMessageId, setGateCommentByMessageId] = useState<
    Record<string, string>
  >({});
  const [bookmarkedMessageIds, setBookmarkedMessageIds] = useState<
    Record<string, boolean>
  >({});
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [activityLog, setActivityLog] = useState<HarnessActivityEntry[]>([]);
  const [backgroundTasks, setBackgroundTasks] = useState<BackgroundTaskItem[]>([
    {
      id: "task-seed-1",
      workId: "WRK-2026-0418",
      title: "SSE Keep-Alive & Pre-Start Cancel Contract",
      status: "DONE",
      provider: "Gemini Free Pool",
      progressPct: 100,
    },
    {
      id: "task-seed-2",
      workId: "WRK-2026-0420",
      title: "Caddy X-Accel-Buffering & Mobile Tailscale",
      status: "DONE",
      provider: "OpenRouter Free",
      progressPct: 100,
    },
  ]);
  const [uploads, setUploads] = useState<SessionUploadItem[]>([]);
  const [skillsUsed, setSkillsUsed] = useState<string[]>([
    "Ask",
    "Auto Quota Saver",
    "MCP: git-workspace",
  ]);
  const [recipes, setRecipes] = useState<AutomationRecipe[]>(INITIAL_RECIPES);
  const [plugins, setPlugins] = useState<McpPluginEntry[]>(INITIAL_MCP_PLUGINS);
  const [issues, setIssues] = useState<WorkspaceIssue[]>(INITIAL_ISSUES);
  const [spaces, setSpaces] = useState<KnowledgeSpace[]>(INITIAL_SPACES);
  const [watchlistAlerts, setWatchlistAlerts] = useState<WatchlistAlert[]>(
    INITIAL_WATCHLIST_ALERTS
  );
  const [preferences, setPreferences] = useState<WorkspacePreferences>(
    DEFAULT_WORKSPACE_PREFERENCES
  );
  const [isDesktopViewport, setIsDesktopViewport] = useState<boolean>(() =>
    typeof window !== "undefined"
      ? window.matchMedia("(min-width: 1024px)").matches
      : true
  );

  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia("(min-width: 1024px)");
    const onChange = (ev: MediaQueryListEvent) => setIsDesktopViewport(ev.matches);
    setIsDesktopViewport(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  const activeRunRef = useRef<ActiveRunState | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const applyAppearanceToDocument = useCallback(
    (theme: WorkspacePreferences["theme"], compactDensity: boolean) => {
      if (typeof document === "undefined") return;
      const root = document.documentElement;
      root.classList.toggle("dark", theme === "obsidian");
      root.dataset.theme = theme;
      root.dataset.density = compactDensity ? "compact" : "comfortable";
    },
    []
  );

  useEffect(() => {
    applyAppearanceToDocument(preferences.theme, preferences.compactDensity);
  }, [preferences.theme, preferences.compactDensity, applyAppearanceToDocument]);

  const logActivity = useCallback(
    (method: string, endpoint: string, detail: string) => {
      setActivityLog((prev) => [
        {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          timestamp: formatClockTime(),
          method,
          endpoint,
          detail,
        },
        ...prev.slice(0, 29),
      ]);
    },
    []
  );

  const trackSkill = useCallback((skill: string) => {
    setSkillsUsed((prev) => (prev.includes(skill) ? prev : [skill, ...prev].slice(0, 10)));
  }, []);

  // Bootstrap load whenever HarnessClient instance changes (e.g., MOCK/LIVE switch)
  useEffect(() => {
    let cancelled = false;

    const loadBootstrap = async () => {
      setErrorBanner(null);
      try {
        const data = await client.getBootstrap();
        if (cancelled) return;
        setWorkspaces(data.workspaces);
        setModels(data.models);
        setQuotaStatus(data.quota_status);
        setActiveEpoch(data.active_epoch);
        if (data.workspaces.length > 0) {
          setActiveWorkspaceId(data.workspaces[0].workspace_id);
          setActiveBranch(data.workspaces[0].default_branch);
        }
        logActivity(
          "GET",
          "/bootstrap",
          `${data.workspaces.length} projects · ${data.models.length} models · ${data.active_epoch}`
        );
      } catch (err) {
        if (!cancelled) {
          setErrorBanner(
            err instanceof Error
              ? err.message
              : "Unable to connect to workspace harness."
          );
        }
      }
    };

    void loadBootstrap();
    return () => {
      cancelled = true;
    };
  }, [client, logActivity]);

  // Fetch sessions whenever search query or client changes
  const refreshSessions = useCallback(async () => {
    setSessionsLoading(true);
    try {
      const list = await client.listSessions({
        q: searchQuery || undefined,
      });
      setSessions(list);
    } catch (err) {
      setErrorBanner(
        err instanceof Error ? err.message : "Failed to load sessions."
      );
    } finally {
      setSessionsLoading(false);
    }
  }, [client, searchQuery]);

  useEffect(() => {
    const timer = setTimeout(
      () => {
        void refreshSessions();
      },
      searchQuery ? 120 : 0
    );
    return () => clearTimeout(timer);
  }, [refreshSessions, searchQuery]);

  // New Session handler (also bound to Cmd/Ctrl+K)
  const handleNewSession = useCallback(async () => {
    setErrorBanner(null);
    setActiveNav("chat");
    try {
      const created = await client.createSession({
        title: "New Session",
        workspace_id: activeWorkspaceId,
        branch: activeBranch,
        mode,
        model_id: modelId,
      });
      setActiveSessionId(created.session_id);
      setMessages([]);
      setPrompt("");
      logActivity("POST", "/sessions", `${created.work_id} created`);
      await refreshSessions();
    } catch (err) {
      setErrorBanner(
        err instanceof Error ? err.message : "Failed to create session."
      );
    }
  }, [
    client,
    activeWorkspaceId,
    activeBranch,
    mode,
    modelId,
    logActivity,
    refreshSessions,
  ]);

  // Global Ctrl+K / Cmd+K opens Command Palette
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCommandPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const activeSession = useMemo(
    () => sessions.find((s) => s.session_id === activeSessionId) ?? null,
    [sessions, activeSessionId]
  );

  const activeWorkspace = useMemo(
    () => workspaces.find((w) => w.workspace_id === activeWorkspaceId),
    [workspaces, activeWorkspaceId]
  );

  const activeModel = useMemo(
    () => models.find((m) => m.model_id === modelId),
    [models, modelId]
  );

  const activeModifiedFiles = useMemo(
    () =>
      MODIFIED_FILES_BY_WORKSPACE[activeWorkspaceId] ??
      MODIFIED_FILES_BY_WORKSPACE["ws-ronsho-aios"],
    [activeWorkspaceId]
  );

  const diffTotals = useMemo(
    () => summarizeDiffTotals(activeModifiedFiles),
    [activeModifiedFiles]
  );

  const sessionTelemetry = useMemo(() => {
    const base = estimateSessionTelemetry(messages, activeModel);
    if (compactedFactor >= 1) return base;
    const reducedTokens = Math.max(
      400,
      Math.round(base.estimatedTokens * compactedFactor)
    );
    const reducedPct = Math.max(
      3,
      Math.min(99, Math.round(base.contextPct * compactedFactor))
    );
    return {
      ...base,
      estimatedTokens: reducedTokens,
      contextPct: reducedPct,
    };
  }, [messages, activeModel, compactedFactor]);

  const sessionSources = useMemo<SourceChip[]>(() => {
    const seen = new Set<string>();
    const collected: SourceChip[] = [];
    for (const msg of messages) {
      for (const src of msg.sources ?? []) {
        if (!seen.has(src.title)) {
          seen.add(src.title);
          collected.push(src);
        }
      }
    }
    return collected;
  }, [messages]);

  const commandPaletteItems = useMemo(
    () =>
      buildCommandPaletteItems({
        sessions,
        issues,
        spaces,
        recipes,
      }),
    [sessions, issues, spaces, recipes]
  );

  const pendingAlertsCount = useMemo(
    () => watchlistAlerts.filter((a) => a.status === "PENDING").length,
    [watchlistAlerts]
  );

  const openInspectorToTab = useCallback((tab: InspectorToolTab) => {
    setInspectorTab(tab);
    if (typeof window !== "undefined" && window.innerWidth < 1024) {
      setMobileInspectorOpen(true);
    } else {
      setDesktopInspectorOpen(true);
    }
  }, []);

  const handleOpenChanges = useCallback(() => {
    openInspectorToTab("changes");
  }, [openInspectorToTab]);

  const handleSelectSourceChip = useCallback(
    (source: SourceChip) => {
      setHighlightedSourceTitle(source.title);
      openInspectorToTab("sources");
      logActivity("UI", "sources", `Focused citation ${source.title}`);
    },
    [openInspectorToTab, logActivity]
  );

  const handleCompactContext = useCallback(() => {
    setCompactedFactor((prev) => Math.max(0.35, Number((prev * 0.58).toFixed(2))));
    setCompactedRecently(true);
    trackSkill("/compact");
    logActivity("POST", "/compact", "Context window summarized & trimmed");
    window.setTimeout(() => setCompactedRecently(false), 2200);
  }, [logActivity, trackSkill]);

  const handleToggleMessageBookmark = useCallback((messageId: string) => {
    setBookmarkedMessageIds((prev) => ({
      ...prev,
      [messageId]: !prev[messageId],
    }));
  }, []);

  const handleSelectSession = async (session: WorkspaceSession) => {
    setErrorBanner(null);
    setActiveNav("chat");
    setActiveSessionId(session.session_id);
    setActiveWorkspaceId(session.workspace_id);
    setActiveBranch(session.branch);
    setMode(session.mode === "plan" ? "plan" : "ask");
    setModelId(session.model_id);

    try {
      const history = await client.listMessages(session.session_id);
      setMessages(history);
      logActivity(
        "GET",
        `/sessions/${session.session_id}/messages`,
        `${history.length} messages`
      );
    } catch (err) {
      setErrorBanner(
        err instanceof Error ? err.message : "Failed to load session messages."
      );
    }
  };

  const handleRenameSession = async (sessionId: string, title: string) => {
    try {
      const updated = await client.patchSession(sessionId, { title });
      setSessions((prev) =>
        prev.map((s) => (s.session_id === sessionId ? updated : s))
      );
      logActivity("PATCH", `/sessions/${sessionId}`, `title="${updated.title}"`);
    } catch (err) {
      setErrorBanner(
        err instanceof Error ? err.message : "Failed to rename session."
      );
    }
  };

  const handleToggleBookmark = async (session: WorkspaceSession) => {
    try {
      const updated = await client.patchSession(session.session_id, {
        saved: !session.saved,
      });
      setSessions((prev) =>
        prev.map((s) => (s.session_id === session.session_id ? updated : s))
      );
      logActivity(
        "PATCH",
        `/sessions/${session.session_id}`,
        `saved=${String(updated.saved)}`
      );
    } catch (err) {
      setErrorBanner(
        err instanceof Error ? err.message : "Failed to update bookmark."
      );
    }
  };

  const handleChangeWorkspace = (nextWorkspaceId: string) => {
    setActiveWorkspaceId(nextWorkspaceId);
    const targetWs = workspaces.find((w) => w.workspace_id === nextWorkspaceId);
    if (targetWs) {
      setActiveBranch(targetWs.default_branch);
    }
  };

  const handleChangeBranch = async (nextBranch: string) => {
    setActiveBranch(nextBranch);
    if (activeSessionId) {
      try {
        const updated = await client.patchSession(activeSessionId, {
          branch: nextBranch,
        });
        setSessions((prev) =>
          prev.map((s) => (s.session_id === activeSessionId ? updated : s))
        );
        logActivity("PATCH", `/sessions/${activeSessionId}`, `branch=${nextBranch}`);
      } catch {
        // Preserve local branch selection
      }
    }
  };

  const handleModeChange = async (nextMode: SovereignMode) => {
    setMode(nextMode);
    trackSkill(nextMode === "plan" ? "Plan" : "Ask");
    if (activeSessionId) {
      try {
        const updated = await client.patchSession(activeSessionId, {
          mode: nextMode,
        });
        setSessions((prev) =>
          prev.map((s) => (s.session_id === activeSessionId ? updated : s))
        );
      } catch {
        // Preserve local selection
      }
    }
  };

  const handleModelChange = async (nextModelId: string) => {
    setModelId(nextModelId);
    if (activeSessionId) {
      try {
        const updated = await client.patchSession(activeSessionId, {
          model_id: nextModelId,
        });
        setSessions((prev) =>
          prev.map((s) => (s.session_id === activeSessionId ? updated : s))
        );
      } catch {
        // Preserve local selection
      }
    }
  };

  /**
   * STOP / CANCEL REQUIREMENT:
   * Calls POST /runs/${activeRunId || clientRunId}/cancel AND aborts AbortController immediately.
   */
  const handleStop = useCallback(() => {
    const active = activeRunRef.current;
    if (!active) return;

    active.cancelled = true;
    const cancelTarget = active.serverRunId || active.clientRunId;

    active.controller.abort();
    setIsRunning(false);

    setMessages((prev) =>
      prev.map((msg) =>
        msg.message_id === active.assistantMessageId && msg.status === "RUNNING"
          ? { ...msg, status: "CANCELLED" }
          : msg
      )
    );

    setBackgroundTasks((prev) =>
      prev.map((t) =>
        t.id === active.clientRunId
          ? { ...t, status: "CANCELLED", progressPct: 100 }
          : t
      )
    );

    if (active.sessionId) {
      setSessions((prev) =>
        prev.map((s) =>
          s.session_id === active.sessionId
            ? { ...s, status: "CANCELLED" }
            : s
        )
      );
    }

    logActivity("POST", `/runs/${cancelTarget}/cancel`, "status=CANCELLED");
    void client.cancelRun(cancelTarget).catch(() => {
      // Best-effort cancel
    });
  }, [client, logActivity]);

  const handleSubmit = async (overridePrompt?: string) => {
    const text = (overridePrompt ?? prompt).trim();
    if (!text || isRunning) return;

    setErrorBanner(null);
    setActiveNav("chat");

    // Extract slash skill invocations for the Skills Used tracker
    const slashMatch = text.match(/\/[\w-]+/);
    if (slashMatch) {
      trackSkill(slashMatch[0]);
    }
    trackSkill(mode === "plan" ? "Plan" : "Ask");

    const clientRunId = crypto.randomUUID();
    const controller = new AbortController();
    const assistantMsgId = `msg-stream-${clientRunId.slice(0, 8)}`;

    activeRunRef.current = {
      clientRunId,
      serverRunId: null,
      sessionId: activeSessionId,
      assistantMessageId: assistantMsgId,
      controller,
      cancelled: false,
    };
    setActiveClientRunId(clientRunId);
    setActiveServerRunId(null);
    setIsRunning(true);
    setPrompt("");

    let sessionId = activeSessionId;
    let sessionWorkId = activeSession?.work_id ?? "WRK-PENDING";

    try {
      if (!sessionId) {
        const created = await client.createSession({
          title: text.slice(0, 52),
          workspace_id: activeWorkspaceId,
          branch: activeBranch,
          mode,
          model_id: modelId,
        });
        sessionId = created.session_id;
        sessionWorkId = created.work_id;
        setActiveSessionId(sessionId);
        if (activeRunRef.current) {
          activeRunRef.current.sessionId = sessionId;
        }
        setSessions((prev) => [created, ...prev]);
        logActivity("POST", "/sessions", `${created.work_id} auto-created`);
      }

      // Register live background task immediately
      setBackgroundTasks((prev) => [
        {
          id: clientRunId,
          workId: sessionWorkId,
          title: text.slice(0, 48),
          status: "RUNNING",
          provider:
            activeModel?.provider === "Auto"
              ? "Auto Quota Saver"
              : activeModel?.provider ?? "Harness",
          progressPct: 20,
        },
        ...prev.slice(0, 7),
      ]);

      const nowIso = new Date().toISOString();
      const userMsg: WorkspaceMessage = {
        message_id: `msg-user-${clientRunId.slice(0, 8)}`,
        session_id: sessionId,
        run_id: null,
        role: "user",
        content: text,
        reasoning_trace: null,
        sources: [],
        provider: null,
        model_id: null,
        latency_ms: null,
        tokens_out: null,
        status: "DONE",
        created_at_utc: nowIso,
      };

      const placeholderAssistant: WorkspaceMessage = {
        message_id: assistantMsgId,
        session_id: sessionId,
        run_id: clientRunId,
        role: "assistant",
        content: "",
        reasoning_trace: thinkingBudget === "off" ? null : "",
        sources: [],
        provider:
          activeModel?.provider === "Auto"
            ? "Routing…"
            : activeModel?.provider ?? "Harness",
        model_id: modelId,
        latency_ms: null,
        tokens_out: null,
        status: activeRunRef.current?.cancelled ? "CANCELLED" : "RUNNING",
        created_at_utc: nowIso,
      };

      setMessages((prev) => [...prev, userMsg, placeholderAssistant]);

      if (activeRunRef.current?.cancelled || controller.signal.aborted) {
        setIsRunning(false);
        return;
      }

      const request: RunRequest = {
        client_run_id: clientRunId,
        session_id: sessionId,
        prompt: text,
        mode,
        model_id: modelId,
        thinking_budget: thinkingBudget,
        focus_mode: focusMode,
        workspace_id: activeWorkspaceId,
        branch: activeBranch,
      };

      logActivity(
        "POST",
        `/sessions/${sessionId}/runs`,
        `client_run_id=${clientRunId.slice(0, 8)} · ${mode}`
      );

      const handleEvent = (event: HarnessEvent) => {
        switch (event.type) {
          case "run_started": {
            if (activeRunRef.current) {
              activeRunRef.current.serverRunId = event.run_id;
            }
            setActiveServerRunId(event.run_id);
            setMessages((prev) =>
              prev.map((m) =>
                m.message_id === assistantMsgId
                  ? {
                      ...m,
                      run_id: event.run_id,
                      provider: event.provider,
                      model_id: event.model_id,
                    }
                  : m
              )
            );
            setBackgroundTasks((prev) =>
              prev.map((t) =>
                t.id === clientRunId
                  ? {
                      ...t,
                      workId: event.work_id,
                      provider: event.provider,
                      progressPct: 45,
                    }
                  : t
              )
            );
            logActivity(
              "SSE",
              "run_started",
              `${event.run_id} · ${event.provider} (${event.model_id})`
            );
            break;
          }

          case "reasoning_delta": {
            setMessages((prev) =>
              prev.map((m) =>
                m.message_id === assistantMsgId
                  ? {
                      ...m,
                      reasoning_trace: (m.reasoning_trace ?? "") + event.delta,
                    }
                  : m
              )
            );
            break;
          }

          case "message_delta": {
            setMessages((prev) =>
              prev.map((m) =>
                m.message_id === assistantMsgId
                  ? { ...m, content: m.content + event.delta }
                  : m
              )
            );
            setBackgroundTasks((prev) =>
              prev.map((t) =>
                t.id === clientRunId
                  ? { ...t, progressPct: Math.min(92, t.progressPct + 6) }
                  : t
              )
            );
            break;
          }

          case "source_chips": {
            setMessages((prev) =>
              prev.map((m) =>
                m.message_id === assistantMsgId
                  ? { ...m, sources: event.sources }
                  : m
              )
            );
            break;
          }

          case "quota_update": {
            setQuotaStatus((prev) =>
              prev.map((q) =>
                q.provider === event.provider
                  ? {
                      ...q,
                      remaining_pct: event.remaining_pct,
                      status:
                        event.remaining_pct <= 15
                          ? "DEGRADED"
                          : event.remaining_pct <= 5
                          ? "EXHAUSTED"
                          : "HEALTHY",
                    }
                  : q
              )
            );
            if (event.failover_from) {
              const targetRunId =
                activeRunRef.current?.serverRunId || clientRunId;
              setFailoverByRunId((prev) => ({
                ...prev,
                [targetRunId]: {
                  from: event.failover_from!,
                  to: event.provider,
                },
              }));
              trackSkill("Quota Failover");
              logActivity(
                "SSE",
                "quota_update",
                `failover ${event.failover_from} -> ${event.provider} (${event.remaining_pct}%)`
              );
            }
            break;
          }

          case "run_completed": {
            setMessages((prev) =>
              prev.map((m) =>
                m.message_id === assistantMsgId
                  ? {
                      ...m,
                      run_id: event.run_id,
                      status: event.status,
                      latency_ms: event.latency_ms,
                      tokens_out: event.tokens_out,
                      content:
                        event.error && !m.content
                          ? `Harness error: ${event.error}`
                          : m.content,
                    }
                  : m
              )
            );
            setBackgroundTasks((prev) =>
              prev.map((t) =>
                t.id === clientRunId
                  ? { ...t, status: event.status, progressPct: 100 }
                  : t
              )
            );
            setSessions((prev) =>
              prev.map((s) =>
                s.session_id === sessionId
                  ? {
                      ...s,
                      status:
                        event.status === "DONE"
                          ? "DONE"
                          : event.status === "CANCELLED"
                          ? "CANCELLED"
                          : "BLOCKED",
                      updated_at_utc: new Date().toISOString(),
                    }
                  : s
              )
            );
            logActivity(
              "SSE",
              "run_completed",
              `${event.status} · ${event.latency_ms}ms · ${event.tokens_out} tok`
            );
            break;
          }
        }
      };

      await client.startRun(sessionId, request, handleEvent, controller.signal);
      await refreshSessions();
    } catch (err) {
      const isAbort =
        err instanceof DOMException && err.name === "AbortError";
      if (!isAbort && !activeRunRef.current?.cancelled) {
        const messageText =
          err instanceof Error ? err.message : "Stream execution error.";
        setErrorBanner(messageText);
        setMessages((prev) =>
          prev.map((m) =>
            m.message_id === assistantMsgId
              ? { ...m, status: "ERROR", content: m.content || messageText }
              : m
          )
        );
      }
    } finally {
      if (activeRunRef.current?.clientRunId === clientRunId) {
        activeRunRef.current = null;
      }
      setIsRunning(false);
    }
  };

  // Action Pills + Inline Sovereign Approval Gate below assistant responses
  const handleMessageAction = (
    message: WorkspaceMessage,
    action: MessageActionKind,
    comment?: string
  ) => {
    const trimmedComment = comment?.trim();
    if (action === "ACCEPT") {
      setDecisionByMessageId((prev) => ({
        ...prev,
        [message.message_id]: "ACCEPTED",
      }));
      if (trimmedComment) {
        setGateCommentByMessageId((prev) => ({
          ...prev,
          [message.message_id]: trimmedComment,
        }));
      }
      logActivity(
        "GATE",
        `approval/${message.message_id.slice(0, 8)}`,
        trimmedComment ? `ACCEPTED (${trimmedComment})` : "ACCEPTED"
      );
      return;
    }

    if (action === "REJECT") {
      setDecisionByMessageId((prev) => ({
        ...prev,
        [message.message_id]: "REJECTED",
      }));
      if (trimmedComment) {
        setGateCommentByMessageId((prev) => ({
          ...prev,
          [message.message_id]: trimmedComment,
        }));
      }
      logActivity(
        "GATE",
        `approval/${message.message_id.slice(0, 8)}`,
        trimmedComment ? `REJECTED (${trimmedComment})` : "REJECTED"
      );
      return;
    }

    if (action === "REVIEW") {
      handleOpenChanges();
      trackSkill("Diff Review");
      return;
    }

    const stepCommandMap: Record<"RUN_A1" | "RUN_A2" | "RUN_ALL", string> = {
      RUN_A1: "RUN A1: Execute step 1 (Contract Verification) and report verification output.",
      RUN_A2: "RUN A2: Execute step 2 (Execution Guardrails & SSE cancel checks) and summarize.",
      RUN_ALL: "RUN ALL: Execute full plan sequence (A1 -> A2 -> Verification Gate) and update Work ID ledger.",
    };
    trackSkill(action.replace("_", " "));
    void handleSubmit(stepCommandMap[action]);
  };

  const handleInsertBotMention = (handle: string) => {
    setActiveNav("chat");
    setPrompt((prev) => {
      const spacer = prev.length > 0 && !prev.endsWith(" ") ? " " : "";
      return `${prev}${spacer}${handle} `;
    });
  };

  const handleCycleIssueStatus = (issueId: string) => {
    const cycleOrder: IssueStatus[] = [
      "Backlog",
      "In Progress",
      "In Review",
      "Done",
    ];
    setIssues((prev) =>
      prev.map((iss) => {
        if (iss.id !== issueId) return iss;
        const nextIdx = (cycleOrder.indexOf(iss.status) + 1) % cycleOrder.length;
        return { ...iss, status: cycleOrder[nextIdx] };
      })
    );
  };

  const handleOpenIssueInChat = (issue: WorkspaceIssue) => {
    setActiveWorkspaceId(issue.projectId);
    setActiveNav("chat");
    setPrompt(
      `Work on ${issue.key} (${issue.workId}): ${issue.title}. Review handoff notes and prepare next action.`
    );
    logActivity("PLAN", issue.key, `Opened in chat (${issue.status})`);
  };

  const handleAddSpaceRule = (spaceId: string, rule: string) => {
    setSpaces((prev) =>
      prev.map((sp) =>
        sp.id === spaceId ? { ...sp, rules: [...sp.rules, rule] } : sp
      )
    );
    logActivity("SPACE", spaceId, `Added guardrail rule`);
  };

  const handleAskInSpace = (space: KnowledgeSpace) => {
    setActiveWorkspaceId(space.projectId);
    setActiveNav("chat");
    setMobileSubView(null);
    setMobileTab("chat");
    const firstDoc = space.pinnedDocs[0]?.path;
    setPrompt(
      `Using Space "${space.name}"${firstDoc ? ` (@${firstDoc})` : ""}: `
    );
    trackSkill(`Space: ${space.name.split(" ")[0]}`);
  };

  const handleApproveAlert = (alertId: string) => {
    setWatchlistAlerts((prev) =>
      prev.map((a) => (a.id === alertId ? { ...a, status: "APPROVED" } : a))
    );
    logActivity("WATCH", alertId, "Approved 24/7 Watchlist action");
  };

  const handleDismissAlert = (alertId: string) => {
    setWatchlistAlerts((prev) =>
      prev.map((a) => (a.id === alertId ? { ...a, status: "DISMISSED" } : a))
    );
  };

  const handleAskAiToEditArtifact = (
    selectedText: string,
    instruction: string
  ) => {
    setActiveNav("chat");
    setMobileSubView(null);
    setMobileTab("chat");
    setPrompt(
      `Edit artifact selection "${selectedText.slice(0, 90)}": ${instruction}`
    );
    trackSkill("Artifact Edit");
    logActivity("UI", "artifact_edit", instruction);
  };

  const handlePickDesignElement = (selector: string, label: string) => {
    setActiveNav("chat");
    setMobileSubView(null);
    setMobileTab("chat");
    setPrompt(`Inspect & refine \`${selector}\` (${label}): `);
    trackSkill("Design Mode");
    logActivity("UI", "design_picker", selector);
  };

  const handleSelectCommandPaletteItem = (item: CommandPaletteItem) => {
    const [kind, targetId] = item.actionKey.split(":");
    if (kind === "session") {
      const target = sessions.find((s) => s.session_id === targetId);
      if (target) {
        setMobileSubView(null);
        setMobileTab("chat");
        void handleSelectSession(target);
      }
      return;
    }
    if (kind === "issue") {
      setActiveNav("plan");
      setMobileSubView("plan");
      return;
    }
    if (kind === "space") {
      setActiveNav("spaces");
      setMobileSubView("spaces");
      return;
    }
    if (kind === "recipe") {
      setActiveNav("automations");
      setMobileSubView("automations");
      return;
    }
    if (kind === "settings") {
      setSettingsInitialSection((targetId as SettingsSectionId) ?? "harness");
      setSettingsOpen(true);
    }
  };

  // Uploads handler shared between Composer Paperclip and Right Inspector Uploads
  const handleUploadFiles = (fileList: FileList) => {
    const incoming: SessionUploadItem[] = Array.from(fileList).map((file) => ({
      id: `upl-${crypto.randomUUID().slice(0, 8)}`,
      name: file.name,
      sizeBytes: file.size,
      mimeType: file.type || "application/octet-stream",
      previewUrl: file.type.startsWith("image/")
        ? URL.createObjectURL(file)
        : undefined,
    }));
    setUploads((prev) => [...incoming, ...prev]);
    logActivity("UI", "upload", `Attached ${incoming.map((i) => i.name).join(", ")}`);
  };

  const handleRemoveUpload = (id: string) => {
    setUploads((prev) => {
      const found = prev.find((u) => u.id === id);
      if (found?.previewUrl) {
        URL.revokeObjectURL(found.previewUrl);
      }
      return prev.filter((u) => u.id !== id);
    });
  };

  const handleInsertFileMention = (filePath: string) => {
    setActiveNav("chat");
    setMobileSubView(null);
    setMobileTab("chat");
    setPrompt((prev) => {
      const spacer = prev.length > 0 && !prev.endsWith(" ") ? " " : "";
      return `${prev}${spacer}@${filePath} `;
    });
  };

  const handleToggleRecipe = (id: string) => {
    setRecipes((prev) =>
      prev.map((r) => (r.id === id ? { ...r, enabled: !r.enabled } : r))
    );
  };

  const handleRunRecipe = (recipe: AutomationRecipe) => {
    trackSkill(`Recipe: ${recipe.name.split(" ")[0]}`);
    setActiveNav("chat");
    setMobileSubView(null);
    setMobileTab("chat");
    void handleSubmit(recipe.prompt);
  };

  const handleTogglePlugin = (id: string) => {
    setPlugins((prev) =>
      prev.map((p) => (p.id === id ? { ...p, connected: !p.connected } : p))
    );
  };

  const handleUpdateWorkspaceBranch = (workspaceId: string, branch: string) => {
    setWorkspaces((prev) =>
      prev.map((ws) =>
        ws.workspace_id === workspaceId ? { ...ws, default_branch: branch } : ws
      )
    );
    if (workspaceId === activeWorkspaceId) {
      setActiveBranch(branch);
    }
    logActivity("CONFIG", `/workspaces/${workspaceId}`, `default_branch=${branch}`);
  };

  const handleApplySettings = ({
    mode: nextMode,
    rawBaseUrl: nextRawBaseUrl,
    preferences: nextPreferences,
  }: {
    mode: HarnessMode;
    rawBaseUrl: string;
    preferences: WorkspacePreferences;
  }) => {
    const harnessChanged =
      nextMode !== harnessMode || nextRawBaseUrl.trim() !== rawBaseUrl.trim();

    if (nextPreferences.defaultMode !== preferences.defaultMode) {
      setMode(nextPreferences.defaultMode);
    }
    if (
      nextPreferences.defaultThinkingBudget !==
      preferences.defaultThinkingBudget
    ) {
      setThinkingBudget(nextPreferences.defaultThinkingBudget);
    }

    setPreferences(nextPreferences);
    applyAppearanceToDocument(
      nextPreferences.theme,
      nextPreferences.compactDensity
    );

    if (harnessChanged) {
      setHarnessMode(nextMode);
      setRawBaseUrl(nextRawBaseUrl);
      setActiveSessionId(null);
      setMessages([]);
      logActivity(
        "CONFIG",
        resolveHarnessBaseUrl(nextRawBaseUrl),
        `Switched to ${nextMode.toUpperCase()} mode`
      );
    } else {
      logActivity(
        "CONFIG",
        "/settings",
        `Updated preferences (${nextPreferences.theme}, compact=${String(
          nextPreferences.compactDensity
        )})`
      );
    }
  };

  const connectedPluginsCount = plugins.filter((p) => p.connected).length;

  const mobileHeaderTitle = (() => {
    if (mobileSubView === "cockpit") return "RON-SHO Cockpit";
    if (mobileSubView === "plan") return "Plan & Issues";
    if (mobileSubView === "spaces") return "Knowledge Spaces";
    if (mobileSubView === "automations") return "Automations";
    if (mobileSubView === "plugins") return "Plugins (MCP)";
    if (mobileTab === "home") return "RON-SHO";
    if (mobileTab === "review") return "Review";
    if (mobileTab === "hub") return "Hub";
    if (activeSession) return activeSession.title;
    return chatMode === "room" ? "Bot Room" : "New session";
  })();

  const mobileCanGoBack =
    mobileSubView !== null || (mobileTab === "chat" && activeSession !== null);

  const handleMobileBack = () => {
    if (mobileSubView !== null) {
      setMobileSubView(null);
      return;
    }
    setMobileTab("home");
  };

  const renderSectionView = (section: PrimaryNavView) => {
    if (section === "plan") {
      return (
        <PlanIssuesView
          issues={issues}
          onCycleIssueStatus={handleCycleIssueStatus}
          onOpenIssueInChat={(issue) => {
            setMobileSubView(null);
            setMobileTab("chat");
            handleOpenIssueInChat(issue);
          }}
        />
      );
    }
    if (section === "spaces") {
      return (
        <SpacesView
          spaces={spaces}
          onAddSpaceRule={handleAddSpaceRule}
          onAskInSpace={handleAskInSpace}
          onInsertFileMention={handleInsertFileMention}
        />
      );
    }
    if (section === "automations") {
      return (
        <AutomationsView
          recipes={recipes}
          alerts={watchlistAlerts}
          onToggleRecipe={handleToggleRecipe}
          onRunRecipe={handleRunRecipe}
          onApproveAlert={handleApproveAlert}
          onDismissAlert={handleDismissAlert}
        />
      );
    }
    if (section === "plugins") {
      return (
        <PluginsView
          plugins={plugins}
          onTogglePlugin={handleTogglePlugin}
        />
      );
    }
    return (
      <CockpitOverview
        activeEpoch={activeEpoch}
        harnessMode={harnessMode}
        workspaces={workspaces}
        sessions={sessions}
        quotaStatus={quotaStatus}
        onOpenSession={(session) => {
          setMobileSubView(null);
          setMobileTab("chat");
          void handleSelectSession(session);
        }}
        onNewSession={() => {
          setMobileSubView(null);
          setMobileTab("chat");
          void handleNewSession();
        }}
      />
    );
  };

  const renderChatSurface = () => (
    <>
      <MessageList
        messages={messages}
        chatMode={chatMode}
        onChatModeChange={setChatMode}
        onInsertBotMention={handleInsertBotMention}
        activeSession={activeSession}
        activeWorkspace={activeWorkspace}
        activeBranch={activeBranch}
        activeMode={mode}
        activeModel={activeModel}
        activeEpoch={activeEpoch}
        failoverByRunId={failoverByRunId}
        decisionByMessageId={decisionByMessageId}
        gateCommentByMessageId={gateCommentByMessageId}
        bookmarkedMessageIds={bookmarkedMessageIds}
        isRunning={isRunning}
        onSelectStarterPrompt={(starter) => {
          void handleSubmit(starter);
        }}
        onToggleMessageBookmark={handleToggleMessageBookmark}
        onSelectSourceChip={handleSelectSourceChip}
        onMessageAction={handleMessageAction}
        onOpenMobileContextSheet={() => setMobileContextSheetOpen(true)}
      />

      {/* Unified Command Composer with @bot mentions, Paperclip Upload, Voice Mic, & /compact */}
      <CommandComposer
        prompt={prompt}
        onPromptChange={setPrompt}
        chatMode={chatMode}
        mode={mode}
        onModeChange={(next) => void handleModeChange(next)}
        modelId={modelId}
        onModelChange={(next) => void handleModelChange(next)}
        thinkingBudget={thinkingBudget}
        onThinkingBudgetChange={setThinkingBudget}
        focusMode={focusMode}
        onFocusModeChange={setFocusMode}
        models={models}
        quotaStatus={quotaStatus}
        workspaceFiles={activeWorkspace?.files ?? []}
        uploads={uploads}
        fileInputRef={fileInputRef}
        onUploadFiles={handleUploadFiles}
        onRemoveUpload={handleRemoveUpload}
        isRunning={isRunning}
        activeBranch={activeBranch}
        sessionTelemetry={sessionTelemetry}
        compactedRecently={compactedRecently}
        onCompactContext={handleCompactContext}
        onSubmit={() => void handleSubmit()}
        onStop={handleStop}
        onOpenMobileContextSheet={() => setMobileContextSheetOpen(true)}
      />
    </>
  );

  return (
    <div className="h-dvh w-full bg-[#080A09] text-[#F3EEDF] flex overflow-hidden">
      {/* COLUMN 1: Left 3-Tier Sovereign Sidebar */}
      <Sidebar
        desktopOpen={desktopSidebarOpen}
        mobileOpen={mobileSidebarOpen}
        onCloseMobile={() => setMobileSidebarOpen(false)}
        activeNav={activeNav}
        onSelectNav={setActiveNav}
        chatMode={chatMode}
        sessions={sessions}
        activeSessionId={activeSessionId}
        workspaces={workspaces}
        searchQuery={searchQuery}
        loading={sessionsLoading}
        pendingAlertsCount={pendingAlertsCount}
        onSearchChange={setSearchQuery}
        onNewSession={() => void handleNewSession()}
        onOpenCommandPalette={() => setCommandPaletteOpen(true)}
        onSelectSession={(session) => void handleSelectSession(session)}
        onRenameSession={handleRenameSession}
        onToggleBookmark={handleToggleBookmark}
        onOpenSettings={() => {
          setSettingsInitialSection("harness");
          setSettingsOpen(true);
        }}
        onClearSearch={() => setSearchQuery("")}
      />

      {/* COLUMN 2: Center Unobstructed Main Area */}
      <div className="flex-1 min-w-0 h-full flex flex-col bg-[#080A09]">
        {/* Top Slim Bar (Desktop Sovereign Header + Slim Native Mobile Header) */}
        <TopBar
          harnessMode={harnessMode}
          resolvedBaseUrl={resolvedBaseUrl}
          workspaces={workspaces}
          activeWorkspaceId={activeWorkspaceId}
          activeBranch={activeBranch}
          sidebarOpen={isDesktopViewport ? desktopSidebarOpen : mobileSidebarOpen}
          inspectorOpen={
            isDesktopViewport ? desktopInspectorOpen : mobileInspectorOpen
          }
          diffTotals={diffTotals}
          changesTabActive={inspectorTab === "changes"}
          mobileTitle={mobileHeaderTitle}
          mobileCanGoBack={mobileCanGoBack}
          onMobileBack={handleMobileBack}
          onMobileOpenSettings={() => {
            setSettingsInitialSection("harness");
            setSettingsOpen(true);
          }}
          onToggleSidebar={() => {
            if (!isDesktopViewport) {
              setMobileSidebarOpen((prev) => !prev);
            } else {
              setDesktopSidebarOpen((prev) => !prev);
            }
          }}
          onToggleInspector={() => {
            if (!isDesktopViewport) {
              setMobileInspectorOpen((prev) => !prev);
            } else {
              setDesktopInspectorOpen((prev) => !prev);
            }
          }}
          onOpenChanges={handleOpenChanges}
          onChangeWorkspace={handleChangeWorkspace}
          onChangeBranch={(branch) => void handleChangeBranch(branch)}
        />

        {/* Inline Error Banner */}
        {errorBanner && (
          <div
            role="alert"
            className="mx-4 mt-2.5 rounded-lg border border-[#7F1D1D] bg-[#220E0E] px-3.5 py-2 flex items-center justify-between gap-3 text-xs text-[#FCA5A5]"
          >
            <span className="inline-flex items-center gap-2 min-w-0">
              <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="truncate">{errorBanner}</span>
            </span>
            <button
              type="button"
              onClick={() => setErrorBanner(null)}
              aria-label="Dismiss error"
              className="h-6 w-6 inline-flex items-center justify-center rounded hover:bg-[#3A1616] shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Active Center View */}
        <main className="flex-1 min-h-0 flex flex-col">
          {!isDesktopViewport ? (
            mobileSubView ? (
              renderSectionView(mobileSubView)
            ) : mobileTab === "home" ? (
              <MobileHomeView
                sessions={sessions}
                workspaces={workspaces}
                activeWorkspaceId={activeWorkspaceId}
                activeBranch={activeBranch}
                pendingAlertsCount={pendingAlertsCount}
                onNewSession={() => {
                  setMobileSubView(null);
                  setMobileTab("chat");
                  void handleNewSession();
                }}
                onSelectSession={(session) => {
                  setMobileSubView(null);
                  setMobileTab("chat");
                  void handleSelectSession(session);
                }}
                onOpenBotRoom={() => {
                  setChatMode("room");
                  setMobileSubView(null);
                  setMobileTab("chat");
                }}
                onOpenWorkspaceSection={(section) => {
                  setMobileSubView(section);
                }}
                onOpenSettings={() => {
                  setSettingsInitialSection("harness");
                  setSettingsOpen(true);
                }}
              />
            ) : mobileTab === "review" ? (
              <MobileReviewView
                workspaceName={activeWorkspace?.name ?? "RONSHO-AIOS"}
                activeBranch={activeBranch}
                modifiedFiles={activeModifiedFiles}
                sessionSources={sessionSources}
                highlightedSourceTitle={highlightedSourceTitle}
                activityLog={activityLog}
                onInsertFileMention={handleInsertFileMention}
                onAskAiToEditArtifact={handleAskAiToEditArtifact}
              />
            ) : mobileTab === "hub" ? (
              <MobileHubView
                harnessMode={harnessMode}
                resolvedBaseUrl={resolvedBaseUrl}
                activeEpoch={activeEpoch}
                pendingAlertsCount={pendingAlertsCount}
                connectedPluginsCount={connectedPluginsCount}
                totalPluginsCount={plugins.length}
                onOpenSection={(section) => setMobileSubView(section)}
                onOpenSettings={() => {
                  setSettingsInitialSection("harness");
                  setSettingsOpen(true);
                }}
                onOpenCommandPalette={() => setCommandPaletteOpen(true)}
              />
            ) : (
              renderChatSurface()
            )
          ) : activeNav === "chat" ? (
            renderChatSurface()
          ) : (
            renderSectionView(activeNav)
          )}
        </main>

        {/* Native 4-Tab Mobile Bottom Bar (< lg only) */}
        <MobileBottomNav
          activeTab={mobileTab}
          changedFilesCount={diffTotals.fileCount}
          pendingAlertsCount={pendingAlertsCount}
          onSelectTab={(tab) => {
            setMobileSubView(null);
            setMobileTab(tab);
          }}
        />
      </div>

      {/* COLUMN 3: Collapsible Tabbed Right Inspector Panel (Inspector, Changes, Artifact, Sources, Terminal, Work & Memory, Browser) */}
      <RightInspector
        desktopOpen={desktopInspectorOpen}
        mobileOpen={mobileInspectorOpen}
        onCloseMobile={() => setMobileInspectorOpen(false)}
        activeTab={inspectorTab}
        onSelectTab={setInspectorTab}
        activeSession={activeSession}
        activeWorkspace={activeWorkspace}
        activeEpoch={activeEpoch}
        activeClientRunId={activeClientRunId}
        activeServerRunId={activeServerRunId}
        quotaStatus={quotaStatus}
        harnessMode={harnessMode}
        resolvedBaseUrl={resolvedBaseUrl}
        activityLog={activityLog}
        backgroundTasks={backgroundTasks}
        uploads={uploads}
        skillsUsed={skillsUsed}
        plugins={plugins}
        sessionSources={sessionSources}
        highlightedSourceTitle={highlightedSourceTitle}
        onTogglePlugin={handleTogglePlugin}
        onInsertFileMention={handleInsertFileMention}
        onRemoveUpload={handleRemoveUpload}
        onTriggerUploadPicker={() => fileInputRef.current?.click()}
        onAskAiToEditArtifact={handleAskAiToEditArtifact}
        onPickDesignElement={handlePickDesignElement}
      />

      {/* Native Mobile Bottom Sheet: Run on, Branch, Room, Thinking, Focus & Context */}
      <MobileBottomSheet
        open={mobileContextSheetOpen}
        title="Run on & Context"
        subtitle="Workspace target, git branch, reasoning & token budget"
        onClose={() => setMobileContextSheetOpen(false)}
      >
        <div className="space-y-5">
          {/* 1. Workspace Target (Run on) */}
          <div className="space-y-2">
            <div className="text-[11px] font-mono uppercase tracking-wider text-[#82877D] px-0.5">
              Run on workspace
            </div>
            <div className="rounded-2xl border border-[#252824] bg-[#161917] divide-y divide-[#222522] overflow-hidden">
              {workspaces.map((ws) => {
                const selected = ws.workspace_id === activeWorkspaceId;
                return (
                  <button
                    key={ws.workspace_id}
                    type="button"
                    onClick={() => handleChangeWorkspace(ws.workspace_id)}
                    className={`w-full px-3.5 py-3 text-left flex items-center justify-between gap-3 transition-colors ${
                      selected ? "bg-[#1D211E]" : "active:bg-[#1A1C1A]"
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <FolderGit2
                        className={`w-4 h-4 shrink-0 ${
                          selected ? "text-[#FF790F]" : "text-[#82877D]"
                        }`}
                        aria-hidden="true"
                      />
                      <div className="min-w-0">
                        <div className="text-[13px] font-medium text-[#F3EEDF] truncate">
                          {ws.name}
                        </div>
                        <div className="text-[11px] font-mono text-[#82877D] truncate">
                          {ws.repo_path}
                        </div>
                      </div>
                    </div>
                    {selected && (
                      <Check className="w-4 h-4 text-[#FF790F] shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2. Git Branch */}
          {activeWorkspace && activeWorkspace.branches.length > 0 && (
            <div className="space-y-2">
              <div className="text-[11px] font-mono uppercase tracking-wider text-[#82877D] px-0.5 inline-flex items-center gap-1.5">
                <GitBranch className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Git branch</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {activeWorkspace.branches.map((branch) => {
                  const selected = branch === activeBranch;
                  return (
                    <button
                      key={branch}
                      type="button"
                      onClick={() => void handleChangeBranch(branch)}
                      className={`h-8 px-3 rounded-xl border text-xs font-mono transition-colors ${
                        selected
                          ? "bg-[#24160B] border-[#FF790F]/60 text-[#FF790F]"
                          : "bg-[#161917] border-[#252824] text-[#A8ACA3]"
                      }`}
                    >
                      {branch}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* 3. Conversation Mode: 1-on-1 vs Bot Room */}
          <div className="space-y-2">
            <div className="text-[11px] font-mono uppercase tracking-wider text-[#82877D] px-0.5">
              Conversation room
            </div>
            <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#161917] border border-[#252824]">
              <button
                type="button"
                onClick={() => setChatMode("session")}
                className={`h-9 rounded-lg text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors ${
                  chatMode === "session"
                    ? "bg-[#222622] text-[#F3EEDF]"
                    : "text-[#82877D]"
                }`}
              >
                <MessageSquare className="w-3.5 h-3.5" aria-hidden="true" />
                <span>1-on-1 Session</span>
              </button>
              <button
                type="button"
                onClick={() => setChatMode("room")}
                className={`h-9 rounded-lg text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors ${
                  chatMode === "room"
                    ? "bg-[#24160B] text-[#FF790F]"
                    : "text-[#82877D]"
                }`}
              >
                <Users className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Bot Room</span>
              </button>
            </div>
          </div>

          {/* 4. Thinking Budget & Focus Mode */}
          <div className="grid grid-cols-1 gap-4">
            <div className="space-y-2">
              <div className="text-[11px] font-mono uppercase tracking-wider text-[#82877D] px-0.5 inline-flex items-center gap-1.5">
                <Brain className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Thinking budget</span>
              </div>
              <div className="grid grid-cols-4 gap-1.5 p-1 rounded-xl bg-[#161917] border border-[#252824]">
                {(
                  [
                    { id: "off", label: "Off" },
                    { id: "low", label: "Low" },
                    { id: "medium", label: "Med" },
                    { id: "high", label: "High" },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setThinkingBudget(opt.id)}
                    className={`h-8 rounded-lg text-xs font-medium transition-colors ${
                      thinkingBudget === opt.id
                        ? "bg-[#222622] text-[#F3EEDF]"
                        : "text-[#82877D]"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-[11px] font-mono uppercase tracking-wider text-[#82877D] px-0.5 inline-flex items-center gap-1.5">
                <Compass className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Focus source</span>
              </div>
              <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-[#161917] border border-[#252824]">
                {(
                  [
                    { id: "internal", label: "Internal" },
                    { id: "web", label: "Web" },
                    { id: "hybrid", label: "Hybrid" },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setFocusMode(opt.id)}
                    className={`h-8 rounded-lg text-xs font-medium transition-colors ${
                      focusMode === opt.id
                        ? "bg-[#164E3F]/50 text-[#87C9AB]"
                        : "text-[#82877D]"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* 5. Session Cost, Context Window & /compact */}
          <div className="rounded-2xl border border-[#252824] bg-[#161917] p-3.5 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-xs font-mono">
                <span className="text-[#87C9AB] font-semibold">
                  {sessionTelemetry.costDisplay}
                </span>
                <span className="text-[#30332E]">·</span>
                <span className="text-[#F3EEDF] tabular-nums">
                  {sessionTelemetry.contextPct}% context
                </span>
              </div>
              <div className="mt-0.5 text-[11px] font-mono text-[#82877D] tabular-nums">
                ~{sessionTelemetry.estimatedTokens.toLocaleString()} /{" "}
                {sessionTelemetry.contextLimit.toLocaleString()} tokens
              </div>
            </div>

            <button
              type="button"
              onClick={handleCompactContext}
              className={`h-8 px-3 rounded-xl border text-xs font-mono inline-flex items-center gap-1.5 shrink-0 transition-colors ${
                compactedRecently
                  ? "bg-[#164E3F]/50 border-[#87C9AB]/50 text-[#87C9AB]"
                  : "bg-[#101211] border-[#30332E] text-[#DFDCD0]"
              }`}
            >
              <Minimize2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{compactedRecently ? "Compacted" : "/compact"}</span>
            </button>
          </div>
        </div>
      </MobileBottomSheet>

      {/* 2-Column Split-Pane Settings Center Modal */}
      <SettingsModal
        open={settingsOpen}
        initialSection={settingsInitialSection}
        onClose={() => setSettingsOpen(false)}
        harnessMode={harnessMode}
        rawBaseUrl={rawBaseUrl}
        quotaStatus={quotaStatus}
        activeEpoch={activeEpoch}
        workspaces={workspaces}
        sessions={sessions}
        plugins={plugins}
        preferences={preferences}
        onTogglePlugin={handleTogglePlugin}
        onUpdateWorkspaceBranch={handleUpdateWorkspaceBranch}
        onPreviewAppearance={applyAppearanceToDocument}
        onApplySettings={handleApplySettings}
      />

      {/* Global Ctrl+K Command Palette Modal */}
      <CommandPaletteModal
        open={commandPaletteOpen}
        onClose={() => setCommandPaletteOpen(false)}
        items={commandPaletteItems}
        onSelectItem={handleSelectCommandPaletteItem}
      />
    </div>
  );
}
