import React, { useState } from "react";
import {
  ChevronDown,
  ChevronLeft,
  GitBranch,
  FolderGit2,
  GitCompare,
  PanelLeft,
  PanelRight,
  Settings,
} from "lucide-react";
import type { HarnessMode, WorkspaceDescriptor } from "../contracts/harness";
import type { DiffTotals } from "../utils/workspaceTelemetry";
import { BrandMark } from "./BrandMark";

interface TopBarProps {
  harnessMode: HarnessMode;
  resolvedBaseUrl: string;
  workspaces: WorkspaceDescriptor[];
  activeWorkspaceId: string;
  activeBranch: string;
  sidebarOpen: boolean;
  inspectorOpen: boolean;
  diffTotals: DiffTotals;
  changesTabActive: boolean;
  mobileTitle?: string;
  mobileCanGoBack?: boolean;
  onMobileBack?: () => void;
  onMobileOpenSettings?: () => void;
  onToggleSidebar: () => void;
  onToggleInspector: () => void;
  onOpenChanges: () => void;
  onChangeWorkspace: (workspaceId: string) => void;
  onChangeBranch: (branch: string) => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  harnessMode,
  resolvedBaseUrl,
  workspaces,
  activeWorkspaceId,
  activeBranch,
  sidebarOpen,
  inspectorOpen,
  diffTotals,
  changesTabActive,
  mobileTitle = "RON-SHO",
  mobileCanGoBack = false,
  onMobileBack,
  onMobileOpenSettings,
  onToggleSidebar,
  onToggleInspector,
  onOpenChanges,
  onChangeWorkspace,
  onChangeBranch,
}) => {
  const [badgeHovered, setBadgeHovered] = useState(false);
  const [diffHovered, setDiffHovered] = useState(false);

  const activeWorkspace =
    workspaces.find((w) => w.workspace_id === activeWorkspaceId) ?? workspaces[0];
  const branches = activeWorkspace?.branches ?? [activeBranch || "master"];
  const isLive = harnessMode === "live";

  return (
    <header className="h-12 shrink-0 border-b border-[#232623] lg:border-[#30332E] bg-[#080A09]/95 px-3.5 lg:px-4 flex items-center justify-between gap-2 z-20">
      {/* ── MOBILE SLIM HEADER (< lg): Clean, serene, zero desktop clutter ── */}
      <div className="flex lg:hidden items-center justify-between gap-2 w-full min-w-0">
        <div className="flex items-center gap-2 min-w-0">
          {mobileCanGoBack && onMobileBack ? (
            <button
              type="button"
              onClick={onMobileBack}
              aria-label="Back"
              className="h-8 w-8 -ml-1.5 inline-flex items-center justify-center rounded-lg text-[#DFDCD0] hover:bg-[#1A1C1A] shrink-0 transition-colors"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
          ) : (
            <BrandMark size={22} className="shrink-0" />
          )}
          <span className="font-display text-[15px] font-semibold tracking-tight text-[#F3EEDF] truncate">
            {mobileTitle}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setBadgeHovered((prev) => !prev)}
            title={`Harness endpoint: ${resolvedBaseUrl}`}
            aria-label={`Harness mode ${isLive ? "LIVE" : "MOCK"}, base URL ${resolvedBaseUrl}`}
            className={`h-7 px-2.5 rounded-full border text-[10.5px] font-mono font-semibold tracking-wider inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
              isLive
                ? "bg-[#164E3F] border-[#87C9AB]/40 text-[#87C9AB]"
                : "bg-[#221A0E] border-[#6B4A16] text-[#F5B942]"
            }`}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                isLive ? "bg-[#87C9AB]" : "bg-[#F5B942]"
              }`}
              aria-hidden="true"
            />
            {isLive ? "LIVE" : "MOCK"}
          </button>

          {onMobileOpenSettings && (
            <button
              type="button"
              onClick={onMobileOpenSettings}
              aria-label="Open settings"
              className="h-8 w-8 inline-flex items-center justify-center rounded-lg text-[#A8ACA3] hover:text-[#F3EEDF] hover:bg-[#1A1C1A] shrink-0 transition-colors"
            >
              <Settings className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* ── DESKTOP HEADER (>= lg): Full 3-Column Sovereign Cockpit Controls ── */}
      <div className="hidden lg:flex items-center gap-2 min-w-0">
        <div
          className="flex items-center bg-[#101211] border border-[#30332E] rounded-lg h-8 divide-x divide-[#30332E] min-w-0"
          role="group"
          aria-label="Execution workspace and branch"
        >
          {/* Workspace selector */}
          <div className="relative flex items-center min-w-0">
            <FolderGit2
              className="w-3.5 h-3.5 text-[#82877D] absolute left-2.5 pointer-events-none"
              aria-hidden="true"
            />
            <select
              aria-label="Active workspace"
              value={activeWorkspaceId}
              onChange={(e) => onChangeWorkspace(e.target.value)}
              className="appearance-none bg-transparent pl-7 pr-6 h-8 text-xs font-medium text-[#F3EEDF] focus:outline-none focus-visible:ring-1 focus-visible:ring-[#FF790F] rounded-l-lg cursor-pointer max-w-[165px] truncate"
            >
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
              className="w-3 h-3 text-[#82877D] absolute right-2 pointer-events-none"
              aria-hidden="true"
            />
          </div>

          {/* Branch selector */}
          <div className="relative flex items-center min-w-0">
            <GitBranch
              className="w-3.5 h-3.5 text-[#82877D] absolute left-2.5 pointer-events-none"
              aria-hidden="true"
            />
            <select
              aria-label="Active branch"
              value={activeBranch}
              onChange={(e) => onChangeBranch(e.target.value)}
              className="appearance-none bg-transparent pl-7 pr-6 h-8 text-xs font-mono text-[#A8ACA3] hover:text-[#F3EEDF] focus:outline-none focus-visible:ring-1 focus-visible:ring-[#FF790F] rounded-r-lg cursor-pointer max-w-[155px] truncate"
            >
              {branches.map((branch) => (
                <option
                  key={branch}
                  value={branch}
                  className="bg-[#101211] text-[#F3EEDF]"
                >
                  {branch}
                </option>
              ))}
            </select>
            <ChevronDown
              className="w-3 h-3 text-[#82877D] absolute right-2 pointer-events-none"
              aria-hidden="true"
            />
          </div>
        </div>
      </div>

      {/* Desktop Right: Git-Diff Counter Pill + MOCK/LIVE Badge + Left/Right Panel Layout Toggles */}
      <div className="hidden lg:flex items-center gap-2 shrink-0">
        {/* Clickable Git-Diff Counter Pill */}
        <div
          className="relative shrink-0"
          onMouseEnter={() => setDiffHovered(true)}
          onMouseLeave={() => setDiffHovered(false)}
        >
          <button
            type="button"
            onClick={onOpenChanges}
            onFocus={() => setDiffHovered(true)}
            onBlur={() => setDiffHovered(false)}
            title="Approximate changes since the last commit"
            aria-label={`Git changes: ${diffTotals.fileCount} files, +${diffTotals.additions} additions, -${diffTotals.deletions} deletions. Click to open Changes tab.`}
            className={`h-7 px-2.5 rounded-md border font-mono text-[11px] tabular-nums inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#FF790F] ${
              changesTabActive && inspectorOpen
                ? "bg-[#1A1C1A] border-[#FF790F]/60 text-[#F3EEDF]"
                : "bg-[#101211] border-[#30332E] text-[#DFDCD0] hover:bg-[#1A1C1A] hover:border-[#464B44]"
            }`}
          >
            <GitCompare
              className="w-3 h-3 text-[#87C9AB] shrink-0"
              aria-hidden="true"
            />
            <span className="font-semibold text-[#F3EEDF]">
              {diffTotals.fileCount}
            </span>
            <span className="text-[#87C9AB] font-medium">
              +{diffTotals.additions}
            </span>
            <span className="text-[#F87171] font-medium">
              -{diffTotals.deletions}
            </span>
          </button>

          {diffHovered && (
            <div
              role="tooltip"
              className="absolute right-0 mt-2 w-60 rounded-lg border border-[#30332E] bg-[#1A1C1A] px-3 py-2 shadow-xl z-40 pointer-events-none"
            >
              <div className="text-[11px] font-medium text-[#F3EEDF]">
                Approximate changes since the last commit
              </div>
              <div className="mt-1 text-[10.5px] font-mono text-[#82877D]">
                Click to inspect {diffTotals.fileCount} changed files in Changes tab
              </div>
            </div>
          )}
        </div>

        {/* Always-visible MOCK / LIVE Status Badge */}
        <div
          className="relative shrink-0"
          onMouseEnter={() => setBadgeHovered(true)}
          onMouseLeave={() => setBadgeHovered(false)}
        >
          <button
            type="button"
            onFocus={() => setBadgeHovered(true)}
            onBlur={() => setBadgeHovered(false)}
            onClick={() => setBadgeHovered((prev) => !prev)}
            title={`Harness endpoint: ${resolvedBaseUrl}`}
            aria-label={`Harness mode ${isLive ? "LIVE" : "MOCK"}, base URL ${resolvedBaseUrl}`}
            className={`h-7 px-2.5 rounded-md border text-[11px] font-mono font-semibold tracking-wider inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#FF790F] ${
              isLive
                ? "bg-[#164E3F] border-[#87C9AB]/40 text-[#87C9AB]"
                : "bg-[#221A0E] border-[#6B4A16] text-[#F5B942]"
            }`}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                isLive ? "bg-[#87C9AB]" : "bg-[#F5B942]"
              }`}
              aria-hidden="true"
            />
            {isLive ? "LIVE" : "MOCK"}
          </button>

          {badgeHovered && (
            <div
              role="tooltip"
              className="absolute right-0 mt-2 w-72 rounded-lg border border-[#30332E] bg-[#1A1C1A] p-3 shadow-xl z-40"
            >
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <span className="text-[11px] font-medium text-[#A8ACA3]">
                  Harness Transport
                </span>
                <span
                  className={`text-[11px] font-mono font-semibold ${
                    isLive ? "text-[#87C9AB]" : "text-[#F5B942]"
                  }`}
                >
                  {isLive ? "HttpHarnessClient" : "MockHarnessClient"}
                </span>
              </div>
              <div className="text-[11px] font-mono text-[#F3EEDF] bg-[#080A09] border border-[#30332E] rounded px-2 py-1.5 break-all">
                {resolvedBaseUrl}
              </div>
              <p className="mt-1.5 text-[11px] text-[#82877D] leading-snug">
                Controlled via <code className="text-[#A8ACA3]">VITE_HARNESS_MODE</code> &amp;{" "}
                <code className="text-[#A8ACA3]">VITE_HARNESS_BASE_URL</code>.
              </p>
            </div>
          )}
        </div>

        {/* Compact Top-Right Layout Toggles: Left Sidebar + Right Panel */}
        <div
          className="flex items-center rounded-lg border border-[#30332E] bg-[#101211] p-0.5 gap-0.5 shrink-0"
          role="group"
          aria-label="Workspace panel visibility"
        >
          <button
            type="button"
            onClick={onToggleSidebar}
            title={sidebarOpen ? "Hide left sidebar" : "Show left sidebar"}
            aria-label={sidebarOpen ? "Collapse sidebar" : "Expand sidebar"}
            aria-expanded={sidebarOpen}
            className={`h-7 w-7 inline-flex items-center justify-center rounded-md transition-colors focus-visible:outline-2 focus-visible:outline-[#FF790F] ${
              sidebarOpen
                ? "text-[#F3EEDF] bg-[#1A1C1A]"
                : "text-[#82877D] hover:text-[#F3EEDF] hover:bg-[#1A1C1A]/60"
            }`}
          >
            <PanelLeft className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={onToggleInspector}
            title={inspectorOpen ? "Hide right panel" : "Show right panel"}
            aria-label={inspectorOpen ? "Collapse inspector" : "Expand inspector"}
            aria-expanded={inspectorOpen}
            className={`h-7 w-7 inline-flex items-center justify-center rounded-md transition-colors focus-visible:outline-2 focus-visible:outline-[#FF790F] ${
              inspectorOpen
                ? "text-[#F3EEDF] bg-[#1A1C1A]"
                : "text-[#82877D] hover:text-[#F3EEDF] hover:bg-[#1A1C1A]/60"
            }`}
          >
            <PanelRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Mobile Badge Popover when tapped */}
      {badgeHovered && (
        <div
          role="tooltip"
          onClick={() => setBadgeHovered(false)}
          className="lg:hidden fixed left-3.5 right-3.5 top-14 rounded-2xl border border-[#30332E] bg-[#141715] p-3.5 shadow-2xl z-40"
        >
          <div className="flex items-center justify-between gap-2 mb-1.5">
            <span className="text-[11px] font-medium text-[#A8ACA3]">
              Harness Transport
            </span>
            <span
              className={`text-[11px] font-mono font-semibold ${
                isLive ? "text-[#87C9AB]" : "text-[#F5B942]"
              }`}
            >
              {isLive ? "HttpHarnessClient" : "MockHarnessClient"}
            </span>
          </div>
          <div className="text-[11px] font-mono text-[#F3EEDF] bg-[#080A09] border border-[#30332E] rounded-lg px-2.5 py-1.5 break-all">
            {resolvedBaseUrl}
          </div>
        </div>
      )}
    </header>
  );
};
