import React, { useState } from "react";
import { ChevronDown, GitBranch, FolderGit2, PanelLeft } from "lucide-react";
import type { HarnessMode, WorkspaceDescriptor } from "../contracts/harness";

interface TopBarProps {
  harnessMode: HarnessMode;
  resolvedBaseUrl: string;
  workspaces: WorkspaceDescriptor[];
  activeWorkspaceId: string;
  activeBranch: string;
  sidebarOpen: boolean;
  onToggleSidebar: () => void;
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
  onToggleSidebar,
  onChangeWorkspace,
  onChangeBranch,
}) => {
  const [badgeHovered, setBadgeHovered] = useState(false);

  const activeWorkspace =
    workspaces.find((w) => w.workspace_id === activeWorkspaceId) ?? workspaces[0];
  const branches = activeWorkspace?.branches ?? [activeBranch || "main"];
  const isLive = harnessMode === "live";

  return (
    <header className="h-12 shrink-0 border-b border-[#30332E] bg-[#080A09]/95 px-3 sm:px-4 flex items-center justify-between gap-3 z-20">
      {/* Left: Sidebar toggle + Workspace | Branch context bar */}
      <div className="flex items-center gap-2.5 min-w-0">
        <button
          type="button"
          onClick={onToggleSidebar}
          aria-label={sidebarOpen ? "Collapse sidebar" : "Expand sidebar"}
          aria-expanded={sidebarOpen}
          className="h-8 w-8 inline-flex items-center justify-center rounded-md text-[#A8ACA3] hover:text-[#F3EEDF] hover:bg-[#1A1C1A] transition-colors shrink-0 focus-visible:outline-2 focus-visible:outline-[#FF790F]"
        >
          <PanelLeft className="w-4 h-4" />
        </button>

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
              className="appearance-none bg-transparent pl-7 pr-6 h-8 text-xs font-medium text-[#F3EEDF] focus:outline-none focus-visible:ring-1 focus-visible:ring-[#FF790F] rounded-l-lg cursor-pointer max-w-[130px] sm:max-w-[180px] truncate"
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
              className="appearance-none bg-transparent pl-7 pr-6 h-8 text-xs font-mono text-[#A8ACA3] hover:text-[#F3EEDF] focus:outline-none focus-visible:ring-1 focus-visible:ring-[#FF790F] rounded-r-lg cursor-pointer max-w-[120px] sm:max-w-[170px] truncate"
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

      {/* Right: Always-visible MOCK / LIVE Harness Status Badge */}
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
            className="absolute right-0 mt-2 w-72 max-w-[80vw] rounded-lg border border-[#30332E] bg-[#1A1C1A] p-3 shadow-xl z-40"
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
    </header>
  );
};
