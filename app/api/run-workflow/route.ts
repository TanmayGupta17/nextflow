// app/api/run-workflow/route.ts
import { auth } from "@clerk/nextjs/server";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { FlowNode, FlowEdge, NodeData } from "@/types";
import { GoogleGenerativeAI, Part } from "@google/generative-ai";

const RunSchema = z.object({
  workflowId: z.string().optional(),
  nodes: z.array(z.any()),
  edges: z.array(z.any()),
  selectedNodeIds: z.array(z.string()).optional(),
  scope: z.enum(["full", "partial", "single"]).default("full"),
});

// Topological sort for DAG execution
function topologicalSort(nodes: FlowNode[], edges: FlowEdge[]): FlowNode[] {
  const adj = new Map<string, string[]>();
  const inDegree = new Map<string, number>();

  for (const node of nodes) {
    adj.set(node.id, []);
    inDegree.set(node.id, 0);
  }

  for (const edge of edges) {
    if (adj.has(edge.source) && adj.has(edge.target)) {
      adj.get(edge.source)!.push(edge.target);
      inDegree.set(edge.target, (inDegree.get(edge.target) || 0) + 1);
    }
  }

  const queue: FlowNode[] = nodes.filter((n) => (inDegree.get(n.id) || 0) === 0);
  const result: FlowNode[] = [];

  while (queue.length > 0) {
    const node = queue.shift()!;
    result.push(node);
    for (const neighbor of adj.get(node.id) || []) {
      const newDeg = (inDegree.get(neighbor) || 0) - 1;
      inDegree.set(neighbor, newDeg);
      if (newDeg === 0) {
        const neighborNode = nodes.find((n) => n.id === neighbor);
        if (neighborNode) queue.push(neighborNode);
      }
    }
  }

  return result;
}

// Get upstream outputs for a node
function getInputsForNode(
  nodeId: string,
  edges: FlowEdge[],
  nodeOutputs: Map<string, unknown>,
  nodes: FlowNode[]
): Record<string, unknown> {
  const inputs: Record<string, unknown> = {};
  const incomingEdges = edges.filter((e) => e.target === nodeId);

  for (const edge of incomingEdges) {
    const sourceOutput = nodeOutputs.get(edge.source);
    const targetHandle = edge.targetHandle || "input";
    inputs[targetHandle] = sourceOutput;
  }

  return inputs;
}

async function executeLLMNode(
  node: FlowNode,
  inputs: Record<string, unknown>
): Promise<string> {
  const data = node.data as { model: string; systemPrompt: string; userMessage: string };
  const apiKey = process.env.GOOGLE_GENERATIVE_AI_API_KEY;
  if (!apiKey) {
    throw new Error("Missing GOOGLE_GENERATIVE_AI_API_KEY environment variable");
  }

  const genAI = new GoogleGenerativeAI(apiKey);
  const model = genAI.getGenerativeModel({ model: data.model || "gemini-2.0-flash" });

  const parts: Part[] = [];

  const systemPrompt = (inputs["system_prompt"] as string) || data.systemPrompt || "";
  if (systemPrompt) parts.push({ text: `System: ${systemPrompt}\n\n` });

  // Collect images
  const imageInputs = Object.entries(inputs)
    .filter(([k]) => k === "images" || k.startsWith("image"))
    .map(([, v]) => v as string)
    .filter(Boolean);

  for (const imgUrl of imageInputs) {
    try {
      const resp = await fetch(imgUrl);
      const buf = await resp.arrayBuffer();
      const b64 = Buffer.from(buf).toString("base64");
      const mime = resp.headers.get("content-type") || "image/jpeg";
      parts.push({ inlineData: { data: b64, mimeType: mime as "image/jpeg" } });
    } catch { }
  }

  const userMsg = (inputs["user_message"] as string) || data.userMessage || "";
  parts.push({ text: userMsg });

  try {
    const result = await model.generateContent(parts);
    return result.response.text();
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    if (message.includes("404") && message.toLowerCase().includes("model")) {
      throw new Error(
        "Selected Gemini model is not available for this API key/version. Try: gemini-2.0-flash, gemini-2.0-flash-lite, or gemini-2.5-flash."
      );
    }
    if (message.includes("429") || message.toLowerCase().includes("quota")) {
      throw new Error(
        "Gemini API quota exceeded. Update billing/quota in Google AI Studio or switch to another API key/model."
      );
    }
    throw err;
  }
}

