// store/workflowStore.ts
"use client";
import { create } from "zustand";
import { addEdge, applyNodeChanges, applyEdgeChanges, Connection, NodeChange, EdgeChange } from "reactflow";
import { FlowNode, FlowEdge, NodeData, NodeStatus, WorkflowRunEntry, HandleDataType } from "@/types";

interface WorkflowState {
  nodes: FlowNode[];
  edges: FlowEdge[];
  workflowId: string | null;
  workflowName: string;
  isRunning: boolean;
  runHistory: WorkflowRunEntry[];
  undoStack: { nodes: FlowNode[]; edges: FlowEdge[] }[];
  redoStack: { nodes: FlowNode[]; edges: FlowEdge[] }[];
  isSidebarOpen: boolean;
  isHistoryOpen: boolean;

  // Node/Edge mutations
  onNodesChange: (changes: NodeChange[]) => void;
  onEdgesChange: (changes: EdgeChange[]) => void;
  onConnect: (connection: Connection) => void;
  addNode: (node: FlowNode) => void;
  updateNodeData: (nodeId: string, data: Partial<NodeData>) => void;
  updateNodeStatus: (nodeId: string, status: NodeStatus) => void;
  deleteNode: (nodeId: string) => void;

  // Workflow meta
  setWorkflowId: (id: string) => void;
  setWorkflowName: (name: string) => void;
  setNodes: (nodes: FlowNode[]) => void;
  setEdges: (edges: FlowEdge[]) => void;

  // Execution state
  setIsRunning: (running: boolean) => void;
  addHistoryEntry: (entry: WorkflowRunEntry) => void;
  setRunHistory: (history: WorkflowRunEntry[]) => void;

  // Sidebar
  toggleSidebar: () => void;
  toggleHistory: () => void;

  // Undo/Redo
  pushUndoStack: () => void;
  undo: () => void;
  redo: () => void;
}

// Type-safe connection validation
const DATA_TYPE_COMPAT: Record<HandleDataType, HandleDataType[]> = {
  text: ["text", "any"],
  image: ["image", "any"],
  video: ["video", "any"],
  any: ["text", "image", "video", "any"],
};

function isCompatibleConnection(
  sourceType: HandleDataType,
  targetType: HandleDataType
): boolean {
  return DATA_TYPE_COMPAT[sourceType]?.includes(targetType) ?? false;
}

// Get handle data type from node and handle id
function getHandleDataType(node: FlowNode, handleId: string | null): HandleDataType {
  if (!handleId) return "any";
  const nodeType = node.data.type;

  switch (nodeType) {
    case "textNode":
      return "text";
    case "uploadImageNode":
      return "image";
    case "cropImageNode":
      return "image";
    case "extractFrameNode":
      if (handleId === "video_url") return "video";
      if (handleId === "timestamp") return "text";
      return "image"; // output
    case "uploadVideoNode":
      return "video";
    case "llmNode":
      if (handleId === "images") return "image";
      if (handleId === "system_prompt" || handleId === "user_message") return "text";
      return "text";
    case "branchBoxNode":
      return "any";
    default:
      return "any";
  }
}

