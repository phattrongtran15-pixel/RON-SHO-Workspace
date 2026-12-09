import React, { useState, useRef, useEffect } from "react";
import {
  Plus,
  Search,
  Star,
  Pencil,
  Check,
  X,
  ChevronDown,
  PanelLeftClose,
} from "lucide-react";
import type {
  ModelDescriptor,
  SessionStatus,
  WorkspaceDescriptor,
  WorkspaceSession,
} from "../contracts/harness";
import { BrandMark } from "./BrandMark";

interface SidebarProps {
  desktopOpen: boolean;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  sessions: WorkspaceSession[];
  activeSessionId: string | null;
  workspaces: WorkspaceDescriptor[];
  models: ModelDescriptor[];
  searchQuery: string;
  savedOnly: boolean;
  workspaceFilter: string;
  loading: boolean;
  onSearchChange: (q: string) => void;
  onToggleSavedOnly: () => void;
  onWorkspaceFilterChange: (workspaceId: string) => void;
  onNewSession: () => void;
  onSelectSession: (session: WorkspaceSession) => void;
  onRenameSession: (sessionId: string, title: string) => Promise<void>;
  onToggleBookmark: (session: WorkspaceSession) => Promise<void>;
  onClearFilters: () => void;
}

const STATUS_STYLE: Record<
  SessionStatus,
  { dot: string; label: string }
> = {
  IN_PROCESS: { dot: "bg-[#FF790F]", label: "In process" },
  DONE: { dot: "bg-[#87C9AB]", label: "Done" },
  CANCELLED: { dot: "bg-[#82877D]", label: "Cancelled" },
  BLOCKED: { dot: "bg-[#EF4444]", label: "Blocked" },
};

