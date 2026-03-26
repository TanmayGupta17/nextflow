// components/nodes/ExtractFrameNode.tsx
"use client";
import { memo, useCallback } from "react";
import { NodeProps, Handle, Position } from "reactflow";
import { ExtractFrameNodeData } from "@/types";
import { useWorkflowStore } from "@/store/workflowStore";
import NodeStatusBadge from "./NodeStatusBadge";
import NodeLabelEditor from "./NodeLabelEditor";
import { Film } from "lucide-react";

function ExtractFrameNode({ id, data, selected }: NodeProps<ExtractFrameNodeData>) {
  const updateNodeData = useWorkflowStore((s) => s.updateNodeData);
  const edges = useWorkflowStore((s) => s.edges);

  const isConnected = (handleId: string) =>
    edges.some((e) => e.target === id && e.targetHandle === handleId);

  const set = useCallback(
    (key: keyof ExtractFrameNodeData, val: string) => updateNodeData(id, { [key]: val }),
    [id, updateNodeData]
  );

  return (
    <div className={`nf-node ${selected ? "selected" : ""} ${data.status === "running" ? "node-running" : ""} ${data.status === "success" ? "node-success" : ""} ${data.status === "error" ? "node-error" : ""}`}>
      <div className="nf-node-header">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-md bg-orange-500/20 flex items-center justify-center">
            <Film size={12} className="text-orange-400" />
          </div>
          <NodeLabelEditor nodeId={id} label={data.label} fallback="Extract Frame" />
        </div>
        <NodeStatusBadge status={data.status} />
      </div>

      <div className="nf-node-body">
        <div className="text-[10px] text-text-muted bg-bg-tertiary border border-border rounded px-2 py-1">
          Ports: <span className="text-orange-400">video in</span>, <span className="text-blue-400">timestamp text in</span>, <span className="text-green-400">image out</span>
        </div>

        <div className="nf-label flex items-center gap-1">
          Video Input
          {isConnected("video_url") && <span className="text-orange-400 text-xs">(connected)</span>}
        </div>

        <div>
          <div className="nf-label">Timestamp (seconds or %)</div>
          <input
            type="text"
            value={data.timestamp || "0"}
            onChange={(e) => set("timestamp", e.target.value)}
            placeholder="e.g. 5 or 50%"
            className="bg-bg-tertiary border border-border rounded px-2 py-1.5 text-text-primary text-xs focus:border-accent-purple focus:outline-none w-full"
          />
          <div className="text-text-muted text-xs mt-1">
            Enter seconds (e.g. &quot;5&quot;) or percentage (e.g. &quot;50%&quot;)
          </div>
        </div>

        {data.output && (
          <div>
            <div className="nf-label">Extracted Frame</div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={data.output}
              alt="extracted frame"
              className="w-full h-24 object-cover rounded border border-border"
            />
          </div>
        )}
        {data.status === "error" && (
          <div className="text-red-400 text-xs bg-red-500/10 rounded p-2">Frame extraction failed.</div>
        )}
      </div>

      <Handle type="target" position={Position.Left} id="video_url"
        data-handletype="video" style={{ background: "#f97316" }} />
      <Handle type="target" position={Position.Left} id="timestamp"
        style={{ top: "70%", background: "#3b82f6" }} data-handletype="text" />
      <Handle type="source" position={Position.Right} id="output"
        data-handletype="image" style={{ background: "#22c55e" }} />
    </div>
  );
}

export default memo(ExtractFrameNode);