export const useWorkflowStore = create<WorkflowState>((set, get) => ({
  nodes: [],
  edges: [],
  workflowId: null,
  workflowName: "Untitled Workflow",
  isRunning: false,
  runHistory: [],
  undoStack: [],
  redoStack: [],
  isSidebarOpen: true,
  isHistoryOpen: true,

  onNodesChange: (changes) => {
    set((s) => ({ nodes: applyNodeChanges(changes, s.nodes) as FlowNode[] }));
  },

  onEdgesChange: (changes) => {
    set((s) => ({ edges: applyEdgeChanges(changes, s.edges) }));
  },

  onConnect: (connection) => {
    if (!connection.sourceHandle || !connection.targetHandle) {
      console.warn("Connection must start and end on explicit handles");
      return;
    }

    const { nodes, edges } = get();
    const sourceNode = nodes.find((n) => n.id === connection.source);
    const targetNode = nodes.find((n) => n.id === connection.target);

    if (!sourceNode || !targetNode) return;

    const sourceType = getHandleDataType(sourceNode, connection.sourceHandle ?? null);
    const targetType = getHandleDataType(targetNode, connection.targetHandle ?? null);

    if (!isCompatibleConnection(sourceType, targetType)) {
      console.warn(`Incompatible connection: ${sourceType} -> ${targetType}`);
      return;
    }

    // Prevent cycles (DAG validation)
    const newEdge = { ...connection, id: `e-${Date.now()}`, animated: true, style: { stroke: "#8b5cf6", strokeWidth: 2 } };
    const newEdges = addEdge(newEdge, edges);

    // Simple cycle detection
    const hasCycle = (edges: FlowEdge[], source: string, visited = new Set<string>()): boolean => {
      if (visited.has(source)) return true;
      visited.add(source);
      const outgoing = edges.filter((e) => e.source === source);
      return outgoing.some((e) => hasCycle(edges, e.target, new Set(visited)));
    };

    if (connection.target && hasCycle(newEdges, connection.target)) {
      console.warn("Circular connection not allowed");
      return;
    }

    get().pushUndoStack();
    set({ edges: newEdges });
  },

  addNode: (node) => {
    get().pushUndoStack();
    set((s) => ({ nodes: [...s.nodes, node] }));
  },

  updateNodeData: (nodeId, data) => {
    set((s) => ({
      nodes: s.nodes.map((n) =>
        n.id === nodeId ? { ...n, data: { ...n.data, ...data } } : n
      ) as FlowNode[],
    }));
  },

  updateNodeStatus: (nodeId, status) => {
    set((s) => ({
      nodes: s.nodes.map((n) =>
        n.id === nodeId ? { ...n, data: { ...n.data, status } } : n
      ) as FlowNode[],
    }));
  },

  deleteNode: (nodeId) => {
    get().pushUndoStack();
    set((s) => ({
      nodes: s.nodes.filter((n) => n.id !== nodeId),
      edges: s.edges.filter((e) => e.source !== nodeId && e.target !== nodeId),
    }));
  },

  setWorkflowId: (id) => set({ workflowId: id }),
  setWorkflowName: (name) => set({ workflowName: name }),
  setNodes: (nodes) => set({ nodes }),
  setEdges: (edges) => set({ edges }),
  setIsRunning: (isRunning) => set({ isRunning }),

  addHistoryEntry: (entry) =>
    set((s) => ({ runHistory: [entry, ...s.runHistory] })),

  setRunHistory: (history) => set({ runHistory: history }),

  toggleSidebar: () => set((s) => ({ isSidebarOpen: !s.isSidebarOpen })),
  toggleHistory: () => set((s) => ({ isHistoryOpen: !s.isHistoryOpen })),

  pushUndoStack: () => {
    const { nodes, edges, undoStack } = get();
    set({
      undoStack: [...undoStack.slice(-49), { nodes: JSON.parse(JSON.stringify(nodes)), edges: JSON.parse(JSON.stringify(edges)) }],
      redoStack: [],
    });
  },

  undo: () => {
    const { undoStack, nodes, edges, redoStack } = get();
    if (undoStack.length === 0) return;
    const prev = undoStack[undoStack.length - 1];
    set({
      nodes: prev.nodes,
      edges: prev.edges,
      undoStack: undoStack.slice(0, -1),
      redoStack: [...redoStack, { nodes: JSON.parse(JSON.stringify(nodes)), edges: JSON.parse(JSON.stringify(edges)) }],
    });
  },

  redo: () => {
    const { redoStack, nodes, edges, undoStack } = get();
    if (redoStack.length === 0) return;
    const next = redoStack[redoStack.length - 1];
    set({
      nodes: next.nodes,
      edges: next.edges,
      redoStack: redoStack.slice(0, -1),
      undoStack: [...undoStack, { nodes: JSON.parse(JSON.stringify(nodes)), edges: JSON.parse(JSON.stringify(edges)) }],
    });
  },
}));