export const Sidebar: React.FC<SidebarProps> = ({
  desktopOpen,
  mobileOpen,
  onCloseMobile,
  sessions,
  activeSessionId,
  workspaces,
  models,
  searchQuery,
  savedOnly,
  workspaceFilter,
  loading,
  onSearchChange,
  onToggleSavedOnly,
  onWorkspaceFilterChange,
  onNewSession,
  onSelectSession,
  onRenameSession,
  onToggleBookmark,
  onClearFilters,
}) => {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftTitle, setDraftTitle] = useState("");
  const [savingRename, setSavingRename] = useState(false);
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

  const getShortModelName = (modelId: string) => {
    if (modelId === "auto") return "Auto";
    const found = models.find((m) => m.model_id === modelId);
    if (found) return found.label.replace(/\s+Free$/, "");
    return modelId.split("/").pop() ?? modelId;
  };

  const hasFilters = Boolean(searchQuery.trim() || savedOnly || workspaceFilter);

  const sidebarContent = (
    <aside
      aria-label="Workspace sessions"
      className="h-full w-[280px] bg-[#101211] border-r border-[#30332E] flex flex-col shrink-0"
    >
      {/* Brand header */}
      <div className="h-12 px-3.5 border-b border-[#30332E] flex items-center justify-between gap-2 shrink-0">
        <BrandMark size={26} showWordmark />
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close sidebar"
          className="lg:hidden h-8 w-8 inline-flex items-center justify-center rounded-md text-[#A8ACA3] hover:text-[#F3EEDF] hover:bg-[#1A1C1A] transition-colors"
        >
          <PanelLeftClose className="w-4 h-4" />
        </button>
      </div>

      {/* Primary New Session CTA + Filters */}
      <div className="p-3 space-y-2.5 border-b border-[#30332E] shrink-0">
        <button
          type="button"
          onClick={() => {
            onNewSession();
            onCloseMobile();
          }}
          className="w-full h-9 px-3 rounded-lg bg-[#1A1C1A] hover:bg-[#222522] border border-[#30332E] hover:border-[#464B44] text-sm font-medium text-[#F3EEDF] inline-flex items-center justify-between transition-colors focus-visible:outline-2 focus-visible:outline-[#FF790F]"
        >
          <span className="inline-flex items-center gap-2 whitespace-nowrap">
            <Plus className="w-4 h-4 text-[#FF790F]" aria-hidden="true" />
            New Session
          </span>
          <kbd className="text-[10px] font-mono text-[#82877D] px-1.5 py-0.5 rounded bg-[#080A09] border border-[#30332E]">
            ⌘K
          </kbd>
        </button>

        {/* Search input (q) */}
        <div className="relative">
          <Search
            className="w-3.5 h-3.5 text-[#82877D] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search sessions or work ID..."
            aria-label="Search sessions"
            className="w-full h-8 pl-8 pr-7 rounded-lg bg-[#080A09] border border-[#30332E] text-xs text-[#F3EEDF] placeholder:text-[#82877D] focus:outline-none focus:border-[#FF790F]/70 transition-colors"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange("")}
              aria-label="Clear search"
              className="absolute right-1.5 top-1/2 -translate-y-1/2 h-5 w-5 inline-flex items-center justify-center rounded text-[#82877D] hover:text-[#F3EEDF]"
            >
              <X className="w-3 h-3" />
            </button>
          )}
        </div>

        {/* Workspace filter + Saved toggle */}
        <div className="flex items-center gap-1.5">
          <div className="relative flex-1 min-w-0">
            <select
              aria-label="Filter by workspace"
              value={workspaceFilter}
              onChange={(e) => onWorkspaceFilterChange(e.target.value)}
              className="w-full h-8 appearance-none rounded-lg bg-[#080A09] border border-[#30332E] pl-2.5 pr-6 text-xs text-[#A8ACA3] hover:text-[#F3EEDF] focus:outline-none focus:border-[#FF790F]/70 cursor-pointer truncate"
            >
              <option value="" className="bg-[#101211] text-[#F3EEDF]">
                All Workspaces
              </option>
              {workspaces.map((ws) => (
                <option
                  key={ws.workspace_id}
                  value={ws.workspace_id}
                  className="bg-[#101211] text-[#F3EEDF]"
                >
                  {ws.name}
                </option>
              ))}
            </select>
            <ChevronDown
              className="w-3 h-3 text-[#82877D] absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
          </div>

          <button
            type="button"
            onClick={onToggleSavedOnly}
            aria-pressed={savedOnly}
            aria-label="Filter saved sessions"
            className={`h-8 px-2.5 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#FF790F] ${
              savedOnly
                ? "bg-[#221A0E] border-[#FF790F]/50 text-[#FF790F]"
                : "bg-[#080A09] border-[#30332E] text-[#A8ACA3] hover:text-[#F3EEDF]"
            }`}
          >
            <Star
              className={`w-3.5 h-3.5 ${savedOnly ? "fill-[#FF790F]" : ""}`}
              aria-hidden="true"
            />
            Saved
          </button>
        </div>
      </div>

      {/* Session List */}
      <div className="flex-1 overflow-y-auto px-2 py-2.5">
        <div className="px-2 pb-1.5 flex items-center justify-between text-[11px] text-[#82877D]">
          <span>Sessions</span>
          <span className="font-mono tabular-nums">{sessions.length}</span>
        </div>

        {loading ? (
          <div className="space-y-1.5 px-1" aria-busy="true">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="h-14 rounded-lg bg-[#1A1C1A]/60 border border-[#30332E]/50 animate-pulse"
              />
            ))}
          </div>
        ) : sessions.length === 0 ? (
          <div className="px-3 py-8 text-center">
            <p className="text-xs text-[#82877D]">
              {hasFilters
                ? "No sessions match the active filters."
                : "No sessions recorded yet."}
            </p>
            {hasFilters && (
              <button
                type="button"
                onClick={onClearFilters}
                className="mt-2.5 text-xs text-[#FF790F] hover:underline focus-visible:outline-2 focus-visible:outline-[#FF790F]"
              >
                Reset filters
              </button>
            )}
          </div>
        ) : (
          <ul className="space-y-1" role="list">
            {sessions.map((session) => {
              const isActive = session.session_id === activeSessionId;
              const isEditing = editingId === session.session_id;
              const statusMeta = STATUS_STYLE[session.status] ?? STATUS_STYLE.DONE;

              return (
                <li
                  key={session.session_id}
                  className={`group rounded-lg border transition-colors ${
                    isActive
                      ? "bg-[#1A1C1A] border-[#3E423B]"
                      : "bg-transparent border-transparent hover:bg-[#161816]"
                  }`}
                >
                  {isEditing ? (
                    <div className="p-2 flex items-center gap-1.5">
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
                    <div className="flex items-start gap-1 p-2">
                      <button
                        type="button"
                        onClick={() => {
                          onSelectSession(session);
                          onCloseMobile();
                        }}
                        onDoubleClick={() => startEditing(session)}
                        className="flex-1 min-w-0 text-left focus-visible:outline-2 focus-visible:outline-[#FF790F] rounded"
                      >
                        <div className="flex items-center gap-2">
                          <span
                            className={`w-1.5 h-1.5 rounded-full shrink-0 ${statusMeta.dot}`}
                            title={`Status: ${statusMeta.label}`}
                          />
                          <span className="sr-only">{statusMeta.label}</span>
                          <span
                            className={`text-[13px] font-medium truncate ${
                              isActive ? "text-[#F3EEDF]" : "text-[#D4D1C5]"
                            }`}
                          >
                            {session.title}
                          </span>
                        </div>
                        <div className="mt-1 pl-3.5 flex items-center gap-1.5 text-[11px] font-mono tabular-nums text-[#82877D] truncate">
                          <span className="text-[#A8ACA3] shrink-0">
                            {session.work_id}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="truncate">
                            {getShortModelName(session.model_id)}
                          </span>
                        </div>
                      </button>

                      {/* Inline rename + Bookmark star actions */}
                      <div className="flex items-center gap-0.5 shrink-0 pt-0.5">
                        <button
                          type="button"
                          onClick={() => startEditing(session)}
                          aria-label={`Rename ${session.title}`}
                          className="h-6 w-6 inline-flex items-center justify-center rounded text-[#82877D] opacity-60 group-hover:opacity-100 focus:opacity-100 hover:text-[#F3EEDF] hover:bg-[#080A09] transition-colors"
                        >
                          <Pencil className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void onToggleBookmark(session)}
                          aria-pressed={session.saved}
                          aria-label={
                            session.saved
                              ? `Remove bookmark for ${session.title}`
                              : `Bookmark ${session.title}`
                          }
                          className={`h-6 w-6 inline-flex items-center justify-center rounded transition-colors hover:bg-[#080A09] ${
                            session.saved
                              ? "text-[#FF790F]"
                              : "text-[#82877D] opacity-60 group-hover:opacity-100 focus:opacity-100 hover:text-[#F3EEDF]"
                          }`}
                        >
                          <Star
                            className={`w-3.5 h-3.5 ${
                              session.saved ? "fill-[#FF790F]" : ""
                            }`}
                          />
                        </button>
                      </div>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </aside>
  );

  return (
    <>
      {/* Desktop collapsible sidebar */}
      <div
        className={`hidden lg:block h-full shrink-0 transition-[width] duration-150 overflow-hidden ${
          desktopOpen ? "w-[280px]" : "w-0"
        }`}
      >
        {desktopOpen && sidebarContent}
      </div>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-[1px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 h-full max-w-[85vw]">{sidebarContent}</div>
        </div>
      )}
    </>
  );
};