async function executeCropImageNode(
  node: FlowNode,
  inputs: Record<string, unknown>
): Promise<string> {
  const data = node.data as { x: number; y: number; width: number; height: number };
  const imageUrl = (inputs["image"] || inputs["input"] || Object.values(inputs)[0]) as string;
  if (!imageUrl) throw new Error("No image input provided to crop node");

  // Use Transloadit
  const key = process.env.NEXT_PUBLIC_TRANSLOADIT_KEY;
  if (!key) throw new Error("Missing NEXT_PUBLIC_TRANSLOADIT_KEY environment variable");
  const params = {
    auth: { key },
    steps: {
      imported: { robot: "/http/import", url: imageUrl },
      cropped: {
        robot: "/image/resize",
        use: "imported",
        width: Math.max(10, Math.round((data.width / 100) * 800)),
        height: Math.max(10, Math.round((data.height / 100) * 600)),
        resize_strategy: "crop",
      },
    },
  };

  const formData = new FormData();
  formData.append("params", JSON.stringify(params));

  const assemblyRes = await fetch("https://api2.transloadit.com/assemblies", {
    method: "POST",
    body: formData,
  });

  if (!assemblyRes.ok) {
    const errorBody = await assemblyRes.text();
    throw new Error(`Transloadit assembly failed (${assemblyRes.status}): ${errorBody}`);
  }
  const assembly = await assemblyRes.json();
  let result = assembly;
  const assemblyUrl = assembly.assembly_ssl_url || assembly.assembly_url;

  for (let i = 0; i < 30; i++) {
    if (result.ok === "ASSEMBLY_COMPLETED") break;
    if (result.error) throw new Error(result.message);
    await new Promise((r) => setTimeout(r, 2000));
    result = await (await fetch(assemblyUrl)).json();
  }

  const files = result.results?.cropped;
  if (!files?.length) throw new Error("No output from crop");
  return files[0].ssl_url || files[0].url;
}

async function executeExtractFrameNode(
  node: FlowNode,
  inputs: Record<string, unknown>
): Promise<string> {
  const data = node.data as { timestamp: string };
  const videoUrl = (inputs["video_url"] || inputs["input"] || Object.values(inputs)[0]) as string;
  if (!videoUrl) throw new Error("No video input provided to extract frame node");

  const key = process.env.NEXT_PUBLIC_TRANSLOADIT_KEY;
  if (!key) throw new Error("Missing NEXT_PUBLIC_TRANSLOADIT_KEY environment variable");
  const offsetSeconds = parseFloat(data.timestamp) || 0;

  const params = {
    auth: { key },
    steps: {
      imported: { robot: "/http/import", url: videoUrl },
      frame: {
        robot: "/video/thumbs",
        use: "imported",
        count: 1,
        offsets: [offsetSeconds],
        offset_unit: "seconds",
        format: "jpg",
      },
    },
  };

  const formData = new FormData();
  formData.append("params", JSON.stringify(params));

  const assemblyRes = await fetch("https://api2.transloadit.com/assemblies", {
    method: "POST",
    body: formData,
  });

  if (!assemblyRes.ok) {
    const errorBody = await assemblyRes.text();
    throw new Error(`Transloadit frame extraction failed (${assemblyRes.status}): ${errorBody}`);
  }
  const assembly = await assemblyRes.json();
  let result = assembly;
  const assemblyUrl = assembly.assembly_ssl_url || assembly.assembly_url;

  for (let i = 0; i < 30; i++) {
    if (result.ok === "ASSEMBLY_COMPLETED") break;
    if (result.error) throw new Error(result.message);
    await new Promise((r) => setTimeout(r, 2000));
    result = await (await fetch(assemblyUrl)).json();
  }

  const files = result.results?.frame;
  if (!files?.length) throw new Error("No frame extracted");
  return files[0].ssl_url || files[0].url;
}

