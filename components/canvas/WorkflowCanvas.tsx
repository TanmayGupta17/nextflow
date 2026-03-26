// components/canvas/WorkflowCanvas.tsx
"use client";
import { useCallback, useRef } from "react";
import ReactFlow, {
  Background,
  BackgroundVariant,
  Controls,
  MiniMap,
  Panel,
  ReactFlowProvider,
  useReactFlow,
  NodeTypes,
  SelectionMode,
} from "reactflow";
import "reactflow/dist/style.css";
import { useWorkflowStore } from "@/store/workflowStore";
import { FlowNode, NodeType } from "@/types";
import { generateNodeId } from "@/lib/utils";
import TextNode from "@/components/nodes/TextNode";
import UploadImageNode from "@/components/nodes/UploadImageNode";
import UploadVideoNode from "@/components/nodes/UploadVideoNode";
import LLMNode from "@/components/nodes/LLMNode";
import CropImageNode from "@/components/nodes/CropImageNode";
import ExtractFrameNode from "@/components/nodes/ExtractFrameNode";
import BranchBoxNode from "@/components/nodes/BranchBoxNode";

const nodeTypes: NodeTypes = {
  textNode: TextNode,
  uploadImageNode: UploadImageNode,
  uploadVideoNode: UploadVideoNode,
  llmNode: LLMNode,
  cropImageNode: CropImageNode,
  extractFrameNode: ExtractFrameNode,
  branchBoxNode: BranchBoxNode,
};

function createDefaultNodeData(type: NodeType) {
  const base = { label: type, status: "idle" as const };
  switch (type) {
    case "textNode": return { ...base, type, text: "" };
    case "uploadImageNode": return { ...base, type };
    case "uploadVideoNode": return { ...base, type };
    case "llmNode": return { ...base, type, model: "gemini-2.0-flash", systemPrompt: "", userMessage: "" };
    case "cropImageNode": return { ...base, type, x: 0, y: 0, width: 100, height: 100 };
    case "extractFrameNode": return { ...base, type, timestamp: "0" };
    case "branchBoxNode":
      return { ...base, type, label: "Branch A", width: 360, height: 220 };
  }
}

function Canvas() {
  const { nodes, edges, onNodesChange, onEdgesChange, onConnect, addNode, deleteNode } =
    useWorkflowStore();
  const reactFlowWrapper = useRef<HTMLDivElement>(null);
  const { screenToFlowPosition } = useReactFlow();

  const onDragOver = useCallback((event: React.DragEvent) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = "move";
  }, []);

  const onDrop = useCallback(
    (event: React.DragEvent) => {
      event.preventDefault();
      const type = event.dataTransfer.getData("nodeType") as NodeType;
      if (!type) return;

      const position = screenToFlowPosition({ x: event.clientX, y: event.clientY });
      const id = generateNodeId();
      const node: FlowNode = {
        id,
        type,
        position,
        zIndex: type === "branchBoxNode" ? -1 : 1,
        data: createDefaultNodeData(type) as FlowNode["data"],
      };
      addNode(node);
    },
    [screenToFlowPosition, addNode]
  );

  const onKeyDown = useCallback(
    (event: React.KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const tag = target?.tagName;
      const isTypingField =
        tag === "INPUT" ||
        tag === "TEXTAREA" ||
        target?.isContentEditable;

      if (isTypingField) {
        return;
      }

      if (event.key === "Delete" || event.key === "Backspace") {
        const selectedNodes = nodes.filter((n) => n.selected);
        selectedNodes.forEach((n) => deleteNode(n.id));
      }
      // Undo/Redo
      if ((event.ctrlKey || event.metaKey) && event.key === "z" && !event.shiftKey) {
        useWorkflowStore.getState().undo();
      }
      if ((event.ctrlKey || event.metaKey) && (event.key === "y" || (event.shiftKey && event.key === "z"))) {
        useWorkflowStore.getState().redo();
      }
    },
    [nodes, deleteNode]
  );

  return (
    <div
      ref={reactFlowWrapper}
      className="flex-1 h-full"
      onDragOver={onDragOver}
      onDrop={onDrop}
      onKeyDown={onKeyDown}
      tabIndex={0}
    >
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={onConnect}
        nodeTypes={nodeTypes}
        fitView
        fitViewOptions={{ padding: 0.2 }}
        selectionMode={SelectionMode.Partial}
        multiSelectionKeyCode="Shift"
        deleteKeyCode={null} // handle manually
        defaultEdgeOptions={{
          animated: true,
          style: { stroke: "#8b5cf6", strokeWidth: 2 },
        }}
        snapToGrid
        snapGrid={[16, 16]}
      >
        <Background
          variant={BackgroundVariant.Dots}
          gap={24}
          size={1.5}
          color="#2a2a2a"
        />
        <Controls
          position="bottom-left"
          style={{ bottom: 60 }}
        />
        <MiniMap
          position="bottom-right"
          nodeColor={(node) => {
            const colors: Record<string, string> = {
              textNode: "#3b82f6",
              uploadImageNode: "#22c55e",
              uploadVideoNode: "#f97316",
              llmNode: "#8b5cf6",
              cropImageNode: "#22c55e",
              extractFrameNode: "#f97316",
            };
            return colors[node.type ?? ""] || "#666";
          }}
          maskColor="rgba(0,0,0,0.5)"
          style={{ background: "#111111" }}
        />
        <Panel position="top-right">
          <div className="bg-bg-card/95 border border-border rounded-lg px-3 py-2 text-xs text-text-secondary shadow-lg">
            <div className="text-text-primary font-medium mb-1">Connection Guide</div>
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-blue-500" />
              <span>Blue = Text</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-green-500" />
              <span>Green = Image</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-orange-500" />
              <span>Orange = Video</span>
            </div>
            <div className="text-text-dim mt-1">Drag right dot -&gt; left dot</div>
          </div>
        </Panel>
      </ReactFlow>
    </div>
  );
}

export default function WorkflowCanvas() {
  return (
    <ReactFlowProvider>
      <Canvas />
    </ReactFlowProvider>
  );
}
