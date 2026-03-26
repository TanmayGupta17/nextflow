// components/nodes/NodeStatusBadge.tsx
"use client";
import { NodeStatus } from "@/types";
import { CheckCircle2, XCircle, Loader2 } from "lucide-react";

export default function NodeStatusBadge({ status }: { status?: NodeStatus }) {
  if (!status || status === "idle") return null;

  if (status === "running") {
    return (
      <div className="flex items-center gap-1 text-accent-purple">
        <Loader2 size={11} className="animate-spin" />
        <span className="text-xs">Running</span>
      </div>
    );
  }
  if (status === "success") {
    return (
      <div className="flex items-center gap-1 text-green-400">
        <CheckCircle2 size={11} />
        <span className="text-xs">Done</span>
      </div>
    );
  }
  if (status === "error") {
    return (
      <div className="flex items-center gap-1 text-red-400">
        <XCircle size={11} />
        <span className="text-xs">Error</span>
      </div>
    );
  }
  return null;
}
