// components/sidebar/RightSidebar.tsx
"use client";
import { useState } from "react";
import { useWorkflowStore } from "@/store/workflowStore";
import { formatTimestamp, formatDuration } from "@/lib/utils";
import { WorkflowRunEntry, NodeRunResult, FlowNode } from "@/types";
import {
  History,
  ChevronRight,
  ChevronLeft,
  CheckCircle2,
  XCircle,
  AlertCircle,
  ChevronDown,
  ChevronUp,
} from "lucide-react";

function RunEntry({
  run,
  nodeNameById,
}: {
  run: WorkflowRunEntry;
  nodeNameById: Record<string, string>;
}) {
  const [expanded, setExpanded] = useState(false);

  const statusIcon =
    run.status === "success" ? (
      <CheckCircle2 size={12} className="text-green-400" />
    ) : run.status === "failed" ? (
      <XCircle size={12} className="text-red-400" />
    ) : (
      <AlertCircle size={12} className="text-yellow-400" />
    );

  const statusColor =
    run.status === "success"
      ? "text-green-400"
      : run.status === "failed"
        ? "text-red-400"
        : "text-yellow-400";

  return (
    <div className="border border-border rounded-lg overflow-hidden">
      <button
        onClick={() => setExpanded((p) => !p)}
        className="w-full flex items-start gap-2 p-3 hover:bg-bg-hover text-left transition-colors"
      >
        <div className="mt-0.5">{statusIcon}</div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <span className={`text-xs font-medium capitalize ${statusColor}`}>
              {run.status}
            </span>
            {run.duration && (
              <span className="text-text-muted text-xs">{formatDuration(run.duration)}</span>
            )}
          </div>
          <div className="text-text-muted text-xs mt-0.5 truncate">
            {formatTimestamp(run.timestamp)}
          </div>
          <div className="text-text-dim text-xs mt-0.5 capitalize">
            Scope: {run.scope}
          </div>
        </div>
        <div className="text-text-muted mt-0.5">
          {expanded ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
        </div>
      </button>

      {expanded && Object.keys(run.nodeResults).length > 0 && (
        <div className="border-t border-border px-3 py-2 bg-bg-card">
          <div className="text-text-muted text-xs mb-2 uppercase tracking-wider">Node Results</div>
          <div className="flex flex-col gap-1.5">
            {Object.entries(run.nodeResults).map(([nodeId, result]) => {
              const r = result as NodeRunResult;
              const outputText = r.output !== undefined ? String(r.output) : "";
              const errorText = r.error ? String(r.error) : "";
              return (
                <div key={nodeId} className="flex flex-col gap-0.5">
                  <div className="flex items-center justify-between">
                    <span
                      className="text-text-secondary text-xs font-mono truncate max-w-[120px]"
                      title={nodeId}
                    >
                      {nodeNameById[nodeId] || nodeId}
                    </span>
                    <div className="flex items-center gap-1">
                      {r.duration && (
                        <span className="text-text-dim text-xs">{formatDuration(r.duration)}</span>
                      )}
                      {r.status === "success" ? (
                        <CheckCircle2 size={10} className="text-green-400" />
                      ) : (
                        <XCircle size={10} className="text-red-400" />
                      )}
                    </div>
                  </div>
                  {outputText && (
                    <details className="pl-2">
                      <summary className="cursor-pointer text-text-dim text-xs font-mono">
                        Output
                      </summary>
                      <div className="text-text-dim text-xs font-mono mt-1 whitespace-pre-wrap break-words max-h-32 overflow-y-auto">
                        {outputText}
                      </div>
                    </details>
                  )}
                  {errorText && (
                    <details className="pl-2">
                      <summary className="cursor-pointer text-red-400 text-xs">
                        Error
                      </summary>
                      <div className="text-red-400 text-xs mt-1 whitespace-pre-wrap break-words max-h-40 overflow-y-auto">
                        {errorText}
                      </div>
                    </details>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

export default function RightSidebar() {
  const { isHistoryOpen, toggleHistory, runHistory, nodes } = useWorkflowStore();

  const nodeNameById = (nodes as FlowNode[]).reduce<Record<string, string>>((acc, n) => {
    acc[n.id] = n.data.label || n.id;
    return acc;
  }, {});

  return (
    <aside
      className="relative flex flex-col h-full border-l border-border transition-all duration-300 bg-bg-secondary"
      style={{ width: isHistoryOpen ? 240 : 48 }}
    >
      {/* Toggle */}
      <button
        onClick={toggleHistory}
        className="absolute -left-3 top-6 z-20 w-6 h-6 rounded-full bg-bg-tertiary border border-border flex items-center justify-center text-text-muted hover:text-text-primary transition-colors"
      >
        {isHistoryOpen ? <ChevronRight size={12} /> : <ChevronLeft size={12} />}
      </button>

      {isHistoryOpen ? (
        <>
          <div className="p-4 pb-3 border-b border-border">
            <div className="flex items-center gap-2">
              <History size={14} className="text-accent-purple" />
              <span className="text-text-primary font-semibold text-sm">History</span>
              {runHistory.length > 0 && (
                <span className="ml-auto bg-bg-tertiary text-text-muted text-xs px-2 py-0.5 rounded-full">
                  {runHistory.length}
                </span>
              )}
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-3">
            {runHistory.length === 0 ? (
              <div className="flex flex-col items-center gap-3 py-8 text-center">
                <div className="w-10 h-10 rounded-full bg-bg-tertiary flex items-center justify-center">
                  <History size={18} className="text-text-muted" />
                </div>
                <div className="text-text-muted text-xs">
                  No runs yet. Execute the workflow to see history.
                </div>
              </div>
            ) : (
              <div className="flex flex-col gap-2">
                {runHistory.map((run) => (
                  <RunEntry key={run.id} run={run} nodeNameById={nodeNameById} />
                ))}
              </div>
            )}
          </div>
        </>
      ) : (
        <div className="flex flex-col items-center pt-14 gap-2">
          <button
            onClick={toggleHistory}
            title="Workflow History"
            className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-bg-hover text-text-muted hover:text-text-primary transition-colors relative"
          >
            <History size={16} />
            {runHistory.length > 0 && (
              <span className="absolute -top-1 -right-1 w-4 h-4 bg-accent-purple text-white text-xs rounded-full flex items-center justify-center">
                {Math.min(runHistory.length, 9)}
              </span>
            )}
          </button>
        </div>
      )}
    </aside>
  );
}
