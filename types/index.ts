// types/index.ts
import { Node, Edge } from "reactflow";

export type NodeType =
  | "textNode"
  | "uploadImageNode"
  | "uploadVideoNode"
  | "llmNode"
  | "cropImageNode"
  | "extractFrameNode"
  | "branchBoxNode";

export type HandleDataType = "text" | "image" | "video" | "any";

export interface NodeHandle {
  id: string;
  type: HandleDataType;
  label: string;
}

// ---- Text Node ----
export interface TextNodeData {
  type: "textNode";
  label: string;
  text: string;
  // execution
  output?: string;
  status?: NodeStatus;
}

// ---- Upload Image Node ----
export interface UploadImageNodeData {
  type: "uploadImageNode";
  label: string;
  imageUrl?: string;
  fileName?: string;
  status?: NodeStatus;
}

// ---- Upload Video Node ----
export interface UploadVideoNodeData {
  type: "uploadVideoNode";
  label: string;
  videoUrl?: string;
  fileName?: string;
  status?: NodeStatus;
}

// ---- LLM Node ----
export interface LLMNodeData {
  type: "llmNode";
  label: string;
  model: string;
  systemPrompt: string;
  userMessage: string;
  // runtime
  output?: string;
  status?: NodeStatus;
  triggerRunId?: string;
}

// ---- Crop Image Node ----
export interface CropImageNodeData {
  type: "cropImageNode";
  label: string;
  x: number;
  y: number;
  width: number;
  height: number;
  // runtime
  output?: string;
  status?: NodeStatus;
  triggerRunId?: string;
}

// ---- Extract Frame Node ----
export interface ExtractFrameNodeData {
  type: "extractFrameNode";
  label: string;
  timestamp: string;
  // runtime
  output?: string;
  status?: NodeStatus;
  triggerRunId?: string;
}

// ---- Branch Box Node ----
export interface BranchBoxNodeData {
  type: "branchBoxNode";
  label: string;
  width: number;
  height: number;
}

export type NodeData =
  | TextNodeData
  | UploadImageNodeData
  | UploadVideoNodeData
  | LLMNodeData
  | CropImageNodeData
  | ExtractFrameNodeData
  | BranchBoxNodeData;

export type NodeStatus = "idle" | "running" | "success" | "error";

export type FlowNode = Node<NodeData>;
export type FlowEdge = Edge;

export interface WorkflowStore {
  nodes: FlowNode[];
  edges: FlowEdge[];
  selectedNodes: string[];
  workflowId: string | null;
  workflowName: string;
  isRunning: boolean;
  history: WorkflowRunEntry[];
  undoStack: { nodes: FlowNode[]; edges: FlowEdge[] }[];
  redoStack: { nodes: FlowNode[]; edges: FlowEdge[] }[];
}

export interface WorkflowRunEntry {
  id: string;
  timestamp: Date;
  status: "success" | "failed" | "partial";
  duration?: number;
  scope: "full" | "partial" | "single";
  nodeResults: Record<string, NodeRunResult>;
}

export interface NodeRunResult {
  nodeId: string;
  status: "success" | "error";
  output?: string;
  error?: string;
  duration?: number;
}

export const GEMINI_MODELS = [
  { id: "gemini-2.0-flash", label: "Gemini 2.0 Flash" },
  { id: "gemini-2.0-flash-lite", label: "Gemini 2.0 Flash-Lite" },
  { id: "gemini-2.5-flash", label: "Gemini 2.5 Flash" },
  { id: "gemini-flash-latest", label: "Gemini Flash Latest" },
] as const;

export type GeminiModel = (typeof GEMINI_MODELS)[number]["id"];
