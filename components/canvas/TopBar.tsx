// components/canvas/TopBar.tsx
"use client";
import { useState, useCallback } from "react";
import { useWorkflowStore } from "@/store/workflowStore";
import { UserButton } from "@clerk/nextjs";
import {
  Play,
  Save,
  Download,
  Upload,
  Undo2,
  Redo2,
  Zap,
  Loader2,
  CheckSquare,
} from "lucide-react";

interface TopBarProps {
  onRun: (scope: "full" | "partial" | "single", selectedIds?: string[]) => Promise<void>;
  onSave: () => Promise<void>;
  isRunning: boolean;
}

export default function TopBar({ onRun, onSave, isRunning }: TopBarProps) {
  const { workflowName, setWorkflowName, undo, redo, undoStack, redoStack, nodes, edges } =
    useWorkflowStore();
  const [saving, setSaving] = useState(false);
  const [editingName, setEditingName] = useState(false);

  const handleSave = useCallback(async () => {
    setSaving(true);
    await onSave();
    setSaving(false);
  }, [onSave]);

  const handleExport = useCallback(() => {
    const data = JSON.stringify({ nodes, edges }, null, 2);
    const blob = new Blob([data], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${workflowName.replace(/\s+/g, "-")}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }, [nodes, edges, workflowName]);

  const handleImport = useCallback(() => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = ".json";
    input.onchange = async (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (!file) return;
      const text = await file.text();
      try {
        const data = JSON.parse(text);
        if (data.nodes && data.edges) {
          useWorkflowStore.getState().setNodes(data.nodes);
          useWorkflowStore.getState().setEdges(data.edges);
        }
      } catch {
        alert("Invalid workflow file");
      }
    };
    input.click();
  }, []);

  return (
    <header className="h-12 flex items-center px-4 gap-3 border-b border-border bg-bg-secondary flex-shrink-0">
      {/* Logo */}
      <div className="flex items-center gap-2 mr-2">
        <div className="w-6 h-6 rounded bg-accent-purple flex items-center justify-center">
          <Zap size={12} className="text-white" />
        </div>
        <span className="text-text-primary font-bold text-sm">NextFlow</span>
      </div>

      <div className="w-px h-5 bg-border" />

      {/* Workflow name */}
      {editingName ? (
        <input
          autoFocus
          value={workflowName}
          onChange={(e) => setWorkflowName(e.target.value)}
          onBlur={() => setEditingName(false)}
          onKeyDown={(e) => { if (e.key === "Enter") setEditingName(false); }}
          className="bg-bg-tertiary border border-accent-purple rounded px-2 py-0.5 text-text-primary text-sm font-medium w-48 focus:outline-none"
        />
      ) : (
        <button
          onClick={() => setEditingName(true)}
          title="Click to rename workflow"
          className="text-text-primary text-sm font-medium hover:text-text-secondary transition-colors px-1 py-0.5 rounded hover:bg-bg-hover"
        >
          {workflowName}
        </button>
      )}

      <div className="flex-1" />

      {/* Actions */}
      <div className="flex items-center gap-1">
        {/* Undo/Redo */}
        <button
          onClick={undo}
          disabled={undoStack.length === 0}
          title="Undo (Ctrl+Z)"
          className="w-7 h-7 rounded flex items-center justify-center text-text-muted hover:text-text-primary hover:bg-bg-hover disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
        >
          <Undo2 size={14} />
        </button>
        <button
          onClick={redo}
          disabled={redoStack.length === 0}
          title="Redo (Ctrl+Y)"
          className="w-7 h-7 rounded flex items-center justify-center text-text-muted hover:text-text-primary hover:bg-bg-hover disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
        >
          <Redo2 size={14} />
        </button>

        <div className="w-px h-5 bg-border mx-1" />

        {/* Import/Export */}
        <button
          onClick={handleImport}
          title="Import workflow"
          className="w-7 h-7 rounded flex items-center justify-center text-text-muted hover:text-text-primary hover:bg-bg-hover transition-colors"
        >
          <Upload size={14} />
        </button>
        <button
          onClick={handleExport}
          title="Export workflow"
          className="w-7 h-7 rounded flex items-center justify-center text-text-muted hover:text-text-primary hover:bg-bg-hover transition-colors"
        >
          <Download size={14} />
        </button>

        <div className="w-px h-5 bg-border mx-1" />

        {/* Save */}
        <button
          onClick={handleSave}
          disabled={saving}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border text-text-secondary hover:text-text-primary hover:border-border-focus transition-colors text-xs disabled:opacity-50"
        >
          {saving ? <Loader2 size={12} className="animate-spin" /> : <Save size={12} />}
          Save
        </button>

        {/* Run selected */}
        <button
          onClick={() => {
            const selected = useWorkflowStore.getState().nodes
              .filter((n) => n.selected)
              .map((n) => n.id);
            if (selected.length > 0) {
              onRun(selected.length === 1 ? "single" : "partial", selected);
            }
          }}
          disabled={isRunning}
          title="Run selected nodes"
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border text-text-secondary hover:text-text-primary hover:border-border-focus transition-colors text-xs disabled:opacity-50"
        >
          <CheckSquare size={12} />
          Run Selected
        </button>

        {/* Run all */}
        <button
          onClick={() => onRun("full")}
          disabled={isRunning}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-accent-purple hover:bg-accent-purple-dim text-white font-medium transition-colors text-xs disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isRunning ? (
            <Loader2 size={12} className="animate-spin" />
          ) : (
            <Play size={12} />
          )}
          {isRunning ? "Running..." : "Run All"}
        </button>
      </div>

      <div className="w-px h-5 bg-border ml-1" />
      <UserButton afterSignOutUrl="/" />
    </header>
  );
}
