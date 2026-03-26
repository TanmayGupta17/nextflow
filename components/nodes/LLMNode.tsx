// components/nodes/LLMNode.tsx
"use client";
import { memo, useCallback } from "react";
import { NodeProps, Handle, Position } from "reactflow";
import { LLMNodeData, GEMINI_MODELS } from "@/types";
import { useWorkflowStore } from "@/store/workflowStore";
import NodeStatusBadge from "./NodeStatusBadge";
import NodeLabelEditor from "./NodeLabelEditor";
import { Brain } from "lucide-react";

function LLMNode({ id, data, selected }: NodeProps<LLMNodeData>) {
  const updateNodeData = useWorkflowStore((s) => s.updateNodeData);
  const edges = useWorkflowStore((s) => s.edges);

  const isConnected = useCallback(
    (handleId: string) => edges.some((e) => e.target === id && e.targetHandle === handleId),
    [edges, id]
  );

  const set = useCallback(
    (key: keyof LLMNodeData, val: string) => updateNodeData(id, { [key]: val }),
    [id, updateNodeData]
  );

  return (
    <div className={`nf-node ${selected ? "selected" : ""} ${data.status === "running" ? "node-running" : ""} ${data.status === "success" ? "node-success" : ""} ${data.status === "error" ? "node-error" : ""}`}>
      <div className="nf-node-header">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-md bg-purple-500/20 flex items-center justify-center">
            <Brain size={12} className="text-purple-400" />
          </div>
          <NodeLabelEditor nodeId={id} label={data.label} fallback="Run LLM" />
        </div>
        <NodeStatusBadge status={data.status} />
      </div>

      <div className="nf-node-body">
        <div className="text-[10px] text-text-muted bg-bg-tertiary border border-border rounded px-2 py-1">
          Ports: <span className="text-blue-400">system/user = text</span>, <span className="text-green-400">images = image</span>
        </div>

        {/* Model selector */}
        <div>
          <div className="nf-label">Model</div>
          <select
            value={data.model || "gemini-2.0-flash"}
            onChange={(e) => set("model", e.target.value)}
            className="w-full bg-bg-tertiary border border-border rounded-md px-2 py-1.5 text-text-primary text-xs focus:border-accent-purple focus:outline-none"
          >
            {GEMINI_MODELS.map((m) => (
              <option key={m.id} value={m.id}>{m.label}</option>
            ))}
          </select>
        </div>

        {/* System Prompt */}
        <div>
          <div className="nf-label flex items-center gap-1">
            System Prompt
            {isConnected("system_prompt") && (
              <span className="text-blue-400 text-xs">(connected)</span>
            )}
          </div>
          <textarea
            value={data.systemPrompt || ""}
            onChange={(e) => set("systemPrompt", e.target.value)}
            disabled={isConnected("system_prompt")}
            rows={2}
            placeholder="Optional system instructions..."
            className="w-full bg-bg-tertiary border border-border rounded-md px-2 py-1.5 text-text-primary text-xs resize-none focus:border-accent-purple focus:outline-none disabled:opacity-40 disabled:cursor-not-allowed"
          />
        </div>

        {/* User Message */}
        <div>
          <div className="nf-label flex items-center gap-1">
            User Message
            {isConnected("user_message") && (
              <span className="text-blue-400 text-xs">(connected)</span>
            )}
          </div>
          <textarea
            value={data.userMessage || ""}
            onChange={(e) => set("userMessage", e.target.value)}
            disabled={isConnected("user_message")}
            rows={3}
            placeholder="Enter your prompt..."
            className="w-full bg-bg-tertiary border border-border rounded-md px-2 py-1.5 text-text-primary text-xs resize-none focus:border-accent-purple focus:outline-none disabled:opacity-40 disabled:cursor-not-allowed"
          />
        </div>

        {/* Output */}
        {data.output && (
          <div>
            <div className="nf-label">Output</div>
            <div className="nf-output-preview nowheel nodrag">{data.output}</div>
          </div>
        )}
        {data.status === "error" && (
          <div className="text-red-400 text-xs bg-red-500/10 rounded p-2">
            Execution failed. Check console.
          </div>
        )}
      </div>

      {/* Input handles */}
      <Handle type="target" position={Position.Left} id="system_prompt"
        style={{ top: "35%", background: "#3b82f6" }} data-handletype="text" />
      <Handle type="target" position={Position.Left} id="user_message"
        style={{ top: "60%", background: "#3b82f6" }} data-handletype="text" />
      <Handle type="target" position={Position.Left} id="images"
        style={{ top: "80%", background: "#22c55e" }} data-handletype="image" />

      {/* Output handle */}
      <Handle type="source" position={Position.Right} id="output"
        data-handletype="text" style={{ background: "#8b5cf6" }} />
    </div>
  );
}

export default memo(LLMNode);
