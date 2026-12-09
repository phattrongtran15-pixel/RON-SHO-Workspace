import React, { useEffect, useRef, useState } from "react";
import {
  ChevronDown,
  ChevronRight,
  FileCode2,
  Database,
  Globe,
  AlertTriangle,
  ArrowUpRight,
  Play,
  Check,
  X,
  GitCompare,
  Copy,
  Bookmark,
  Info,
  Users,
  MessageSquare,
  ShieldAlert,
  FolderGit2,
} from "lucide-react";
import type {
  ModelDescriptor,
  SourceChip,
  SovereignMode,
  WorkspaceDescriptor,
  WorkspaceMessage,
  WorkspaceSession,
} from "../contracts/harness";
import { BOT_ROOM_MEMBERS } from "../utils/workspaceShellData";
import { BrandMark } from "./BrandMark";
import { MarkdownRenderer } from "./MarkdownRenderer";

export interface FailoverNotice {
  from: string;
  to: string;
}

export type MessageActionKind =
  | "RUN_A1"
  | "RUN_A2"
  | "RUN_ALL"
  | "ACCEPT"
  | "REJECT"
  | "REVIEW";

interface MessageListProps {
  messages: WorkspaceMessage[];
  chatMode: "session" | "room";
  onChatModeChange: (mode: "session" | "room") => void;
  onInsertBotMention: (handle: string) => void;
  activeSession: WorkspaceSession | null;
  activeWorkspace: WorkspaceDescriptor | undefined;
  activeBranch: string;
  activeMode: SovereignMode;
  activeModel: ModelDescriptor | undefined;
  activeEpoch: string;
  failoverByRunId: Record<string, FailoverNotice>;
  decisionByMessageId: Record<string, "ACCEPTED" | "REJECTED">;
  gateCommentByMessageId: Record<string, string>;
  bookmarkedMessageIds: Record<string, boolean>;
  isRunning: boolean;
  onSelectStarterPrompt: (prompt: string) => void;
  onToggleMessageBookmark: (messageId: string) => void;
  onSelectSourceChip: (source: SourceChip) => void;
  onOpenMobileContextSheet?: () => void;
  onMessageAction: (
    message: WorkspaceMessage,
    action: MessageActionKind,
    comment?: string
  ) => void;
}

const STARTER_PROMPTS = [
  {
    title: "Verify SSE pre-start cancel",
    prompt:
      "Review how client_run_id guarantees cancellation before run_started in @src/contracts/harness.ts",
  },
  {
    title: "Plan failover ladder",
    prompt:
      "Plan a deterministic quota failover test across Gemini Free Pool and OpenRouter Free",
  },
  {
    title: "Inspect Tailscale streaming",
    prompt:
      "Check X-Accel-Buffering and 15s keep-alive SSE comment handling for mobile Tailscale access",
  },
];

function hasStepPlan(content: string): boolean {
  return /\n1\.\s+/.test(content) || /Execution Plan|Step 1|A1/i.test(content);
}

