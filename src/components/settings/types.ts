import type { SovereignMode, ThinkingBudget } from "../../contracts/harness";

export type SettingsSectionId =
  | "harness"
  | "remote"
  | "appearance"
  | "shortcuts"
  | "providers"
  | "local-server"
  | "agent-behavior"
  | "memory"
  | "projects"
  | "plugins"
  | "browser";

export type SettingsGroupId = "GENERAL" | "AI & HARNESS" | "WORKSPACES";

export interface SettingsNavItem {
  id: SettingsSectionId;
  group: SettingsGroupId;
  label: string;
  subtitle: string;
  keywords: string[];
}

export const SETTINGS_GROUPS: SettingsGroupId[] = [
  "GENERAL",
  "AI & HARNESS",
  "WORKSPACES",
];

export const SETTINGS_NAV_ITEMS: SettingsNavItem[] = [
  {
    id: "harness",
    group: "GENERAL",
    label: "Harness & Connection",
    subtitle: "Headless transport mode, endpoint URL, AIOS.db ledger, and build info",
    keywords: ["mock", "live", "vite_harness_base_url", "aios.db", "endpoint", "version"],
  },
  {
    id: "remote",
    group: "GENERAL",
    label: "Remote & Mobile",
    subtitle: "Tailscale Remote Control, device identity, and mobile QR pairing",
    keywords: ["tailscale", "mobile", "qr", "url", "device", "remote"],
  },
  {
    id: "appearance",
    group: "GENERAL",
    label: "Appearance",
    subtitle: "Theme palette and workspace layout density",
    keywords: ["dark", "obsidian", "light", "swiss", "print", "compact", "density", "theme"],
  },
  {
    id: "shortcuts",
    group: "GENERAL",
    label: "Shortcuts & Notifications",
    subtitle: "Keyboard bindings and run/quota notification alerts",
    keywords: ["keyboard", "hotkey", "alerts", "chime", "notifications", "cmd+k"],
  },
  {
    id: "providers",
    group: "AI & HARNESS",
    label: "AI Providers",
    subtitle: "4-pool quota health, reset timers, masked daemon env status, and custom gateways",
    keywords: ["gemini", "openrouter", "groq", "cerebras", "custom gateway", "quota", "pool"],
  },
  {
    id: "local-server",
    group: "AI & HARNESS",
    label: "Local Model Server",
    subtitle: "Ollama / LM Studio endpoint verification and offline fallback model",
    keywords: ["ollama", "lm studio", "local", "offline", "deepseek", "fallback", "test connection"],
  },
  {
    id: "agent-behavior",
    group: "AI & HARNESS",
    label: "Agent Behavior",
    subtitle: "Default mode, thinking budget, /compact auto-compaction, and Approval Gate guardrails",
    keywords: ["mode", "thinking", "budget", "compact", "compaction", "approval", "guardrails"],
  },
  {
    id: "memory",
    group: "AI & HARNESS",
    label: "Personal Memory",
    subtitle: "Captain Ron's persistent cross-session preferences (Wave 1B ready)",
    keywords: ["captain ron", "preferences", "memory", "wave 1b", "cross-session"],
  },
  {
    id: "projects",
    group: "WORKSPACES",
    label: "Projects",
    subtitle: "Registered workspaces, repository paths, and default execution branches",
    keywords: ["ronsho-aios", "control hub", "personal ops", "repo", "branch"],
  },
  {
    id: "plugins",
    group: "WORKSPACES",
    label: "Plugins & MCP",
    subtitle: "Lazy-loaded Model Context Protocol servers and transport switches",
    keywords: ["mcp", "plugins", "tools", "stdio", "sse"],
  },
  {
    id: "browser",
    group: "WORKSPACES",
    label: "Browser",
    subtitle: "Headless Playwright inspection and Design Mode preview settings",
    keywords: ["playwright", "headless", "design mode", "viewport", "preview"],
  },
];

export type AppearanceTheme = "obsidian" | "swiss-print";

export interface CustomGatewayProvider {
  id: string;
  name: string;
  endpointUrl: string;
  envVarName: string;
  resetWindow: string;
  remainingPct: number;
}

export interface MemoryPreferenceItem {
  id: string;
  text: string;
  scope: "Global" | "Code" | "Ops";
  addedAt: string;
}

export interface WorkspacePreferences {
  // Remote & Mobile
  tailscaleEnabled: boolean;
  deviceName: string;
  // Appearance
  theme: AppearanceTheme;
  compactDensity: boolean;
  // Shortcuts & Notifications
  notifyRunComplete: boolean;
  notifyQuotaFailover: boolean;
  notifyBackgroundTask: boolean;
  // AI Providers (custom gateways added by user)
  customProviders: CustomGatewayProvider[];
  // Local Model Server
  localServerUrl: string;
  localFallbackModel: string;
  // Agent Behavior
  defaultMode: SovereignMode;
  defaultThinkingBudget: ThinkingBudget;
  compactThresholdPct: number;
  approvalGateEnabled: boolean;
  // Personal Memory
  memories: MemoryPreferenceItem[];
  // Browser
  playwrightHeadlessEnabled: boolean;
  designModePreview: boolean;
  browserDefaultViewport: "desktop" | "mobile";
}

export const DEFAULT_WORKSPACE_PREFERENCES: WorkspacePreferences = {
  tailscaleEnabled: true,
  deviceName: "ronsho-workstation.tail9a2f.ts.net",
  theme: "obsidian",
  compactDensity: false,
  notifyRunComplete: true,
  notifyQuotaFailover: true,
  notifyBackgroundTask: false,
  customProviders: [
    {
      id: "gw-custom-1",
      name: "Custom Gateway",
      endpointUrl: "http://127.0.0.1:8791/v1/proxy",
      envVarName: "RONSHO_CUSTOM_GATEWAY_KEY",
      resetWindow: "Unmetered / Proxy",
      remainingPct: 100,
    },
  ],
  localServerUrl: "http://127.0.0.1:11434",
  localFallbackModel: "local/deepseek-r1-8b",
  defaultMode: "ask",
  defaultThinkingBudget: "medium",
  compactThresholdPct: 80,
  approvalGateEnabled: true,
  memories: [
    {
      id: "mem-1",
      text: "Enforce strict headless HarnessClient boundaries — never import LLM SDKs in frontend bundles.",
      scope: "Code",
      addedAt: "Wave 1A",
    },
    {
      id: "mem-2",
      text: "Always keep X-Accel-Buffering: no and 15s : keep-alive comments intact for Tailscale mobile SSE.",
      scope: "Ops",
      addedAt: "Wave 1A",
    },
    {
      id: "mem-3",
      text: "Prefer concise, tabular technical responses and Plan mode before multi-file edits.",
      scope: "Global",
      addedAt: "Wave 1A",
    },
  ],
  playwrightHeadlessEnabled: true,
  designModePreview: false,
  browserDefaultViewport: "desktop",
};
