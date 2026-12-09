import React, { useState, useRef, useEffect } from "react";
import {
  Plus,
  Search,
  Star,
  Pencil,
  Check,
  X,
  ChevronDown,
  ChevronRight,
  PanelLeftClose,
  Workflow,
  LayoutDashboard,
  Settings,
  Pin,
  Folder,
  MessageSquare,
  KanbanSquare,
  BookOpen,
  Command,
} from "lucide-react";
import type {
  SessionStatus,
  WorkspaceDescriptor,
  WorkspaceSession,
} from "../contracts/harness";
import { formatRelativeTime } from "../utils/relativeTime";
import { BrandMark } from "./BrandMark";

export type PrimaryNavView =
  | "chat"
  | "plan"
  | "spaces"
  | "automations"
  | "cockpit"
  | "plugins";

interface SidebarProps {
  desktopOpen: boolean;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  activeNav: PrimaryNavView;
  onSelectNav: (nav: PrimaryNavView) => void;
  chatMode: "session" | "room";
  sessions: WorkspaceSession[];
  activeSessionId: string | null;
  workspaces: WorkspaceDescriptor[];
  searchQuery: string;
  loading: boolean;
  pendingAlertsCount: number;
  onSearchChange: (q: string) => void;
  onNewSession: () => void;
  onOpenCommandPalette: () => void;
  onSelectSession: (session: WorkspaceSession) => void;
  onRenameSession: (sessionId: string, title: string) => Promise<void>;
  onToggleBookmark: (session: WorkspaceSession) => Promise<void>;
  onOpenSettings: () => void;
  onClearSearch: () => void;
}

const STATUS_STYLE: Record<SessionStatus, { dot: string; label: string }> = {
  IN_PROCESS: { dot: "bg-[#FF790F]", label: "In process" },
  DONE: { dot: "bg-[#87C9AB]", label: "Done" },
  CANCELLED: { dot: "bg-[#82877D]", label: "Cancelled" },
  BLOCKED: { dot: "bg-[#EF4444]", label: "Blocked" },
};