const ReasoningAccordion: React.FC<{
  trace: string;
  isStreaming: boolean;
}> = ({ trace, isStreaming }) => {
  const [expanded, setExpanded] = useState(isStreaming);

  useEffect(() => {
    if (isStreaming) {
      setExpanded(true);
    }
  }, [isStreaming]);

  const lineCount = trace.trim() ? trace.trim().split("\n").length : 0;

  return (
    <div className="mb-3 rounded-lg border border-[#30332E] bg-[#101211] overflow-hidden">
      <button
        type="button"
        onClick={() => setExpanded((prev) => !prev)}
        aria-expanded={expanded}
        className="w-full px-3 py-2 flex items-center justify-between gap-2 text-left text-xs text-[#A8ACA3] hover:text-[#F3EEDF] transition-colors focus-visible:outline-2 focus-visible:outline-[#FF790F]"
      >
        <span className="inline-flex items-center gap-1.5 font-medium">
          {expanded ? (
            <ChevronDown className="w-3.5 h-3.5 text-[#82877D]" />
          ) : (
            <ChevronRight className="w-3.5 h-3.5 text-[#82877D]" />
          )}
          <span>Reasoning Trace</span>
          <span className="font-mono text-[11px] text-[#82877D]">
            (&lt;think&gt;)
          </span>
        </span>
        <span className="font-mono text-[11px] tabular-nums text-[#82877D]">
          {isStreaming
            ? "Streaming…"
            : `${lineCount} ${lineCount === 1 ? "step" : "steps"}`}
        </span>
      </button>

      {expanded && (
        <div className="px-3.5 py-2.5 border-t border-[#30332E]/80 bg-[#080A09]/70">
          <pre className="whitespace-pre-wrap font-mono text-[12px] leading-relaxed text-[#A8ACA3]">
            {trace || "Initializing reasoning trace…"}
          </pre>
        </div>
      )}
    </div>
  );
};

