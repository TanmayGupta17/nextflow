// components/nodes/CropImageNode.tsx
"use client";
import { memo, useCallback } from "react";
import { NodeProps, Handle, Position } from "reactflow";
import { CropImageNodeData } from "@/types";
import { useWorkflowStore } from "@/store/workflowStore";
import NodeStatusBadge from "./NodeStatusBadge";
import NodeLabelEditor from "./NodeLabelEditor";
import { Crop } from "lucide-react";

function CropImageNode({ id, data, selected }: NodeProps<CropImageNodeData>) {
  const updateNodeData = useWorkflowStore((s) => s.updateNodeData);
  const edges = useWorkflowStore((s) => s.edges);

  const isConnected = (handleId: string) =>
    edges.some((e) => e.target === id && e.targetHandle === handleId);

  const set = useCallback(
    (key: keyof CropImageNodeData, val: number | string) =>
      updateNodeData(id, { [key]: val }),
    [id, updateNodeData]
  );

  const NumberInput = ({ label, field, value }: { label: string; field: keyof CropImageNodeData; value: number }) => (
    <div className="flex flex-col gap-1">
      <div className="nf-label">{label} (%)</div>
      <input
        type="number"
        min={0}
        max={100}
        value={value}
        onChange={(e) => set(field, parseFloat(e.target.value) || 0)}
        className="bg-bg-tertiary border border-border rounded px-2 py-1 text-text-primary text-xs focus:border-accent-purple focus:outline-none"
      />
    </div>
  );

  return (
    <div className={`nf-node ${selected ? "selected" : ""} ${data.status === "running" ? "node-running" : ""} ${data.status === "success" ? "node-success" : ""} ${data.status === "error" ? "node-error" : ""}`}>
      <div className="nf-node-header">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-md bg-green-500/20 flex items-center justify-center">
            <Crop size={12} className="text-green-400" />
          </div>
          <NodeLabelEditor nodeId={id} label={data.label} fallback="Crop Image" />
        </div>
        <NodeStatusBadge status={data.status} />
      </div>

      <div className="nf-node-body">
        <div className="nf-label flex items-center gap-1">
          Image Input
          {isConnected("image") && <span className="text-green-400 text-xs">(connected)</span>}
        </div>

        <div className="grid grid-cols-2 gap-2">
          <NumberInput label="X" field="x" value={data.x ?? 0} />
          <NumberInput label="Y" field="y" value={data.y ?? 0} />
          <NumberInput label="Width" field="width" value={data.width ?? 100} />
          <NumberInput label="Height" field="height" value={data.height ?? 100} />
        </div>

        {data.output && (
          <div>
            <div className="nf-label">Output</div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={data.output}
              alt="cropped"
              className="w-full h-24 object-cover rounded border border-border"
            />
          </div>
        )}
        {data.status === "error" && (
          <div className="text-red-400 text-xs bg-red-500/10 rounded p-2">Crop failed.</div>
        )}
      </div>

      <Handle type="target" position={Position.Left} id="image"
        data-handletype="image" style={{ background: "#22c55e" }} />
      <Handle type="source" position={Position.Right} id="output"
        data-handletype="image" style={{ background: "#22c55e" }} />
    </div>
  );
}

export default memo(CropImageNode);
