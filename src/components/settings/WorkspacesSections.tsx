import React from "react";
import {
  Compass,
  FolderGit2,
  GitBranch,
  Monitor,
  Plug,
  Smartphone,
  Wand2,
} from "lucide-react";
import type {
  WorkspaceDescriptor,
  WorkspaceSession,
} from "../../contracts/harness";
import type { McpPluginEntry } from "../CockpitViews";
import type { WorkspacePreferences } from "./types";
import { ToggleSwitch } from "./GeneralSections";

/* ── 9. Projects ─────────────────────────────────────────────────────────── */

interface ProjectsSectionProps {
  workspaces: WorkspaceDescriptor[];
  sessions: WorkspaceSession[];
  onUpdateWorkspaceBranch: (workspaceId: string, branch: string) => void;
}

export const ProjectsSection: React.FC<ProjectsSectionProps> = ({
  workspaces,
  sessions,
  onUpdateWorkspaceBranch,
}) => {
  return (
    <div className="space-y-3">
      {workspaces.map((ws) => {
        const count = sessions.filter(
          (s) => s.workspace_id === ws.workspace_id
        ).length;
        return (
          <div
            key={ws.workspace_id}
            className="rounded-xl border border-[#D4D1C7] dark:border-[#30332E] bg-white dark:bg-[#0C0E0D] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          >
            <div className="min-w-0 space-y-1">
              <div className="flex items-center gap-2">
                <FolderGit2 className="w-4 h-4 text-[#FF790F] shrink-0" />
                <h3 className="text-xs font-semibold text-[#111312] dark:text-[#F3EEDF]">
                  {ws.name}
                </h3>
                <span className="font-mono text-[10.5px] tabular-nums text-[#6E736B] dark:text-[#82877D]">
                  · {count} {count === 1 ? "session" : "sessions"}
                </span>
              </div>
              <p className="text-[11px] font-mono text-[#5B6059] dark:text-[#82877D] truncate sm:pl-6">
                {ws.repo_path}
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <GitBranch className="w-3.5 h-3.5 text-[#6E736B] dark:text-[#82877D]" />
              <select
                aria-label={`Default branch for ${ws.name}`}
                value={ws.default_branch}
                onChange={(e) =>
                  onUpdateWorkspaceBranch(ws.workspace_id, e.target.value)
                }
                className="h-8 px-2.5 rounded-lg bg-[#F4F2EC] dark:bg-[#080A09] border border-[#D4D1C7] dark:border-[#30332E] text-xs font-mono text-[#111312] dark:text-[#F3EEDF] focus:outline-none focus:border-[#FF790F]"
              >
                {ws.branches.map((br) => (
                  <option key={br} value={br}>
                    {br}
                  </option>
                ))}
              </select>
            </div>
          </div>
        );
      })}
    </div>
  );
};

/* ── 10. Plugins & MCP ───────────────────────────────────────────────────── */

interface PluginsMcpSectionProps {
  plugins: McpPluginEntry[];
  onTogglePlugin: (id: string) => void;
}

export const PluginsMcpSection: React.FC<PluginsMcpSectionProps> = ({
  plugins,
  onTogglePlugin,
}) => {
  const connectedCount = plugins.filter((p) => p.connected).length;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11.5px] text-[#5B6059] dark:text-[#82877D]">
        <span>
          MCP tool schemas are lazy-loaded on invocation to protect context token budgets.
        </span>
        <span className="font-mono tabular-nums text-[#164E3F] dark:text-[#87C9AB] shrink-0">
          {connectedCount} / {plugins.length} active
        </span>
      </div>

      <div className="rounded-xl border border-[#D4D1C7] dark:border-[#30332E] bg-white dark:bg-[#0C0E0D] divide-y divide-[#E5E2D9] dark:divide-[#30332E]/60">
        {plugins.map((plugin) => (
          <div
            key={plugin.id}
            className="px-4 py-3.5 flex items-center justify-between gap-4"
          >
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <Plug
                  className={`w-3.5 h-3.5 shrink-0 ${
                    plugin.connected
                      ? "text-[#164E3F] dark:text-[#87C9AB]"
                      : "text-[#7A7E76] dark:text-[#82877D]"
                  }`}
                />
                <span className="font-mono text-xs font-semibold text-[#111312] dark:text-[#F3EEDF]">
                  {plugin.name}
                </span>
                <span className="text-[10.5px] font-mono text-[#6E736B] dark:text-[#82877D]">
                  · {plugin.transport} · {plugin.toolsCount} tools · Lazy
                </span>
              </div>
              <p className="text-[11.5px] text-[#5B6059] dark:text-[#A8ACA3] sm:pl-5.5">
                {plugin.scope}
              </p>
            </div>

            <ToggleSwitch
              checked={plugin.connected}
              onChange={() => onTogglePlugin(plugin.id)}
              ariaLabel={`Toggle MCP plugin ${plugin.name}`}
            />
          </div>
        ))}
      </div>
    </div>
  );
};

