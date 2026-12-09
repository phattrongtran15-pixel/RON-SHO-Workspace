import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AlertCircle, X } from "lucide-react";
import type {
  FocusMode,
  HarnessEvent,
  ModelDescriptor,
  ProviderQuota,
  RunRequest,
  SovereignMode,
  ThinkingBudget,
  WorkspaceDescriptor,
  WorkspaceMessage,
  WorkspaceSession,
} from "./contracts/harness";
import {
  createHarnessClient,
  getHarnessEnvironmentConfig,
} from "./clients/createHarnessClient";
import { TopBar } from "./components/TopBar";
import { Sidebar } from "./components/Sidebar";
import { MessageList, type FailoverNotice } from "./components/MessageList";
import { CommandComposer } from "./components/CommandComposer";
import {
  QuickDock,
  type HarnessActivityEntry,
  type QuickDockTab,
} from "./components/QuickDock";

interface ActiveRunState {
  clientRunId: string;
  serverRunId: string | null;
  sessionId: string | null;
  assistantMessageId: string;
  controller: AbortController;
  cancelled: boolean;
}

function formatClockTime(): string {
  const now = new Date();
  return now.toTimeString().slice(0, 8);
}

export default function App() {
  const envConfig = useMemo(() => getHarnessEnvironmentConfig(), []);
  const client = useMemo(() => createHarnessClient(), []);

  // Layout state (decoupled desktop rail vs mobile overlay drawer)
  const [desktopSidebarOpen, setDesktopSidebarOpen] = useState<boolean>(true);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState<boolean>(false);
  const [quickDockTab, setQuickDockTab] = useState<QuickDockTab | null>(null);

  // Bootstrap state
  const [workspaces, setWorkspaces] = useState<WorkspaceDescriptor[]>([]);
  const [models, setModels] = useState<ModelDescriptor[]>([]);
  const [quotaStatus, setQuotaStatus] = useState<ProviderQuota[]>([]);
  const [activeEpoch, setActiveEpoch] = useState<string>("EPOCH-2026.12-W1A");

  // Sidebar filter & session state
  const [sessions, setSessions] = useState<WorkspaceSession[]>([]);
  const [sessionsLoading, setSessionsLoading] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [savedOnly, setSavedOnly] = useState<boolean>(false);
  const [workspaceFilter, setWorkspaceFilter] = useState<string>("");

  // Active execution context
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [activeWorkspaceId, setActiveWorkspaceId] = useState<string>("ws-ron-sho-core");
  const [activeBranch, setActiveBranch] = useState<string>("wave-1a-mvp");
  const [mode, setMode] = useState<SovereignMode>("ask");
  const [modelId, setModelId] = useState<string>("auto");
  const [thinkingBudget, setThinkingBudget] = useState<ThinkingBudget>("medium");
  const [focusMode, setFocusMode] = useState<FocusMode>("internal");

  // Messages & streaming state
  const [messages, setMessages] = useState<WorkspaceMessage[]>([]);
  const [prompt, setPrompt] = useState<string>("");
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [activeClientRunId, setActiveClientRunId] = useState<string | null>(null);
  const [activeServerRunId, setActiveServerRunId] = useState<string | null>(null);
  const [failoverByRunId, setFailoverByRunId] = useState<
    Record<string, FailoverNotice>
  >({});
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [activityLog, setActivityLog] = useState<HarnessActivityEntry[]>([]);

  const activeRunRef = useRef<ActiveRunState | null>(null);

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

  // Initial bootstrap load
  useEffect(() => {
    let cancelled = false;

    const loadBootstrap = async () => {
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
          `${data.workspaces.length} workspaces · ${data.models.length} models · ${data.active_epoch}`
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

  // Fetch sessions whenever filters change
  const refreshSessions = useCallback(async () => {
    setSessionsLoading(true);
    try {
      const list = await client.listSessions({
        q: searchQuery || undefined,
        saved: savedOnly || undefined,
        workspace_id: workspaceFilter || undefined,
      });
      setSessions(list);
    } catch (err) {
      setErrorBanner(
        err instanceof Error ? err.message : "Failed to load sessions."
      );
    } finally {
      setSessionsLoading(false);
    }
  }, [client, searchQuery, savedOnly, workspaceFilter]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void refreshSessions();
    }, searchQuery ? 120 : 0);
    return () => clearTimeout(timer);
  }, [refreshSessions, searchQuery]);

  // Global Cmd+K / Ctrl+K for New Session
  const handleNewSession = useCallback(async () => {
    setErrorBanner(null);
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

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        void handleNewSession();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleNewSession]);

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

  const handleSelectSession = async (session: WorkspaceSession) => {
    setErrorBanner(null);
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
      setSessions((prev) => {
        const next = prev.map((s) =>
          s.session_id === session.session_id ? updated : s
        );
        return savedOnly ? next.filter((s) => s.saved) : next;
      });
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
        // Keep local branch selection even if patch fails
      }
    }
  };

  const handleModeChange = async (nextMode: SovereignMode) => {
    setMode(nextMode);
    if (activeSessionId) {
      try {
        const updated = await client.patchSession(activeSessionId, {
          mode: nextMode,
        });
        setSessions((prev) =>
          prev.map((s) => (s.session_id === activeSessionId ? updated : s))
        );
      } catch {
        // Keep local selection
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
        // Keep local selection
      }
    }
  };

  /**
   * STOP / CANCEL REQUIREMENT:
   * Immediately invokes POST /runs/${activeRunId || clientRunId}/cancel
   * AND aborts the fetch AbortController even before run_started arrives.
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
      // Best-effort cancel even if transport already closed
    });
  }, [client, logActivity]);

  const handleSubmit = async (overridePrompt?: string) => {
    const text = (overridePrompt ?? prompt).trim();
    if (!text || isRunning) return;

    setErrorBanner(null);

    // 1. Generate client_run_id BEFORE sending POST /sessions/:id/runs
    const clientRunId = crypto.randomUUID();
    const controller = new AbortController();
    const assistantMsgId = `msg-stream-${clientRunId.slice(0, 8)}`;

    // 2. Enable red Stop button IMMEDIATELY on submit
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
        setActiveSessionId(sessionId);
        if (activeRunRef.current) {
          activeRunRef.current.sessionId = sessionId;
        }
        setSessions((prev) => [created, ...prev]);
        logActivity("POST", "/sessions", `${created.work_id} auto-created`);
      }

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
        provider: activeModel?.provider === "Auto" ? "Routing…" : activeModel?.provider ?? "Harness",
        model_id: modelId,
        latency_ms: null,
        tokens_out: null,
        status: activeRunRef.current?.cancelled ? "CANCELLED" : "RUNNING",
        created_at_utc: nowIso,
      };

      setMessages((prev) => [...prev, userMsg, placeholderAssistant]);

      // If user clicked Stop before session creation finished, exit cleanly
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

  const handleInsertFileMention = (filePath: string) => {
    setPrompt((prev) => {
      const spacer = prev.length > 0 && !prev.endsWith(" ") ? " " : "";
      return `${prev}${spacer}@${filePath} `;
    });
  };

  return (
    <div className="h-dvh w-full bg-[#080A09] text-[#F3EEDF] flex overflow-hidden">
      {/* 1. Left Collapsible Sidebar */}
      <Sidebar
        desktopOpen={desktopSidebarOpen}
        mobileOpen={mobileSidebarOpen}
        onCloseMobile={() => setMobileSidebarOpen(false)}
        sessions={sessions}
        activeSessionId={activeSessionId}
        workspaces={workspaces}
        models={models}
        searchQuery={searchQuery}
        savedOnly={savedOnly}
        workspaceFilter={workspaceFilter}
        loading={sessionsLoading}
        onSearchChange={setSearchQuery}
        onToggleSavedOnly={() => setSavedOnly((prev) => !prev)}
        onWorkspaceFilterChange={setWorkspaceFilter}
        onNewSession={() => void handleNewSession()}
        onSelectSession={(session) => void handleSelectSession(session)}
        onRenameSession={handleRenameSession}
        onToggleBookmark={handleToggleBookmark}
        onClearFilters={() => {
          setSearchQuery("");
          setSavedOnly(false);
          setWorkspaceFilter("");
        }}
      />

      {/* 2. Center Main Command Viewport */}
      <div className="flex-1 min-w-0 h-full flex flex-col bg-[#080A09]">
        {/* Top Slim Bar */}
        <TopBar
          harnessMode={envConfig.mode}
          resolvedBaseUrl={envConfig.resolvedBaseUrl}
          workspaces={workspaces}
          activeWorkspaceId={activeWorkspaceId}
          activeBranch={activeBranch}
          sidebarOpen={desktopSidebarOpen || mobileSidebarOpen}
          onToggleSidebar={() => {
            if (typeof window !== "undefined" && window.innerWidth < 1024) {
              setMobileSidebarOpen((prev) => !prev);
            } else {
              setDesktopSidebarOpen((prev) => !prev);
            }
          }}
          onChangeWorkspace={handleChangeWorkspace}
          onChangeBranch={(branch) => void handleChangeBranch(branch)}
        />

        {/* Inline Error Banner (when live endpoint fails) */}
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

        {/* Main Empty State or Chat Stream */}
        <main className="flex-1 min-h-0 flex flex-col">
          <MessageList
            messages={messages}
            activeSession={activeSession}
            activeWorkspace={activeWorkspace}
            activeBranch={activeBranch}
            activeMode={mode}
            activeModel={activeModel}
            activeEpoch={activeEpoch}
            failoverByRunId={failoverByRunId}
            isRunning={isRunning}
            onSelectStarterPrompt={(starter) => {
              void handleSubmit(starter);
            }}
          />

          {/* 3. Unified Command Composer */}
          <CommandComposer
            prompt={prompt}
            onPromptChange={setPrompt}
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
            isRunning={isRunning}
            onSubmit={() => void handleSubmit()}
            onStop={handleStop}
          />
        </main>

        {/* 4. Bottom 4 Quick-Dock Buttons + Drawer */}
        <QuickDock
          activeTab={quickDockTab}
          onSelectTab={setQuickDockTab}
          activeSession={activeSession}
          activeWorkspace={activeWorkspace}
          activeEpoch={activeEpoch}
          activeClientRunId={activeClientRunId}
          activeServerRunId={activeServerRunId}
          quotaStatus={quotaStatus}
          harnessMode={envConfig.mode}
          resolvedBaseUrl={envConfig.resolvedBaseUrl}
          activityLog={activityLog}
          onInsertFileMention={handleInsertFileMention}
        />
      </div>
    </div>
  );
}