export const Sidebar: React.FC<SidebarProps> = ({
  desktopOpen,
  mobileOpen,
  onCloseMobile,
  activeNav,
  onSelectNav,
  chatMode,
  sessions,
  activeSessionId,
  workspaces,
  searchQuery,
  loading,
  pendingAlertsCount,
  onSearchChange,
  onNewSession,
  onOpenCommandPalette,
  onSelectSession,
  onRenameSession,
  onToggleBookmark,
  onOpenSettings,
  onClearSearch,
}) => {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftTitle, setDraftTitle] = useState("");
  const [savingRename, setSavingRename] = useState(false);
  const [collapsedWorkspaces, setCollapsedWorkspaces] = useState<
    Record<string, boolean>
  >({});
  const editInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (editingId && editInputRef.current) {
      editInputRef.current.focus();
      editInputRef.current.select();
    }
  }, [editingId]);

  const startEditing = (session: WorkspaceSession) => {
    setEditingId(session.session_id);
    setDraftTitle(session.title);
  };

  const cancelEditing = () => {
    setEditingId(null);
    setDraftTitle("");
  };

  const commitRename = async (sessionId: string) => {
    const trimmed = draftTitle.trim();
    if (!trimmed) {
      cancelEditing();
      return;
    }
    setSavingRename(true);
    try {
      await onRenameSession(sessionId, trimmed);
      setEditingId(null);
    } finally {
      setSavingRename(false);
    }
  };

  const toggleWorkspaceExpand = (workspaceId: string) => {
    setCollapsedWorkspaces((prev) => ({
      ...prev,
      [workspaceId]: !prev[workspaceId],
    }));
  };

  const pinnedSessions = sessions.filter((s) => s.saved);

  const renderSessionRow = (session: WorkspaceSession, keyPrefix: string) => {
    const isActive =
      activeNav === "chat" && session.session_id === activeSessionId;
    const isEditing = editingId === session.session_id;
    const statusMeta = STATUS_STYLE[session.status] ?? STATUS_STYLE.DONE;
    const relTime = formatRelativeTime(session.updated_at_utc);

    return (
      <li
        key={`${keyPrefix}-${session.session_id}`}
        className={`group rounded-lg border transition-colors ${
          isActive
            ? "bg-[#1A1C1A] border-[#3E423B]"
            : "bg-transparent border-transparent hover:bg-[#161816]"
        }`}
      >
        {isEditing ? (
          <div className="p-1.5 flex items-center gap-1">
            <input
              ref={editInputRef}
              type="text"
              value={draftTitle}
              disabled={savingRename}
              onChange={(e) => setDraftTitle(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  void commitRename(session.session_id);
                } else if (e.key === "Escape") {
                  cancelEditing();
                }
              }}
              aria-label={`Edit title for ${session.title}`}
              className="flex-1 min-w-0 h-7 px-2 rounded bg-[#080A09] border border-[#FF790F]/70 text-xs text-[#F3EEDF] focus:outline-none"
            />
            <button
              type="button"
              disabled={savingRename}
              onClick={() => void commitRename(session.session_id)}
              aria-label="Save session title"
              className="h-7 w-7 inline-flex items-center justify-center rounded bg-[#164E3F] text-[#87C9AB] hover:bg-[#1C6350] shrink-0"
            >
              <Check className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={cancelEditing}
              aria-label="Cancel rename"
              className="h-7 w-7 inline-flex items-center justify-center rounded bg-[#080A09] text-[#A8ACA3] hover:text-[#F3EEDF] shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-1 px-2 py-1.5">
            <button
              type="button"
              onClick={() => {
                onSelectSession(session);
                onCloseMobile();
              }}
              onDoubleClick={() => startEditing(session)}
              className="flex-1 min-w-0 text-left focus-visible:outline-2 focus-visible:outline-[#FF790F] rounded"
            >
              <div className="flex items-center gap-1.5">
                <span
                  className={`w-1.5 h-1.5 rounded-full shrink-0 ${statusMeta.dot}`}
                  title={`Status: ${statusMeta.label}`}
                />
                <span className="sr-only">{statusMeta.label}</span>
                <span
                  className={`text-[12.5px] font-medium truncate flex-1 ${
                    isActive ? "text-[#F3EEDF]" : "text-[#D4D1C5]"
                  }`}
                >
                  {session.title}
                </span>
                <span className="text-[10.5px] font-mono tabular-nums text-[#82877D] shrink-0">
                  {relTime}
                </span>
              </div>
              <div className="mt-0.5 pl-3 flex items-center gap-1.5 text-[10.5px] font-mono tabular-nums text-[#82877D] truncate">
                <span className="text-[#A8ACA3] shrink-0">{session.work_id}</span>
                <span aria-hidden="true">·</span>
                <span className="truncate">{session.branch}</span>
              </div>
            </button>

            <div className="flex items-center gap-0.5 shrink-0">
              <button
                type="button"
                onClick={() => startEditing(session)}
                aria-label={`Rename ${session.title}`}
                className="h-6 w-6 inline-flex items-center justify-center rounded text-[#82877D] opacity-0 group-hover:opacity-100 focus:opacity-100 hover:text-[#F3EEDF] hover:bg-[#080A09] transition-opacity"
              >
                <Pencil className="w-3 h-3" />
              </button>
              <button
                type="button"
                onClick={() => void onToggleBookmark(session)}
                aria-pressed={session.saved}
                aria-label={
                  session.saved
                    ? `Unpin ${session.title}`
                    : `Pin ${session.title}`
                }
                className={`h-6 w-6 inline-flex items-center justify-center rounded transition-colors hover:bg-[#080A09] ${
                  session.saved
                    ? "text-[#FF790F]"
                    : "text-[#82877D] opacity-0 group-hover:opacity-100 focus:opacity-100 hover:text-[#F3EEDF]"
                }`}
              >
                <Star
                  className={`w-3 h-3 ${session.saved ? "fill-[#FF790F]" : ""}`}
                />
              </button>
            </div>
          </div>
        )}
      </li>
    );
  };

  const sidebarContent = (
    <aside
      aria-label="Workspace navigation and projects"
      className="h-full w-[264px] bg-[#101211] border-r border-[#30332E] flex flex-col shrink-0"
    >
      {/* Brand header */}
      <div className="h-12 px-3.5 border-b border-[#30332E] flex items-center justify-between gap-2 shrink-0">
        <BrandMark size={24} showWordmark />
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close sidebar"
          className="lg:hidden h-8 w-8 inline-flex items-center justify-center rounded-md text-[#A8ACA3] hover:text-[#F3EEDF] hover:bg-[#1A1C1A] transition-colors"
        >
          <PanelLeftClose className="w-4 h-4" />
        </button>
      </div>

      {/* Tier 1: New Session + Ctrl+K Command Palette + 5 Primary Views */}
      <nav
        aria-label="Primary workspace navigation"
        className="p-2.5 space-y-0.5 border-b border-[#30332E] shrink-0"
      >
        <div className="flex items-center gap-1.5 mb-1.5">
          <button
            type="button"
            onClick={() => {
              onNewSession();
              onCloseMobile();
            }}
            className="flex-1 h-8 px-2.5 rounded-lg bg-[#1A1C1A] hover:bg-[#232623] border border-[#30332E] text-xs font-medium text-[#F3EEDF] inline-flex items-center gap-1.5 transition-colors focus-visible:outline-2 focus-visible:outline-[#FF790F]"
          >
            <Plus className="w-3.5 h-3.5 text-[#FF790F]" aria-hidden="true" />
            <span className="truncate">New Session</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onOpenCommandPalette();
              onCloseMobile();
            }}
            title="Command Palette (Ctrl+K)"
            aria-label="Open Command Palette"
            className="h-8 px-2 rounded-lg bg-[#080A09] hover:bg-[#1A1C1A] border border-[#30332E] text-[10.5px] font-mono text-[#A8ACA3] hover:text-[#F3EEDF] inline-flex items-center gap-1 shrink-0 transition-colors"
          >
            <Command className="w-3 h-3 text-[#82877D]" />
            <span>K</span>
          </button>
        </div>

        {/* 1. Chat & Rooms */}
        <button
          type="button"
          onClick={() => {
            onSelectNav("chat");
            onCloseMobile();
          }}
          aria-current={activeNav === "chat" ? "page" : undefined}
          className={`w-full h-8 px-2.5 rounded-lg text-xs font-medium inline-flex items-center justify-between transition-colors ${
            activeNav === "chat"
              ? "bg-[#1A1C1A] text-[#F3EEDF]"
              : "text-[#A8ACA3] hover:text-[#F3EEDF] hover:bg-[#161816]"
          }`}
        >
          <span className="inline-flex items-center gap-2 whitespace-nowrap">
            <MessageSquare
              className={`w-3.5 h-3.5 ${
                activeNav === "chat" ? "text-[#FF790F]" : "text-[#82877D]"
              }`}
            />
            Chat &amp; Rooms
          </span>
          <span className="text-[10px] font-mono text-[#82877D]">
            {chatMode === "room" ? "Bot Room" : "1:1"}
          </span>
        </button>

        {/* 2. Plan & Issues */}
        <button
          type="button"
          onClick={() => {
            onSelectNav("plan");
            onCloseMobile();
          }}
          aria-current={activeNav === "plan" ? "page" : undefined}
          className={`w-full h-8 px-2.5 rounded-lg text-xs font-medium inline-flex items-center justify-between transition-colors ${
            activeNav === "plan"
              ? "bg-[#1A1C1A] text-[#F3EEDF]"
              : "text-[#A8ACA3] hover:text-[#F3EEDF] hover:bg-[#161816]"
          }`}
        >
          <span className="inline-flex items-center gap-2 whitespace-nowrap">
            <KanbanSquare
              className={`w-3.5 h-3.5 ${
                activeNav === "plan" ? "text-[#FF790F]" : "text-[#82877D]"
              }`}
            />
            Plan &amp; Issues
          </span>
          <span className="text-[10px] font-mono text-[#82877D]">Cycles</span>
        </button>

        {/* 3. Spaces */}
        <button
          type="button"
          onClick={() => {
            onSelectNav("spaces");
            onCloseMobile();
          }}
          aria-current={activeNav === "spaces" ? "page" : undefined}
          className={`w-full h-8 px-2.5 rounded-lg text-xs font-medium inline-flex items-center justify-between transition-colors ${
            activeNav === "spaces"
              ? "bg-[#1A1C1A] text-[#F3EEDF]"
              : "text-[#A8ACA3] hover:text-[#F3EEDF] hover:bg-[#161816]"
          }`}
        >
          <span className="inline-flex items-center gap-2 whitespace-nowrap">
            <BookOpen
              className={`w-3.5 h-3.5 ${
                activeNav === "spaces" ? "text-[#FF790F]" : "text-[#82877D]"
              }`}
            />
            Spaces
          </span>
          <span className="text-[10px] font-mono text-[#82877D]">Docs</span>
        </button>

        {/* 4. Automations */}
        <button
          type="button"
          onClick={() => {
            onSelectNav("automations");
            onCloseMobile();
          }}
          aria-current={activeNav === "automations" ? "page" : undefined}
          className={`w-full h-8 px-2.5 rounded-lg text-xs font-medium inline-flex items-center justify-between transition-colors ${
            activeNav === "automations"
              ? "bg-[#1A1C1A] text-[#F3EEDF]"
              : "text-[#A8ACA3] hover:text-[#F3EEDF] hover:bg-[#161816]"
          }`}
        >
          <span className="inline-flex items-center gap-2 whitespace-nowrap">
            <Workflow
              className={`w-3.5 h-3.5 ${
                activeNav === "automations" ? "text-[#FF790F]" : "text-[#82877D]"
              }`}
            />
            Automations
          </span>
          <span className="text-[10px] font-mono tabular-nums text-[#FF790F]">
            {pendingAlertsCount > 0 ? `${pendingAlertsCount} · 24/7` : "24/7"}
          </span>
        </button>

        {/* 5. RON-SHO Cockpit */}
        <button
          type="button"
          onClick={() => {
            onSelectNav("cockpit");
            onCloseMobile();
          }}
          aria-current={activeNav === "cockpit" ? "page" : undefined}
          className={`w-full h-8 px-2.5 rounded-lg text-xs font-medium inline-flex items-center justify-between transition-colors ${
            activeNav === "cockpit"
              ? "bg-[#1A1C1A] text-[#F3EEDF]"
              : "text-[#A8ACA3] hover:text-[#F3EEDF] hover:bg-[#161816]"
          }`}
        >
          <span className="inline-flex items-center gap-2 whitespace-nowrap">
            <LayoutDashboard
              className={`w-3.5 h-3.5 ${
                activeNav === "cockpit" ? "text-[#FF790F]" : "text-[#82877D]"
              }`}
            />
            RON-SHO Cockpit
          </span>
          <span className="text-[10px] font-mono text-[#82877D]">Fleet</span>
        </button>

        {/* Search input */}
        <div className="pt-1.5 relative">
          <Search
            className="w-3.5 h-3.5 text-[#82877D] absolute left-2.5 top-[15px] pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search sessions..."
            aria-label="Search sessions"
            className="w-full h-7 pl-8 pr-7 rounded-md bg-[#080A09] border border-[#30332E] text-xs text-[#F3EEDF] placeholder:text-[#82877D] focus:outline-none focus:border-[#FF790F]/70 transition-colors"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={onClearSearch}
              aria-label="Clear search"
              className="absolute right-1.5 top-[11px] h-5 w-5 inline-flex items-center justify-center rounded text-[#82877D] hover:text-[#F3EEDF]"
            >
              <X className="w-3 h-3" />
            </button>
          )}
        </div>
      </nav>

      {/* Scrollable Tier 2 (Pinned) + Tier 3 (Collapsible Projects Tree) */}
      <div className="flex-1 overflow-y-auto px-2 py-2.5 space-y-4">
        {loading ? (
          <div className="space-y-1.5 px-1" aria-busy="true">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="h-11 rounded-lg bg-[#1A1C1A]/60 border border-[#30332E]/50 animate-pulse"
              />
            ))}
          </div>
        ) : (
          <>
            <section aria-label="Pinned sessions">
              <div className="px-2 pb-1 flex items-center justify-between text-[11px] text-[#82877D]">
                <span className="inline-flex items-center gap-1.5 font-medium">
                  <Pin className="w-3 h-3 text-[#FF790F]" aria-hidden="true" />
                  Pinned
                </span>
                <span className="font-mono tabular-nums">
                  {pinnedSessions.length}
                </span>
              </div>

              {pinnedSessions.length === 0 ? (
                <p className="px-2 py-1 text-[11px] text-[#82877D]">
                  Star a session to pin it here.
                </p>
              ) : (
                <ul className="space-y-0.5" role="list">
                  {pinnedSessions.map((session) =>
                    renderSessionRow(session, "pinned")
                  )}
                </ul>
              )}
            </section>

            <section aria-label="Projects tree">
              <div className="px-2 pb-1 flex items-center justify-between text-[11px] text-[#82877D]">
                <span className="font-medium">Projects</span>
                <span className="font-mono tabular-nums">{sessions.length}</span>
              </div>

              {sessions.length === 0 && searchQuery ? (
                <div className="px-2 py-4 text-center">
                  <p className="text-xs text-[#82877D]">
                    No sessions match &ldquo;{searchQuery}&rdquo;.
                  </p>
                  <button
                    type="button"
                    onClick={onClearSearch}
                    className="mt-1.5 text-xs text-[#FF790F] hover:underline"
                  >
                    Clear search
                  </button>
                </div>
              ) : (
                <div className="space-y-1.5">
                  {workspaces.map((ws) => {
                    const wsSessions = sessions.filter(
                      (s) => s.workspace_id === ws.workspace_id
                    );
                    const isCollapsed = Boolean(
                      collapsedWorkspaces[ws.workspace_id]
                    );

                    return (
                      <div key={ws.workspace_id}>
                        <button
                          type="button"
                          onClick={() => toggleWorkspaceExpand(ws.workspace_id)}
                          aria-expanded={!isCollapsed}
                          className="w-full px-2 py-1 rounded-md text-xs font-medium text-[#A8ACA3] hover:text-[#F3EEDF] hover:bg-[#161816] flex items-center justify-between gap-2 transition-colors"
                        >
                          <span className="inline-flex items-center gap-1.5 min-w-0">
                            {isCollapsed ? (
                              <ChevronRight className="w-3.5 h-3.5 text-[#82877D] shrink-0" />
                            ) : (
                              <ChevronDown className="w-3.5 h-3.5 text-[#82877D] shrink-0" />
                            )}
                            <Folder className="w-3.5 h-3.5 text-[#87C9AB] shrink-0" />
                            <span className="truncate">{ws.name}</span>
                          </span>
                          <span className="font-mono text-[10.5px] tabular-nums text-[#82877D] shrink-0">
                            {wsSessions.length}
                          </span>
                        </button>

                        {!isCollapsed && (
                          <div className="mt-0.5 pl-2">
                            {wsSessions.length === 0 ? (
                              <p className="px-3 py-1 text-[11px] text-[#82877D]">
                                No sessions yet
                              </p>
                            ) : (
                              <ul className="space-y-0.5" role="list">
                                {wsSessions.map((session) =>
                                  renderSessionRow(session, ws.workspace_id)
                                )}
                              </ul>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </>
        )}
      </div>

      {/* Bottom Pinned Settings Button */}
      <div className="p-2.5 border-t border-[#30332E] shrink-0">
        <button
          type="button"
          onClick={() => {
            onOpenSettings();
            onCloseMobile();
          }}
          className="w-full h-9 px-3 rounded-lg bg-[#080A09] hover:bg-[#1A1C1A] border border-[#30332E] text-xs font-medium text-[#A8ACA3] hover:text-[#F3EEDF] inline-flex items-center justify-between transition-colors focus-visible:outline-2 focus-visible:outline-[#FF790F]"
        >
          <span className="inline-flex items-center gap-2 whitespace-nowrap">
            <Settings className="w-3.5 h-3.5 text-[#82877D]" aria-hidden="true" />
            Settings
          </span>
          <span className="text-[10.5px] font-mono text-[#82877D]">
            Harness · Quota
          </span>
        </button>
      </div>
    </aside>
  );

  return (
    <>
      <div
        className={`hidden lg:block h-full shrink-0 transition-[width] duration-150 overflow-hidden ${
          desktopOpen ? "w-[264px]" : "w-0"
        }`}
      >
        {desktopOpen && sidebarContent}
      </div>

      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-black/75"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 h-full max-w-[85vw]">
            {sidebarContent}
          </div>
        </div>
      )}
    </>
  );
};