/* ── 11. Browser ─────────────────────────────────────────────────────────── */

interface BrowserSectionProps {
  preferences: WorkspacePreferences;
  onUpdatePreferences: (patch: Partial<WorkspacePreferences>) => void;
}

export const BrowserSection: React.FC<BrowserSectionProps> = ({
  preferences,
  onUpdatePreferences,
}) => {
  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-[#D4D1C7] dark:border-[#30332E] bg-white dark:bg-[#0C0E0D] divide-y divide-[#E5E2D9] dark:divide-[#30332E]/60">
        <div className="p-4 flex items-center justify-between gap-4">
          <div className="space-y-0.5">
            <div className="flex items-center gap-2">
              <Compass className="w-3.5 h-3.5 text-[#164E3F] dark:text-[#87C9AB]" />
              <h3 className="text-xs font-semibold text-[#111312] dark:text-[#F3EEDF]">
                Headless Playwright Inspection
              </h3>
            </div>
            <p className="text-[11px] text-[#5B6059] dark:text-[#82877D]">
              Allow the Right Inspector Browser tab to capture DOM telemetry, console logs, and screenshots via headless Chromium.
            </p>
          </div>
          <ToggleSwitch
            checked={preferences.playwrightHeadlessEnabled}
            onChange={(next) =>
              onUpdatePreferences({ playwrightHeadlessEnabled: next })
            }
            ariaLabel="Toggle headless Playwright inspection"
          />
        </div>

        <div className="p-4 flex items-center justify-between gap-4">
          <div className="space-y-0.5">
            <div className="flex items-center gap-2">
              <Wand2 className="w-3.5 h-3.5 text-[#FF790F]" />
              <h3 className="text-xs font-semibold text-[#111312] dark:text-[#F3EEDF]">
                Design Mode Preview
              </h3>
            </div>
            <p className="text-[11px] text-[#5B6059] dark:text-[#82877D]">
              Enable live element bounding overlays and Swiss grid ruler inspection inside browser previews.
            </p>
          </div>
          <ToggleSwitch
            checked={preferences.designModePreview}
            onChange={(next) =>
              onUpdatePreferences({ designModePreview: next })
            }
            ariaLabel="Toggle Design Mode preview"
          />
        </div>
      </div>

      {/* Default Viewport Preset */}
      <div className="rounded-xl border border-[#D4D1C7] dark:border-[#30332E] bg-white dark:bg-[#0C0E0D] p-4 space-y-2.5">
        <h3 className="text-xs font-semibold text-[#111312] dark:text-[#F3EEDF]">
          Default Preview Viewport
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() =>
              onUpdatePreferences({ browserDefaultViewport: "desktop" })
            }
            className={`h-10 px-3 rounded-lg border text-xs font-medium inline-flex items-center justify-center gap-2 transition-colors ${
              preferences.browserDefaultViewport === "desktop"
                ? "border-[#FF790F] bg-[#FFF5EB] dark:bg-[#22160D] text-[#111312] dark:text-[#F3EEDF]"
                : "border-[#D4D1C7] dark:border-[#30332E] bg-[#F4F2EC] dark:bg-[#080A09] text-[#555A53] dark:text-[#A8ACA3]"
            }`}
          >
            <Monitor className="w-3.5 h-3.5 text-[#FF790F]" />
            Desktop · 1440×900
          </button>

          <button
            type="button"
            onClick={() =>
              onUpdatePreferences({ browserDefaultViewport: "mobile" })
            }
            className={`h-10 px-3 rounded-lg border text-xs font-medium inline-flex items-center justify-center gap-2 transition-colors ${
              preferences.browserDefaultViewport === "mobile"
                ? "border-[#FF790F] bg-[#FFF5EB] dark:bg-[#22160D] text-[#111312] dark:text-[#F3EEDF]"
                : "border-[#D4D1C7] dark:border-[#30332E] bg-[#F4F2EC] dark:bg-[#080A09] text-[#555A53] dark:text-[#A8ACA3]"
            }`}
          >
            <Smartphone className="w-3.5 h-3.5 text-[#164E3F] dark:text-[#87C9AB]" />
            Mobile · 390×844
          </button>
        </div>
      </div>
    </div>
  );
};
