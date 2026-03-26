// components/nodes/TextNode.tsx
"use client";
import { memo, useCallback } from "react";
import { NodeProps, Handle, Position } from "reactflow";
import { TextNodeData } from "@/types";
import { useWorkflowStore } from "@/store/workflowStore";
import NodeStatusBadge from "./NodeStatusBadge";
import NodeLabelEditor from "./NodeLabelEditor";
import { Type } from "lucide-react";

function TextNode({ id, data, selected }: NodeProps<TextNodeData>) {
  const updateNodeData = useWorkflowStore((s) => s.updateNodeData);

  const handleChange = useCallback(
    (e: React.ChangeEvent<HTMLTextAreaElement>) => {
      updateNodeData(id, { text: e.target.value });
    },
    [id, updateNodeData]
  );

  return (
    <div className={`nf-node ${selected ? "selected" : ""}`}>
      <div className="nf-node-header">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-md bg-blue-500/20 flex items-center justify-center">
            <Type size={12} className="text-blue-400" />
          </div>
          <NodeLabelEditor nodeId={id} label={data.label} fallback="Text" />
        </div>
        <NodeStatusBadge status={data.status} />
      </div>

      <div className="nf-node-body">
        <div>
          <div className="nf-label">Text Content</div>
          <textarea
            value={data.text || ""}
            onChange={handleChange}
            rows={4}
            placeholder="Enter text..."
            className="w-full bg-bg-tertiary border border-border rounded-md px-3 py-2 text-text-primary text-xs resize-none focus:border-accent-purple focus:outline-none"
          />
        </div>

        {data.output !== undefined && (
          <div>
            <div className="nf-label">Output</div>
            <div className="nf-output-preview nowheel nodrag">{data.output || data.text}</div>
          </div>
        )}
      </div>

      {/* Output handle */}
      <Handle
        type="source"
        position={Position.Right}
        id="output"
        data-handletype="text"
        style={{ background: "#3b82f6" }}
      />
    </div>
  );
}

export default memo(TextNode);