export const MessageList: React.FC<MessageListProps> = ({
  messages,
  chatMode,
  onChatModeChange,
  onInsertBotMention,
  activeSession,
  activeWorkspace,
  activeBranch,
  activeMode,
  activeModel,
  activeEpoch,
  failoverByRunId,
  decisionByMessageId,
  gateCommentByMessageId,
  bookmarkedMessageIds,
  isRunning,
  onSelectStarterPrompt,
  onToggleMessageBookmark,
  onSelectSourceChip,
  onOpenMobileContextSheet,
  onMessageAction,
}) => {
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const [copiedMsgId, setCopiedMsgId] = useState<string | null>(null);
  const [metaOpenByMsgId, setMetaOpenByMsgId] = useState<
    Record<string, boolean>
  >({});
  const [draftGateComment, setDraftGateComment] = useState<
    Record<string, string>
  >({});

  const handleCopyMessage = async (message: WorkspaceMessage) => {
    try {
      await navigator.clipboard.writeText(message.content);
    } catch {
      // Clipboard fallback
    }
    setCopiedMsgId(message.message_id);
    window.setTimeout(() => {
      setCopiedMsgId((prev) => (prev === message.message_id ? null : prev));
    }, 1600);
  };

  const toggleMessageMeta = (messageId: string) => {
    setMetaOpenByMsgId((prev) => ({ ...prev, [messageId]: !prev[messageId] }));
  };

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages.length, messages[messages.length - 1]?.content]);

  const modeSubheader = (
    <div
      aria-label="Chat and Bot Room bar"
      className={`shrink-0 px-3 sm:px-6 py-2 border-b border-[#30332E]/70 bg-[#0B0D0C] items-center justify-between gap-2 ${
        chatMode === "room" ? "flex flex-wrap" : "hidden sm:flex sm:flex-wrap"
      }`}
    >
      {/* 1-on-1 Session vs Bot Room Toggle */}
      <div
        role="group"
        aria-label="Conversation mode"
        className="inline-flex rounded-lg border border-[#30332E] bg-[#080A09] p-0.5 shrink-0"
      >
        <button
          type="button"
          onClick={() => onChatModeChange("session")}
          aria-pressed={chatMode === "session"}
          className={`h-6 px-2.5 rounded-md text-[11px] font-medium inline-flex items-center gap-1.5 transition-colors ${
            chatMode === "session"
              ? "bg-[#1A1C1A] text-[#F3EEDF]"
              : "text-[#82877D] hover:text-[#DFDCD0]"
          }`}
        >
          <MessageSquare className="w-3 h-3 text-[#87C9AB] shrink-0" />
          <span>1-on-1 Session</span>
        </button>
        <button
          type="button"
          onClick={() => onChatModeChange("room")}
          aria-pressed={chatMode === "room"}
          className={`h-6 px-2.5 rounded-md text-[11px] font-medium inline-flex items-center gap-1.5 transition-colors ${
            chatMode === "room"
              ? "bg-[#24160B] text-[#FF790F]"
              : "text-[#82877D] hover:text-[#DFDCD0]"
          }`}
        >
          <Users className="w-3 h-3 shrink-0" />
          <span>Bot Room</span>
        </button>
      </div>

      {/* Multi-AI Avatar Header when Bot Room is active, or Work ID chip in 1-on-1 */}
      {chatMode === "room" ? (
        <div
          aria-label="Active Bot Room members"
          className="flex flex-wrap sm:flex-nowrap items-center gap-1 sm:gap-1.5 max-w-full"
        >
          {BOT_ROOM_MEMBERS.map((bot) => (
            <button
              key={bot.handle}
              type="button"
              onClick={() => onInsertBotMention(bot.handle)}
              title={`${bot.name} (${bot.role}) · ${bot.model} — click to @mention`}
              className={`h-6 pl-1 pr-1.5 sm:pr-2 rounded-full border text-[10px] sm:text-[10.5px] font-mono inline-flex items-center gap-1 sm:gap-1.5 whitespace-nowrap shrink-0 transition-opacity hover:opacity-90 ${bot.accentBg} ${bot.accentText}`}
            >
              <span className="h-3.5 w-3.5 sm:h-4 sm:w-4 rounded-full bg-[#080A09]/80 text-[8.5px] sm:text-[9px] font-bold inline-flex items-center justify-center shrink-0">
                {bot.initials}
              </span>
              <span>{bot.handle}</span>
            </button>
          ))}
        </div>
      ) : (
        <div className="hidden sm:flex items-center gap-2 text-[11px] font-mono text-[#82877D] min-w-0">
          <span className="truncate text-[#A8ACA3]">
            {activeSession?.title ?? "New Session"}
          </span>
          <span>·</span>
          <span className="tabular-nums shrink-0">
            {activeSession?.work_id ?? activeEpoch}
          </span>
        </div>
      )}
    </div>
  );

  if (messages.length === 0) {
    return (
      <div className="flex-1 min-h-0 flex flex-col">
        {modeSubheader}
        <div className="flex-1 min-h-0 overflow-y-auto px-4 sm:px-6 flex flex-col items-center">
          {/* ── MOBILE SERENE EMPTY STATE (< sm): Airy, calm, Kilo-inspired ── */}
          <div className="sm:hidden w-full max-w-md my-auto py-5 flex flex-col items-center text-center">
            <BrandMark size={40} />

            <h1 className="mt-4 font-display text-[21px] leading-tight font-semibold tracking-tight text-[#F3EEDF] text-balance">
              {chatMode === "room"
                ? "Council & Audit Bot Room"
                : "What would you like to work on?"}
            </h1>

            {/* Single Clean Clickable "Run on" Context Selector */}
            <button
              type="button"
              onClick={onOpenMobileContextSheet}
              className="mt-4 h-9 px-3.5 rounded-full border border-[#282B27] bg-[#121413] hover:bg-[#191C1A] inline-flex items-center gap-2 text-xs text-[#DFDCD0] max-w-full transition-colors"
            >
              <FolderGit2 className="w-3.5 h-3.5 text-[#87C9AB] shrink-0" />
              <span className="font-medium text-[#F3EEDF] truncate">
                {activeWorkspace?.name ?? "RONSHO-AIOS"}
              </span>
              <span className="text-[#4B5048]">·</span>
              <span className="font-mono text-[11px] text-[#82877D] truncate">
                {activeBranch}
              </span>
              <ChevronDown className="w-3.5 h-3.5 text-[#82877D] shrink-0" />
            </button>

            {/* Concise 1-line Quick Prompts (zero heavy stacked card wall) */}
            <div className="mt-5 w-full flex flex-wrap items-center justify-center gap-2">
              {STARTER_PROMPTS.map((item) => (
                <button
                  key={item.title}
                  type="button"
                  onClick={() => onSelectStarterPrompt(item.prompt)}
                  className="h-8 px-3 rounded-xl border border-[#252824] bg-[#101211] hover:bg-[#1A1C1A] text-[12px] text-[#A8ACA3] hover:text-[#F3EEDF] inline-flex items-center gap-1.5 transition-colors"
                >
                  <span>{item.title}</span>
                  <ArrowUpRight className="w-3 h-3 text-[#FF790F] shrink-0" />
                </button>
              ))}
            </div>
          </div>

          {/* ── DESKTOP EMPTY STATE (>= sm): Full Sovereign Context + 3 Starter Cards ── */}
          <div className="hidden sm:flex w-full max-w-[700px] my-auto py-8 flex-col items-center text-center">
            <div className="shrink-0">
              <BrandMark size={46} />
            </div>

            <h1 className="mt-5 font-display text-[26px] font-semibold tracking-tight text-[#F3EEDF] text-balance">
              {chatMode === "room"
                ? "Council & Audit Bot Room"
                : "What should we work on in RON-SHO Workspace?"}
            </h1>

            {/* Execution Context Bar */}
            <div
              aria-label="Execution Context Bar"
              className="mt-5 w-full rounded-xl border border-[#30332E] bg-[#101211] px-3.5 py-2.5 flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1.5 text-[11.5px]"
            >
              <span className="text-[#82877D]">
                Workspace{" "}
                <span className="font-mono text-[#F3EEDF]">
                  {activeWorkspace?.name ?? "RONSHO-AIOS"}
                </span>
              </span>
              <span className="text-[#30332E]" aria-hidden="true">
                /
              </span>
              <span className="text-[#82877D]">
                Branch{" "}
                <span className="font-mono text-[#A8ACA3]">{activeBranch}</span>
              </span>
              <span className="text-[#30332E]" aria-hidden="true">
                /
              </span>
              <span className="text-[#82877D]">
                Mode{" "}
                <span className="font-mono text-[#FF790F] capitalize">
                  {activeMode}
                </span>
              </span>
              <span className="text-[#30332E]" aria-hidden="true">
                /
              </span>
              <span className="text-[#82877D]">
                Model{" "}
                <span className="font-mono text-[#87C9AB]">
                  {activeModel?.label ?? "Auto (Quota Saver)"}
                </span>
              </span>
              <span className="text-[#30332E]" aria-hidden="true">
                /
              </span>
              <span className="font-mono tabular-nums text-[#82877D]">
                {activeSession?.work_id ?? activeEpoch}
              </span>
            </div>

            {/* Starter Actions */}
            <div className="mt-6 w-full grid grid-cols-3 gap-2.5 text-left">
              {STARTER_PROMPTS.map((item) => (
                <button
                  key={item.title}
                  type="button"
                  onClick={() => onSelectStarterPrompt(item.prompt)}
                  className="group p-3 rounded-xl border border-[#30332E] bg-[#101211] hover:bg-[#1A1C1A] hover:border-[#444942] transition-colors focus-visible:outline-2 focus-visible:outline-[#FF790F]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-[#F3EEDF]">
                      {item.title}
                    </span>
                    <ArrowUpRight
                      className="w-3.5 h-3.5 text-[#82877D] group-hover:text-[#FF790F] shrink-0 transition-colors"
                      aria-hidden="true"
                    />
                  </div>
                  <p className="mt-1.5 text-[12px] text-[#82877D] line-clamp-2 leading-relaxed">
                    {item.prompt}
                  </p>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 min-h-0 flex flex-col">
      {modeSubheader}
      <div
        className="flex-1 overflow-y-auto px-3.5 sm:px-6 py-4 sm:py-5"
        aria-live="polite"
        data-testid="chat-stream"
      >
        <div className="max-w-3xl mx-auto space-y-5 sm:space-y-6 min-w-0">
        {messages.map((message) => {
          const isUser = message.role === "user";
          const failover = message.run_id
            ? failoverByRunId[message.run_id]
            : undefined;
          const isMessageStreaming =
            !isUser && message.status === "RUNNING" && isRunning;
          const showActionBar =
            !isUser && message.status === "DONE" && Boolean(message.content);
          const showRunSteps = showActionBar && hasStepPlan(message.content);
          const decision = decisionByMessageId[message.message_id];

          if (isUser) {
            return (
              <article key={message.message_id} className="flex justify-end">
                <div className="max-w-[85%] rounded-xl border border-[#30332E] bg-[#1A1C1A] px-4 py-3 text-[14.5px] leading-relaxed text-[#F3EEDF]">
                  <p className="whitespace-pre-wrap break-words">
                    {message.content}
                  </p>
                </div>
              </article>
            );
          }

          return (
            <article
              key={message.message_id}
              className="space-y-2 pb-5 border-b border-[#30332E]/50 last:border-b-0"
            >
              {/* Failover notice if failover_from occurred */}
              {failover && (
                <div
                  role="status"
                  className="mb-2.5 rounded-lg border border-[#6B4A16] bg-[#1B140B] px-3 py-2 flex items-center gap-2 text-xs text-[#F5B942]"
                >
                  <AlertTriangle
                    className="w-3.5 h-3.5 shrink-0"
                    aria-hidden="true"
                  />
                  <span>
                    Quota failover active: routed from{" "}
                    <strong className="font-medium text-[#F3EEDF]">
                      {failover.from}
                    </strong>{" "}
                    to{" "}
                    <strong className="font-medium text-[#87C9AB]">
                      {failover.to}
                    </strong>
                    .
                  </span>
                </div>
              )}

              {/* Collapsible Reasoning Trace (<think>) */}
              {message.reasoning_trace !== null &&
                message.reasoning_trace !== undefined && (
                  <ReasoningAccordion
                    trace={message.reasoning_trace}
                    isStreaming={
                      isMessageStreaming && message.content.length === 0
                    }
                  />
                )}

              {/* Markdown Assistant Reply */}
              {message.content ? (
                <div className="relative">
                  <MarkdownRenderer content={message.content} />
                  {isMessageStreaming && (
                    <span
                      className="inline-block w-1.5 h-4 ml-1 align-middle bg-[#FF790F] animate-pulse"
                      aria-hidden="true"
                    />
                  )}
                </div>
              ) : isMessageStreaming ? (
                <p className="text-sm text-[#82877D] font-mono">
                  Awaiting harness stream…
                </p>
              ) : message.status === "CANCELLED" ? (
                <p className="text-sm text-[#82877D] italic">
                  Run cancelled before output tokens arrived.
                </p>
              ) : null}

              {/* Clickable Plan Run Pills + Inline Sovereign Approval Gate Card */}
              {showActionBar && (
                <div className="pt-2 space-y-2.5">
                  {showRunSteps && (
                    <div
                      role="group"
                      aria-label="Execution step actions"
                      className="flex flex-wrap items-center gap-1.5"
                    >
                      <button
                        type="button"
                        disabled={isRunning}
                        onClick={() => onMessageAction(message, "RUN_A1")}
                        className="h-7 px-2.5 rounded-md border border-[#FF790F]/45 bg-[#24160B] hover:bg-[#311D0D] text-[11px] font-mono font-semibold text-[#FF790F] inline-flex items-center gap-1 whitespace-nowrap transition-colors disabled:opacity-45"
                      >
                        <Play className="w-2.5 h-2.5 fill-current" />
                        RUN A1
                      </button>
                      <button
                        type="button"
                        disabled={isRunning}
                        onClick={() => onMessageAction(message, "RUN_A2")}
                        className="h-7 px-2.5 rounded-md border border-[#30332E] bg-[#101211] hover:bg-[#1A1C1A] text-[11px] font-mono font-medium text-[#F3EEDF] inline-flex items-center gap-1 whitespace-nowrap transition-colors disabled:opacity-45"
                      >
                        <Play className="w-2.5 h-2.5 fill-current text-[#FF790F]" />
                        RUN A2
                      </button>
                      <button
                        type="button"
                        disabled={isRunning}
                        onClick={() => onMessageAction(message, "RUN_ALL")}
                        className="h-7 px-2.5 rounded-md border border-[#87C9AB]/40 bg-[#164E3F]/50 hover:bg-[#164E3F]/80 text-[11px] font-mono font-semibold text-[#87C9AB] inline-flex items-center gap-1 whitespace-nowrap transition-colors disabled:opacity-45"
                      >
                        <Play className="w-2.5 h-2.5 fill-current" />
                        RUN ALL
                      </button>
                    </div>
                  )}

                  {/* Inline Sovereign Approval Gate Card */}
                  <div
                    role="region"
                    aria-label="Sovereign Approval Gate"
                    className="rounded-xl border border-[#30332E] bg-[#101211] p-3 space-y-2.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-mono font-semibold text-[#FF790F]">
                        <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
                        Sovereign Approval Gate
                      </span>
                      <span className="font-mono text-[10.5px] text-[#82877D]">
                        {decision
                          ? `Decision: ${decision}`
                          : "Guardrail check · sensitive action"}
                      </span>
                    </div>

                    <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                      <input
                        type="text"
                        value={
                          draftGateComment[message.message_id] ??
                          gateCommentByMessageId[message.message_id] ??
                          ""
                        }
                        onChange={(e) =>
                          setDraftGateComment((prev) => ({
                            ...prev,
                            [message.message_id]: e.target.value,
                          }))
                        }
                        placeholder="Optional comment or guardrail note..."
                        aria-label="Approval gate comment"
                        className="flex-1 min-w-0 h-8 px-2.5 rounded-lg bg-[#080A09] border border-[#30332E] text-xs text-[#F3EEDF] placeholder:text-[#82877D] focus:outline-none focus:border-[#FF790F]/70"
                      />

                      <div className="grid grid-cols-3 sm:flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            onMessageAction(
                              message,
                              "ACCEPT",
                              draftGateComment[message.message_id] ??
                                gateCommentByMessageId[message.message_id]
                            )
                          }
                          aria-pressed={decision === "ACCEPTED"}
                          className={`h-8 px-2 sm:px-2.5 rounded-lg border text-xs font-medium inline-flex items-center justify-center gap-1 whitespace-nowrap transition-colors ${
                            decision === "ACCEPTED"
                              ? "bg-[#164E3F] border-[#87C9AB]/50 text-[#87C9AB]"
                              : "bg-[#164E3F]/30 border-[#87C9AB]/35 text-[#87C9AB] hover:bg-[#164E3F]/60"
                          }`}
                        >
                          <Check className="w-3.5 h-3.5 shrink-0" />
                          {decision === "ACCEPTED" ? "Accepted" : "Accept"}
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            onMessageAction(
                              message,
                              "REJECT",
                              draftGateComment[message.message_id] ??
                                gateCommentByMessageId[message.message_id]
                            )
                          }
                          aria-pressed={decision === "REJECTED"}
                          className={`h-8 px-2 sm:px-2.5 rounded-lg border text-xs font-medium inline-flex items-center justify-center gap-1 whitespace-nowrap transition-colors ${
                            decision === "REJECTED"
                              ? "bg-[#2A1212] border-[#7F1D1D] text-[#FCA5A5]"
                              : "bg-[#080A09] border-[#30332E] text-[#A8ACA3] hover:text-[#FCA5A5] hover:border-[#7F1D1D]"
                          }`}
                        >
                          <X className="w-3.5 h-3.5 shrink-0" />
                          {decision === "REJECTED" ? "Rejected" : "Reject"}
                        </button>

                        <button
                          type="button"
                          onClick={() => onMessageAction(message, "REVIEW")}
                          className="h-8 px-2 sm:px-2.5 rounded-lg border border-[#30332E] bg-[#080A09] hover:bg-[#1A1C1A] text-xs font-medium text-[#A8ACA3] hover:text-[#F3EEDF] inline-flex items-center justify-center gap-1 whitespace-nowrap transition-colors"
                        >
                          <GitCompare className="w-3.5 h-3.5 text-[#87C9AB] shrink-0" />
                          Review
                        </button>
                      </div>
                    </div>

                    {gateCommentByMessageId[message.message_id] && (
                      <div className="text-[11px] font-mono text-[#87C9AB]">
                        Note recorded: &ldquo;
                        {gateCommentByMessageId[message.message_id]}&rdquo;
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Clickable Inline Source Chips [1][2] -> Opens Sources Tab */}
              <div className="pt-1.5 flex flex-wrap items-center gap-1.5 text-[11px]">
                <span className="text-[#82877D] font-medium mr-1">Sources</span>
                {message.sources && message.sources.length > 0 ? (
                  message.sources.map((src, idx) => {
                    const Icon =
                      src.kind === "web"
                        ? Globe
                        : src.kind === "memory"
                        ? Database
                        : FileCode2;
                    return (
                      <button
                        key={src.id}
                        type="button"
                        onClick={() => onSelectSourceChip(src)}
                        title={`Inspect citation [${idx + 1}]: ${src.path || src.url || src.title}`}
                        className="h-6 px-2 rounded-md border border-[#30332E] bg-[#101211] hover:bg-[#1A1C1A] hover:border-[#FF790F]/50 inline-flex items-center gap-1 font-mono text-[#DFDCD0] hover:text-[#F3EEDF] transition-colors max-w-full"
                      >
                        <span className="text-[#FF790F] font-semibold tabular-nums">
                          [{idx + 1}]
                        </span>
                        <Icon
                          className="w-3 h-3 text-[#87C9AB] shrink-0"
                          aria-hidden="true"
                        />
                        <span className="truncate max-w-[170px] sm:max-w-none">
                          {src.title}
                        </span>
                      </button>
                    );
                  })
                ) : (
                  <span className="font-mono text-[#82877D]">
                    Inline Source Chips · click citations to inspect
                  </span>
                )}
              </div>

              {/* Message Action Bar (Copy, Bookmark, View Reasoning/Meta) + Subtle Metadata Footer */}
              <div className="pt-1.5 flex flex-wrap items-center justify-between gap-2">
                <footer className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] font-mono tabular-nums text-[#82877D]">
                  <span>{message.provider || "Harness"}</span>
                  <span aria-hidden="true">·</span>
                  <span className="text-[#A8ACA3]">
                    {message.model_id || "auto"}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {message.latency_ms != null
                      ? `${message.latency_ms.toLocaleString()}ms`
                      : "—"}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {message.tokens_out != null
                      ? `${message.tokens_out} tok`
                      : "—"}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span
                    className={
                      message.status === "DONE"
                        ? "text-[#87C9AB]"
                        : message.status === "CANCELLED"
                        ? "text-[#F5B942]"
                        : message.status === "ERROR"
                        ? "text-[#EF4444]"
                        : "text-[#FF790F]"
                    }
                  >
                    {message.status}
                  </span>
                </footer>

                <div
                  role="group"
                  aria-label="Message actions"
                  className="flex items-center gap-1 shrink-0"
                >
                  <button
                    type="button"
                    onClick={() => void handleCopyMessage(message)}
                    title="Copy response"
                    aria-label="Copy response"
                    className="h-7 px-2 rounded-md text-[11px] text-[#82877D] hover:text-[#F3EEDF] hover:bg-[#1A1C1A] inline-flex items-center gap-1 transition-colors"
                  >
                    {copiedMsgId === message.message_id ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-[#87C9AB]" />
                        <span className="text-[#87C9AB] font-mono">Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">Copy</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => onToggleMessageBookmark(message.message_id)}
                    aria-pressed={Boolean(bookmarkedMessageIds[message.message_id])}
                    title={
                      bookmarkedMessageIds[message.message_id]
                        ? "Remove bookmark"
                        : "Bookmark message"
                    }
                    aria-label={
                      bookmarkedMessageIds[message.message_id]
                        ? "Remove message bookmark"
                        : "Bookmark message"
                    }
                    className={`h-7 px-2 rounded-md text-[11px] inline-flex items-center gap-1 transition-colors ${
                      bookmarkedMessageIds[message.message_id]
                        ? "text-[#FF790F] bg-[#24160B]"
                        : "text-[#82877D] hover:text-[#F3EEDF] hover:bg-[#1A1C1A]"
                    }`}
                  >
                    <Bookmark
                      className={`w-3.5 h-3.5 ${
                        bookmarkedMessageIds[message.message_id]
                          ? "fill-current"
                          : ""
                      }`}
                    />
                    <span className="hidden sm:inline">
                      {bookmarkedMessageIds[message.message_id]
                        ? "Saved"
                        : "Bookmark"}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => toggleMessageMeta(message.message_id)}
                    aria-expanded={Boolean(metaOpenByMsgId[message.message_id])}
                    title="View Reasoning and Execution Metadata"
                    aria-label="View Reasoning and Meta"
                    className={`h-7 px-2 rounded-md text-[11px] inline-flex items-center gap-1 transition-colors ${
                      metaOpenByMsgId[message.message_id]
                        ? "text-[#87C9AB] bg-[#164E3F]/35"
                        : "text-[#82877D] hover:text-[#F3EEDF] hover:bg-[#1A1C1A]"
                    }`}
                  >
                    <Info className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Reasoning/Meta</span>
                  </button>
                </div>
              </div>

              {/* Expandable Reasoning & Execution Meta Drawer */}
              {metaOpenByMsgId[message.message_id] && (
                <div
                  aria-label="Reasoning and execution metadata"
                  className="mt-2 rounded-lg border border-[#30332E] bg-[#101211] p-3 space-y-2.5 text-[11px] font-mono"
                >
                  <dl className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    <div>
                      <dt className="text-[#82877D]">Run ID</dt>
                      <dd className="text-[#F3EEDF] truncate">
                        {message.run_id ?? "—"}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[#82877D]">Provider</dt>
                      <dd className="text-[#87C9AB] truncate">
                        {message.provider ?? "Harness"}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[#82877D]">Latency / Out</dt>
                      <dd className="text-[#F3EEDF] tabular-nums">
                        {message.latency_ms != null
                          ? `${message.latency_ms}ms`
                          : "—"}{" "}
                        ·{" "}
                        {message.tokens_out != null
                          ? `${message.tokens_out} tok`
                          : "—"}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[#82877D]">Timestamp (UTC)</dt>
                      <dd className="text-[#A8ACA3] tabular-nums truncate">
                        {message.created_at_utc.replace("T", " ").slice(0, 19)}
                      </dd>
                    </div>
                  </dl>
                  {message.reasoning_trace && (
                    <div className="pt-2 border-t border-[#30332E]/70">
                      <div className="text-[10.5px] text-[#82877D] mb-1">
                        Reasoning Trace (&lt;think&gt;)
                      </div>
                      <pre className="whitespace-pre-wrap text-[11px] text-[#A8ACA3] bg-[#080A09] border border-[#30332E]/60 rounded p-2 leading-relaxed">
                        {message.reasoning_trace}
                      </pre>
                    </div>
                  )}
                </div>
              )}
            </article>
          );
        })}
        <div ref={bottomRef} />
      </div>
      </div>
    </div>
  );
};
