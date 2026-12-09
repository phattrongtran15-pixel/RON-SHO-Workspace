import React, { useEffect, useRef, useState } from "react";
import {
  ChevronDown,
  ChevronRight,
  FileCode2,
  Database,
  Globe,
  AlertTriangle,
  ArrowUpRight,
} from "lucide-react";
import type {
  ModelDescriptor,
  SovereignMode,
  WorkspaceDescriptor,
  WorkspaceMessage,
  WorkspaceSession,
} from "../contracts/harness";
import { BrandMark } from "./BrandMark";
import { MarkdownRenderer } from "./MarkdownRenderer";

export interface FailoverNotice {
  from: string;
  to: string;
}

interface MessageListProps {
  messages: WorkspaceMessage[];
  activeSession: WorkspaceSession | null;
  activeWorkspace: WorkspaceDescriptor | undefined;
  activeBranch: string;
  activeMode: SovereignMode;
  activeModel: ModelDescriptor | undefined;
  activeEpoch: string;
  failoverByRunId: Record<string, FailoverNotice>;
  isRunning: boolean;
  onSelectStarterPrompt: (prompt: string) => void;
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
  activeSession,
  activeWorkspace,
  activeBranch,
  activeMode,
  activeModel,
  activeEpoch,
  failoverByRunId,
  isRunning,
  onSelectStarterPrompt,
}) => {
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages.length, messages[messages.length - 1]?.content]);

  if (messages.length === 0) {
    return (
      <div className="flex-1 overflow-y-auto px-4 sm:px-6 flex flex-col items-center justify-center">
        <div className="w-full max-w-[740px] py-8 flex flex-col items-center text-center">
          <BrandMark size={52} />

          <h1 className="mt-5 font-display text-2xl sm:text-[28px] font-semibold tracking-tight text-[#F3EEDF] text-balance">
            What should we work on in RON-SHO Workspace?
          </h1>

          {/* Execution Context Bar */}
          <div
            aria-label="Execution Context Bar"
            className="mt-5 w-full rounded-xl border border-[#30332E] bg-[#101211] px-3.5 py-2.5 flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1.5 text-[11.5px]"
          >
            <span className="text-[#82877D]">
              Workspace{" "}
              <span className="font-mono text-[#F3EEDF]">
                {activeWorkspace?.name ?? "ron-sho-core"}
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
          <div className="mt-6 w-full grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-left">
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
    );
  }

  return (
    <div
      className="flex-1 overflow-y-auto px-4 sm:px-6 py-5"
      aria-live="polite"
      data-testid="chat-stream"
    >
      <div className="max-w-3xl mx-auto space-y-6">
        {messages.map((message) => {
          const isUser = message.role === "user";
          const failover = message.run_id
            ? failoverByRunId[message.run_id]
            : undefined;
          const isMessageStreaming =
            !isUser && message.status === "RUNNING" && isRunning;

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
              className="space-y-2 pb-4 border-b border-[#30332E]/50 last:border-b-0"
            >
              {/* Failover notice if failover_from occurred */}
              {failover && (
                <div
                  role="status"
                  className="mb-2.5 rounded-lg border border-[#6B4A16] bg-[#1B140B] px-3 py-2 flex items-center gap-2 text-xs text-[#F5B942]"
                >
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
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
                    isStreaming={isMessageStreaming && message.content.length === 0}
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

              {/* Inline Source Chips Row (Wave 1B) */}
              <div className="pt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11.5px]">
                <span className="text-[#82877D] font-medium">Sources</span>
                {message.sources && message.sources.length > 0 ? (
                  message.sources.map((src) => {
                    const Icon =
                      src.kind === "web"
                        ? Globe
                        : src.kind === "memory"
                        ? Database
                        : FileCode2;
                    return (
                      <span
                        key={src.id}
                        title={src.path || src.url || src.title}
                        className="inline-flex items-center gap-1 font-mono text-[#A8ACA3] hover:text-[#F3EEDF] transition-colors"
                      >
                        <Icon
                          className="w-3 h-3 text-[#87C9AB]"
                          aria-hidden="true"
                        />
                        <span>{src.title}</span>
                      </span>
                    );
                  })
                ) : (
                  <span className="font-mono text-[#82877D]">
                    Inline Source Chips · Wave 1B provenance slot
                  </span>
                )}
              </div>

              {/* Subtle Unboxed Metadata Footer */}
              <footer className="pt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] font-mono tabular-nums text-[#82877D]">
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
            </article>
          );
        })}
        <div ref={bottomRef} />
      </div>
    </div>
  );
};
