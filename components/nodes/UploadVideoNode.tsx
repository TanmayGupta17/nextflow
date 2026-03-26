// components/nodes/UploadVideoNode.tsx
"use client";
import { memo, useCallback, useRef, useState } from "react";
import { NodeProps, Handle, Position } from "reactflow";
import { UploadVideoNodeData } from "@/types";
import { useWorkflowStore } from "@/store/workflowStore";
import NodeStatusBadge from "./NodeStatusBadge";
import NodeLabelEditor from "./NodeLabelEditor";
import { Video, Upload, X } from "lucide-react";

function UploadVideoNode({ id, data, selected }: NodeProps<UploadVideoNodeData>) {
  const updateNodeData = useWorkflowStore((s) => s.updateNodeData);
  const [uploading, setUploading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleUpload = useCallback(
    async (file: File) => {
      setUploading(true);
      try {
        const key = process.env.NEXT_PUBLIC_TRANSLOADIT_KEY;
        if (!key) {
          const url = URL.createObjectURL(file);
          updateNodeData(id, { videoUrl: url, fileName: file.name });
          return;
        }

        const formData = new FormData();
        formData.append("file", file);
        formData.append(
          "params",
          JSON.stringify({
            auth: { key },
            steps: { ":original": { robot: "/upload/handle" } },
          })
        );

        const res = await fetch("https://api2.transloadit.com/assemblies", {
          method: "POST",
          body: formData,
        });
        const data_ = await res.json();
        const assemblyUrl = data_.assembly_ssl_url || data_.assembly_url;

        let result = data_;
        for (let i = 0; i < 20; i++) {
          if (result.ok === "ASSEMBLY_COMPLETED") break;
          if (result.error) throw new Error(result.message);
          await new Promise((r) => setTimeout(r, 1500));
          result = await (await fetch(assemblyUrl)).json();
        }

        const files = result.uploads;
        if (files?.length) {
          updateNodeData(id, {
            videoUrl: files[0].ssl_url || files[0].url,
            fileName: file.name,
          });
        }
      } catch (err) {
        console.error("Upload failed", err);
        const url = URL.createObjectURL(file);
        updateNodeData(id, { videoUrl: url, fileName: file.name });
      } finally {
        setUploading(false);
      }
    },
    [id, updateNodeData]
  );

  return (
    <div className={`nf-node ${selected ? "selected" : ""}`}>
      <div className="nf-node-header">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-md bg-orange-500/20 flex items-center justify-center">
            <Video size={12} className="text-orange-400" />
          </div>
          <NodeLabelEditor nodeId={id} label={data.label} fallback="Upload Video" />
        </div>
        <NodeStatusBadge status={data.status} />
      </div>

      <div className="nf-node-body">
        <input
          ref={inputRef}
          type="file"
          accept="video/mp4,video/mov,video/webm,video/m4v"
          onChange={(e) => { const f = e.target.files?.[0]; if (f) handleUpload(f); }}
          className="hidden"
        />

        {data.videoUrl ? (
          <div className="relative group">
            <video
              src={data.videoUrl}
              className="w-full h-32 object-cover rounded-lg border border-border"
              controls
            />
            <div className="absolute top-2 right-2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
              <button
                onClick={() => inputRef.current?.click()}
                className="p-1 bg-bg-card/80 rounded text-text-secondary hover:text-text-primary"
              >
                <Upload size={12} />
              </button>
              <button
                onClick={() => updateNodeData(id, { videoUrl: undefined, fileName: undefined })}
                className="p-1 bg-bg-card/80 rounded text-text-secondary hover:text-red-400"
              >
                <X size={12} />
              </button>
            </div>
            {data.fileName && (
              <div className="text-text-muted text-xs mt-1 truncate">{data.fileName}</div>
            )}
          </div>
        ) : (
          <button
            onClick={() => inputRef.current?.click()}
            disabled={uploading}
            className="w-full h-24 border-2 border-dashed border-border hover:border-orange-500 rounded-lg flex flex-col items-center justify-center gap-2 text-text-muted hover:text-text-secondary transition-colors"
          >
            {uploading ? (
              <>
                <div className="w-4 h-4 border-2 border-orange-500 border-t-transparent rounded-full animate-spin" />
                <span className="text-xs">Uploading...</span>
              </>
            ) : (
              <>
                <Upload size={18} />
                <span className="text-xs">Click to upload video</span>
                <span className="text-xs text-text-dim">mp4, mov, webm, m4v</span>
              </>
            )}
          </button>
        )}
      </div>

      <Handle
        type="source"
        position={Position.Right}
        id="output"
        data-handletype="video"
        style={{ background: "#f97316" }}
      />
    </div>
  );
}

export default memo(UploadVideoNode);
