export type HarnessMode = "mock" | "live";

export type SovereignMode = "ask" | "plan" | "build" | "audit" | "council";

export type ThinkingBudget = "off" | "low" | "medium" | "high";

export type FocusMode = "internal" | "web" | "hybrid";

export type SessionStatus = "IN_PROCESS" | "DONE" | "CANCELLED" | "BLOCKED";

export type MessageStatus = "RUNNING" | "DONE" | "CANCELLED" | "ERROR";

export type ProviderGroup =
  | "Auto"
  | "Gemini Free Pool"
  | "OpenRouter Free"
  | "Groq / Cerebras"
  | "Local Offline";

export interface SourceChip {
  id: string;
  title: string;
  kind?: "file" | "web" | "memory" | "doc";
  path?: string;
  url?: string;
  snippet?: string;
}

export interface WorkspaceSession {
  session_id: string;
  work_id: string;
  title: string;
  workspace_id: string;
  branch: string;
  mode: SovereignMode;
  model_id: string;
  saved: boolean;
  status: SessionStatus;
  room_id?: string | null;
  created_at_utc: string;
  updated_at_utc: string;
}

export interface WorkspaceMessage {
  message_id: string;
  session_id: string;
  run_id?: string | null;
  role: "user" | "assistant" | "system";
  content: string;
  reasoning_trace?: string | null;
  sources: SourceChip[];
  provider?: string | null;
  model_id?: string | null;
  latency_ms?: number | null;
  tokens_out?: number | null;
  status: MessageStatus;
  created_at_utc: string;
}

export interface RunRequest {
  client_run_id: string;
  session_id: string;
  prompt: string;
  mode: SovereignMode;
  model_id: string;
  thinking_budget: ThinkingBudget;
  focus_mode?: FocusMode;
  workspace_id: string;
  branch: string;
  budget?: {
    max_tokens?: number;
    timeout_sec?: number;
  };
}

export type HarnessEvent =
  | {
      type: "run_started";
      run_id: string;
      client_run_id: string;
      work_id: string;
      provider: string;
      model_id: string;
    }
  | {
      type: "reasoning_delta";
      run_id: string;
      delta: string;
    }
  | {
      type: "message_delta";
      run_id: string;
      delta: string;
    }
  | {
      type: "source_chips";
      run_id: string;
      sources: SourceChip[];
    }
  | {
      type: "quota_update";
      provider: string;
      remaining_pct: number;
      failover_from?: string;
    }
  | {
      type: "run_completed";
      run_id: string;
      status: "DONE" | "CANCELLED" | "ERROR";
      latency_ms: number;
      tokens_out: number;
      error?: string;
    };

export interface WorkspaceDescriptor {
  workspace_id: string;
  name: string;
  repo_path: string;
  default_branch: string;
  branches: string[];
  files: string[];
}

export interface ModelDescriptor {
  model_id: string;
  label: string;
  provider: ProviderGroup;
  context_window: string;
  supports_thinking: boolean;
  is_auto?: boolean;
  tagline?: string;
}

export interface ProviderQuota {
  provider: Exclude<ProviderGroup, "Auto">;
  remaining_pct: number;
  reset_window: string;
  status: "HEALTHY" | "DEGRADED" | "EXHAUSTED";
}

export interface BootstrapResponse {
  workspaces: WorkspaceDescriptor[];
  models: ModelDescriptor[];
  quota_status: ProviderQuota[];
  active_epoch: string;
}

export interface ListSessionsParams {
  q?: string;
  saved?: boolean;
  workspace_id?: string;
}

export interface CreateSessionPayload {
  title?: string;
  workspace_id: string;
  branch: string;
  mode: SovereignMode;
  model_id: string;
}

export interface PatchSessionPayload {
  title?: string;
  saved?: boolean;
  mode?: SovereignMode;
  branch?: string;
  model_id?: string;
}

export interface CancelRunResponse {
  run_id: string;
  status: "CANCELLED";
}

export interface HarnessClient {
  readonly mode: HarnessMode;
  readonly baseUrl: string;
  getBootstrap(): Promise<BootstrapResponse>;
  listSessions(params?: ListSessionsParams): Promise<WorkspaceSession[]>;
  createSession(payload: CreateSessionPayload): Promise<WorkspaceSession>;
  patchSession(
    sessionId: string,
    payload: PatchSessionPayload
  ): Promise<WorkspaceSession>;
  listMessages(sessionId: string): Promise<WorkspaceMessage[]>;
  startRun(
    sessionId: string,
    request: RunRequest,
    onEvent: (event: HarnessEvent) => void,
    signal?: AbortSignal
  ): Promise<void>;
  cancelRun(runIdOrClientRunId: string): Promise<CancelRunResponse>;
}

export const WORKSPACE_API_PATH = "/api/v1/workspace";

export function resolveHarnessBaseUrl(rawBaseUrl?: string): string {
  const trimmed = (rawBaseUrl ?? "").trim().replace(/\/+$/, "");
  return `${trimmed}${WORKSPACE_API_PATH}`;
}

export function resolveHarnessMode(rawMode?: string): HarnessMode {
  return rawMode?.trim().toLowerCase() === "live" ? "live" : "mock";
}
