// components/sidebar/LeftSidebar.tsx
"use client";
import { useState, useCallback } from "react";
import { useWorkflowStore } from "@/store/workflowStore";
import { generateNodeId } from "@/lib/utils";
import { FlowNode, NodeType } from "@/types";
import {
  Type,
  Image as ImageIcon,
  Video,
  Brain,
  Crop,
  Film,
  Square,
  Search,
  ChevronLeft,
  ChevronRight,
  Zap,
} from "lucide-react";

interface NodeDef {
  type: NodeType;
  label: string;
  icon: React.ReactNode;
  color: string;
  description: string;
}

const NODE_DEFS: NodeDef[] = [
  {
    type: "textNode",
    label: "Text",
    icon: <Type size={16} />,
    color: "#3b82f6",
    description: "Text input with textarea",
  },
  {
    type: "uploadImageNode",
    label: "Upload Image",
    icon: <ImageIcon size={16} />,
    color: "#22c55e",
    description: "Upload images via Transloadit",
  },
  {
    type: "uploadVideoNode",
    label: "Upload Video",
    icon: <Video size={16} />,
    color: "#f97316",
    description: "Upload videos via Transloadit",
  },
  {
    type: "llmNode",
    label: "Run LLM",
    icon: <Brain size={16} />,
    color: "#8b5cf6",
    description: "Execute with Google Gemini",
  },
  {
    type: "cropImageNode",
    label: "Crop Image",
    icon: <Crop size={16} />,
    color: "#22c55e",
    description: "Crop images via FFmpeg",
  },
  {
    type: "extractFrameNode",
    label: "Extract Frame",
    icon: <Film size={16} />,
    color: "#f97316",
    description: "Extract video frame via FFmpeg",
  },
  {
    type: "branchBoxNode",
    label: "Branch Box",
    icon: <Square size={16} />,
    color: "#64748b",
    description: "Named grouping box for branches",
  },
];

function createDefaultNode(type: NodeType, position: { x: number; y: number }): FlowNode {
  const id = generateNodeId();
  const baseData = { label: NODE_DEFS.find((n) => n.type === type)?.label ?? type, status: "idle" as const };

  const dataMap: Record<NodeType, object> = {
    textNode: { ...baseData, type: "textNode", text: "" },
    uploadImageNode: { ...baseData, type: "uploadImageNode" },
    uploadVideoNode: { ...baseData, type: "uploadVideoNode" },
    llmNode: { ...baseData, type: "llmNode", model: "gemini-2.0-flash", systemPrompt: "", userMessage: "" },
    cropImageNode: { ...baseData, type: "cropImageNode", x: 0, y: 0, width: 100, height: 100 },
    extractFrameNode: { ...baseData, type: "extractFrameNode", timestamp: "0" },
    branchBoxNode: { ...baseData, type: "branchBoxNode", label: "Branch A", width: 360, height: 220 },
  };

  return {
    id,
    type,
    position,
    zIndex: type === "branchBoxNode" ? -1 : 1,
    data: dataMap[type] as FlowNode["data"],
  };
}

export default function LeftSidebar() {
  const { isSidebarOpen, toggleSidebar, addNode } = useWorkflowStore();
  const [search, setSearch] = useState("");

  const filteredNodes = NODE_DEFS.filter(
    (n) =>
      n.label.toLowerCase().includes(search.toLowerCase()) ||
      n.description.toLowerCase().includes(search.toLowerCase())
  );

  const handleAddNode = useCallback(
    (type: NodeType) => {
      // Stagger position so nodes don't overlap
      const count = useWorkflowStore.getState().nodes.length;
      const node = createDefaultNode(type, {
        x: 200 + (count % 3) * 320,
        y: 100 + Math.floor(count / 3) * 180,
      });
      addNode(node);
    },
    [addNode]
  );

  return (
    <aside
      className="relative flex flex-col h-full border-r border-border transition-all duration-300 bg-bg-secondary"
      style={{ width: isSidebarOpen ? 220 : 48 }}
    >
      {/* Toggle */}
      <button
        onClick={toggleSidebar}
        className="absolute -right-3 top-6 z-20 w-6 h-6 rounded-full bg-bg-tertiary border border-border flex items-center justify-center text-text-muted hover:text-text-primary transition-colors"
      >
        {isSidebarOpen ? <ChevronLeft size={12} /> : <ChevronRight size={12} />}
      </button>

      {isSidebarOpen ? (
        <>
          {/* Header */}
          <div className="p-4 pb-3 border-b border-border">
            <div className="flex items-center gap-2 mb-3">
              <Zap size={14} className="text-accent-purple" />
              <span className="text-text-primary font-semibold text-sm">Nodes</span>
            </div>
            {/* Search */}
            <div className="relative">
              <Search size={12} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-text-muted" />
              <input
                type="text"
                placeholder="Search nodes..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-7 pr-3 py-1.5 bg-bg-tertiary border border-border rounded-lg text-xs text-text-primary placeholder-text-muted focus:border-accent-purple focus:outline-none"
              />
            </div>
          </div>

          {/* Quick Access */}
          <div className="flex-1 overflow-y-auto p-3">
            <div className="text-text-muted text-xs uppercase tracking-wider mb-2 px-1">
              Quick Access
            </div>
            <div className="flex flex-col gap-1">
              {filteredNodes.map((node) => (
                <button
                  key={node.type}
                  onClick={() => handleAddNode(node.type)}
                  draggable
                  onDragStart={(e) => {
                    e.dataTransfer.setData("nodeType", node.type);
                  }}
                  className="flex items-center gap-3 p-2.5 rounded-lg hover:bg-bg-hover text-left transition-colors group"
                >
                  <div
                    className="w-7 h-7 rounded-md flex items-center justify-center flex-shrink-0"
                    style={{ backgroundColor: node.color + "22", color: node.color }}
                  >
                    {node.icon}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-text-primary text-xs font-medium truncate">
                      {node.label}
                    </div>
                    <div className="text-text-muted text-xs truncate mt-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                      {node.description}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </>
      ) : (
        /* Collapsed — icon-only */
        <div className="flex flex-col items-center gap-2 pt-14 px-1">
          {NODE_DEFS.map((node) => (
            <button
              key={node.type}
              onClick={() => handleAddNode(node.type)}
              title={node.label}
              className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-bg-hover transition-colors"
              style={{ color: node.color }}
            >
              {node.icon}
            </button>
          ))}
        </div>
      )}
    </aside>
  );
}
