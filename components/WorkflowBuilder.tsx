// components/WorkflowBuilder.tsx
"use client";
import { useCallback, useEffect } from "react";
import { useWorkflowStore } from "@/store/workflowStore";
import TopBar from "@/components/canvas/TopBar";
import LeftSidebar from "@/components/sidebar/LeftSidebar";
import RightSidebar from "@/components/sidebar/RightSidebar";
import WorkflowCanvas from "@/components/canvas/WorkflowCanvas";
import { WorkflowRunEntry, NodeRunResult } from "@/types";

export default function WorkflowBuilder() {
  const {
    nodes,
    edges,
    workflowId,
    workflowName,
    setWorkflowId,
    isRunning,
    setIsRunning,
    updateNodeData,
    updateNodeStatus,
    addHistoryEntry,
    setRunHistory,
  } = useWorkflowStore();

  // Load or create workflow on mount
  useEffect(() => {
    const init = async () => {
      try {
        const res = await fetch("/api/workflows");
        let data: { workflows?: Array<{ id: string; name: string }>; error?: string } = {};
        const contentType = res.headers.get("content-type") || "";
        if (contentType.includes("application/json")) {
          data = await res.json();
        }
        if (!res.ok) {
          if (res.status === 401) {
            window.location.href = "/sign-in";
            return;
          }
          console.error("Failed to load workflows", {
            status: res.status,
            error: data.error || "Unknown API error",
          });
          return;
        }

        const workflows = data.workflows ?? [];
        if (workflows.length > 0) {
          const wf = workflows[0];
          setWorkflowId(wf.id);
          useWorkflowStore.getState().setWorkflowName(wf.name);

          // Load full workflow with nodes/edges
          const detailRes = await fetch(`/api/workflows/${wf.id}`);
          const detailData = await detailRes.json();
          if (detailRes.ok && detailData.workflow) {
            useWorkflowStore.getState().setNodes(detailData.workflow.nodes || []);
            useWorkflowStore.getState().setEdges(detailData.workflow.edges || []);
            // Load run history
            const historyRes = await fetch(`/api/workflows/${wf.id}/history`);
            const historyData = await historyRes.json();
            if (historyRes.ok && historyData.runs) {
              setRunHistory(
                historyData.runs.map((r: {
                  id: string;
                  createdAt: string;
                  status: string;
                  scope: string;
                  duration: number;
                  nodeResults: Record<string, NodeRunResult>;
                }) => ({
                  id: r.id,
                  timestamp: new Date(r.createdAt),
                  status: r.status as "success" | "failed" | "partial",
                  scope: r.scope as "full" | "partial" | "single",
                  duration: r.duration,
                  nodeResults: r.nodeResults,
                }))
              );
            }
          }
        } else {
          // Create a new workflow
          const createRes = await fetch("/api/workflows", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ name: "My First Workflow", nodes: [], edges: [] }),
          });
          const createData = await createRes.json();
          if (!createRes.ok) {
            console.error("Failed to create workflow", {
              status: createRes.status,
              error: createData.error || "Unknown API error",
            });
            return;
          }
          if (createData.workflow) {
            setWorkflowId(createData.workflow.id);
          }
        }
      } catch (err) {
        console.error("Workflow init failed", err);
      }
    };
    init();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSave = useCallback(async () => {
    try {
      const body = { id: workflowId ?? undefined, name: workflowName, nodes, edges };
      const res = await fetch("/api/workflows", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (data.workflow?.id && !workflowId) {
        setWorkflowId(data.workflow.id);
      }
    } catch (err) {
      console.error("Save failed", err);
    }
  }, [workflowId, workflowName, nodes, edges, setWorkflowId]);

  const handleRun = useCallback(
    async (scope: "full" | "partial" | "single", selectedIds?: string[]) => {
      if (isRunning) return;
      setIsRunning(true);

      // Reset all node statuses
      nodes.forEach((n) => updateNodeStatus(n.id, "idle"));

      // Mark running nodes
      const targetIds =
        scope !== "full" && selectedIds?.length ? selectedIds : nodes.map((n) => n.id);
      targetIds.forEach((id) => updateNodeStatus(id, "running"));

      const startTime = Date.now();

      try {
        const res = await fetch("/api/run-workflow", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            workflowId,
            nodes,
            edges,
            selectedNodeIds: selectedIds,
            scope,
          }),
        });

        const result = await res.json();

        // Update node statuses and outputs from results
        if (result.nodeResults) {
          Object.entries(result.nodeResults).forEach(([nodeId, nodeResult]) => {
            const r = nodeResult as NodeRunResult;
            updateNodeStatus(nodeId, r.status === "success" ? "success" : "error");
            if (r.output !== undefined) {
              updateNodeData(nodeId, { output: r.output } as Record<string, unknown>);
            }
          });
        }

        // Reset non-executed nodes to idle
        nodes
          .filter((n) => !targetIds.includes(n.id))
          .forEach((n) => updateNodeStatus(n.id, "idle"));

        // Add to history
        const entry: WorkflowRunEntry = {
          id: result.runId || `local-${Date.now()}`,
          timestamp: new Date(),
          status: result.status,
          duration: Date.now() - startTime,
          scope,
          nodeResults: result.nodeResults || {},
        };
        addHistoryEntry(entry);

        // Auto-save after run
        await handleSave();
      } catch (err) {
        console.error("Run failed", err);
        targetIds.forEach((id) => updateNodeStatus(id, "error"));
      } finally {
        setIsRunning(false);
      }
    },
    [isRunning, nodes, edges, workflowId, setIsRunning, updateNodeStatus, updateNodeData, addHistoryEntry, handleSave]
  );

  return (
    <div className="flex flex-col h-screen overflow-hidden bg-bg-primary">
      <TopBar onRun={handleRun} onSave={handleSave} isRunning={isRunning} />
      <div className="flex flex-1 min-h-0">
        <LeftSidebar />
        <main className="flex-1 relative min-w-0">
          <WorkflowCanvas />
        </main>
        <RightSidebar />
      </div>
    </div>
  );
}