export async function POST(req: NextRequest) {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const parsed = RunSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

  const { workflowId, nodes: rawNodes, edges, selectedNodeIds, scope } = parsed.data;
  const allNodes = rawNodes as FlowNode[];

  // Filter nodes based on scope
  const targetNodes =
    scope !== "full" && selectedNodeIds?.length
      ? allNodes.filter((n) => selectedNodeIds.includes(n.id))
      : allNodes;

  const sortedNodes = topologicalSort(targetNodes, edges as FlowEdge[]);
  const nodeOutputs = new Map<string, unknown>();
  const nodeResults: Record<string, { status: string; output?: unknown; error?: string; duration?: number }> = {};
  const startTime = Date.now();

  // Pre-populate text/upload nodes
  for (const node of sortedNodes) {
    if (node.data.type === "textNode") {
      nodeOutputs.set(node.id, node.data.text || "");
    } else if (node.data.type === "uploadImageNode") {
      nodeOutputs.set(node.id, node.data.imageUrl || "");
    } else if (node.data.type === "uploadVideoNode") {
      nodeOutputs.set(node.id, node.data.videoUrl || "");
    }
  }

  // Execute nodes in topological order (parallel where possible)
  // Group by "level" for parallel execution
  const levels: FlowNode[][] = [];
  const nodeLevel = new Map<string, number>();

  for (const node of sortedNodes) {
    const incomingEdges = (edges as FlowEdge[]).filter(
      (e) => e.target === node.id && targetNodes.some((n) => n.id === e.source)
    );
    if (incomingEdges.length === 0) {
      nodeLevel.set(node.id, 0);
    } else {
      const maxUpstreamLevel = Math.max(
        ...incomingEdges.map((e) => nodeLevel.get(e.source) ?? 0)
      );
      nodeLevel.set(node.id, maxUpstreamLevel + 1);
    }
  }

  const maxLevel = Math.max(...Array.from(nodeLevel.values()), 0);
  for (let l = 0; l <= maxLevel; l++) {
    levels.push(sortedNodes.filter((n) => nodeLevel.get(n.id) === l));
  }

  for (const levelNodes of levels) {
    // Skip static nodes (already populated)
    const executableNodes = levelNodes.filter(
      (n) =>
        n.data.type !== "textNode" &&
        n.data.type !== "uploadImageNode" &&
        n.data.type !== "uploadVideoNode" &&
        n.data.type !== "branchBoxNode"
    );

    await Promise.all(
      executableNodes.map(async (node) => {
        const nodeStart = Date.now();
        const incomingEdges = (edges as FlowEdge[]).filter(
          (e) => e.target === node.id && targetNodes.some((n) => n.id === e.source)
        );

        const failedUpstreams = incomingEdges
          .map((e) => e.source)
          .filter((sourceId) => nodeResults[sourceId]?.status === "error");

        if (failedUpstreams.length > 0) {
          nodeResults[node.id] = {
            status: "error",
            error: `Skipped due to upstream failure in: ${failedUpstreams.join(", ")}`,
            duration: Date.now() - nodeStart,
          };
          return;
        }

        const inputs = getInputsForNode(node.id, edges as FlowEdge[], nodeOutputs, allNodes);

        try {
          let output: string;

          if (node.data.type === "llmNode") {
            output = await executeLLMNode(node, inputs);
          } else if (node.data.type === "cropImageNode") {
            output = await executeCropImageNode(node, inputs);
          } else if (node.data.type === "extractFrameNode") {
            output = await executeExtractFrameNode(node, inputs);
          } else {
            output = "";
          }

          nodeOutputs.set(node.id, output);
          nodeResults[node.id] = {
            status: "success",
            output,
            duration: Date.now() - nodeStart,
          };
        } catch (err: unknown) {
          const errMsg = err instanceof Error ? err.message : String(err);
          nodeResults[node.id] = {
            status: "error",
            error: errMsg,
            duration: Date.now() - nodeStart,
          };
        }
      })
    );
  }

  const duration = Date.now() - startTime;
  const hasErrors = Object.values(nodeResults).some((r) => r.status === "error");
  const hasSuccess = Object.values(nodeResults).some((r) => r.status === "success");
  const status = hasErrors && hasSuccess ? "partial" : hasErrors ? "failed" : "success";

  // Persist run history
  let runRecord = null;
  if (workflowId) {
    try {
      runRecord = await prisma.workflowRun.create({
        data: {
          workflowId,
          userId,
          status,
          scope,
          nodeResults: nodeResults as Prisma.InputJsonValue,
          duration,
          completedAt: new Date(),
        },
      });
    } catch { }
  }

  return NextResponse.json({
    status,
    duration,
    nodeResults,
    runId: runRecord?.id,
  });
}
