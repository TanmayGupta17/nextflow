"use client";
import { useCallback, useState } from "react";
import { useWorkflowStore } from "@/store/workflowStore";
import { NodeData } from "@/types";

interface NodeLabelEditorProps {
    nodeId: string;
    label?: string;
    fallback: string;
}

export default function NodeLabelEditor({ nodeId, label, fallback }: NodeLabelEditorProps) {
    const updateNodeData = useWorkflowStore((s) => s.updateNodeData);
    const [editing, setEditing] = useState(false);
    const value = label || fallback;

    const onChange = useCallback(
        (next: string) => {
            updateNodeData(nodeId, { label: next } as Partial<NodeData>);
        },
        [nodeId, updateNodeData]
    );

    if (editing) {
        return (
            <input
                autoFocus
                value={value}
                onChange={(e) => onChange(e.target.value)}
                onBlur={() => setEditing(false)}
                onKeyDown={(e) => {
                    if (e.key === "Enter") setEditing(false);
                }}
                className="bg-bg-tertiary border border-accent-purple rounded px-1.5 py-0.5 text-text-primary text-xs font-medium w-36 focus:outline-none"
            />
        );
    }

    return (
        <button
            onClick={() => setEditing(true)}
            className="text-text-primary font-medium text-xs truncate max-w-[150px] text-left hover:text-text-secondary"
            title="Click to rename node"
        >
            {value}
        </button>
    );
}
