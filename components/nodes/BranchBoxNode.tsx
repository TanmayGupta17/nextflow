"use client";
import { memo, useCallback } from "react";
import { NodeProps } from "reactflow";
import { BranchBoxNodeData } from "@/types";
import { useWorkflowStore } from "@/store/workflowStore";
import NodeLabelEditor from "./NodeLabelEditor";

function BranchBoxNode({ id, data, selected }: NodeProps<BranchBoxNodeData>) {
    const updateNodeData = useWorkflowStore((s) => s.updateNodeData);

    const setNum = useCallback(
        (key: "width" | "height", val: number) => {
            updateNodeData(id, { [key]: Math.max(120, val || 120) });
        },
        [id, updateNodeData]
    );

    return (
        <div
            className={`rounded-xl border-2 border-dashed ${selected ? "border-accent-purple" : "border-border"} bg-bg-card/20`}
            style={{ width: data.width || 360, height: data.height || 220 }}
        >
            <div className="flex items-center justify-between px-3 py-2 bg-bg-card/60 border-b border-border">
                <NodeLabelEditor nodeId={id} label={data.label} fallback="Branch A" />
                <span className="text-[10px] text-text-muted">Group</span>
            </div>

            <div className="p-2 flex gap-2 items-end">
                <div className="flex flex-col gap-1">
                    <span className="text-[10px] text-text-muted">W</span>
                    <input
                        type="number"
                        min={120}
                        value={data.width || 360}
                        onChange={(e) => setNum("width", parseInt(e.target.value, 10))}
                        className="w-16 bg-bg-tertiary border border-border rounded px-1.5 py-1 text-xs"
                    />
                </div>
                <div className="flex flex-col gap-1">
                    <span className="text-[10px] text-text-muted">H</span>
                    <input
                        type="number"
                        min={120}
                        value={data.height || 220}
                        onChange={(e) => setNum("height", parseInt(e.target.value, 10))}
                        className="w-16 bg-bg-tertiary border border-border rounded px-1.5 py-1 text-xs"
                    />
                </div>
                <span className="text-[10px] text-text-muted">Use as Branch box</span>
            </div>
        </div>
    );
}

export default memo(BranchBoxNode);
