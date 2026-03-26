// components/nodes/UploadImageNode.tsx
"use client";
import { memo, useCallback, useRef, useState } from "react";
import { NodeProps, Handle, Position } from "reactflow";
import { UploadImageNodeData } from "@/types";
import { useWorkflowStore } from "@/store/workflowStore";
import NodeStatusBadge from "./NodeStatusBadge";
import NodeLabelEditor from "./NodeLabelEditor";
import { Image as ImageIcon, Upload, X } from "lucide-react";

function UploadImageNode({ id, data, selected }: NodeProps<UploadImageNodeData>) {
  const updateNodeData = useWorkflowStore((s) => s.updateNodeData);
  const [uploading, setUploading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleUpload = useCallback(
    async (file: File) => {
      setUploading(true);
      try {
        const key = process.env.NEXT_PUBLIC_TRANSLOADIT_KEY;
        if (!key) {
          // Fallback: use object URL for local preview
          const url = URL.createObjectURL(file);
          updateNodeData(id, { imageUrl: url, fileName: file.name });
          return;
        }

        const formData = new FormData();
        formData.append("file", file);
        formData.append(
          "params",
          JSON.stringify({
            auth: { key },
            steps: {
              ":original": { robot: "/upload/handle" },
            },
          })
        );

        const res = await fetch("https://api2.transloadit.com/assemblies", {
          method: "POST",
          body: formData,
        });
        const data_ = await res.json();
        const assemblyUrl = data_.assembly_ssl_url || data_.assembly_url;

        // Poll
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
            imageUrl: files[0].ssl_url || files[0].url,
            fileName: file.name,
          });
        }
      } catch (err) {
        console.error("Upload failed", err);
        // Fallback to local preview
        const url = URL.createObjectURL(file);
        updateNodeData(id, { imageUrl: url, fileName: file.name });
      } finally {
        setUploading(false);
      }
    },
    [id, updateNodeData]
  );

  const handleFileChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) handleUpload(file);
    },
    [handleUpload]
  );

  return (
    <div className={`nf-node ${selected ? "selected" : ""}`}>
      <div className="nf-node-header">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-md bg-green-500/20 flex items-center justify-center">
            <ImageIcon size={12} className="text-green-400" />
          </div>
          <NodeLabelEditor nodeId={id} label={data.label} fallback="Upload Image" />
        </div>
        <NodeStatusBadge status={data.status} />
      </div>

      <div className="nf-node-body">
        <input
          ref={inputRef}
          type="file"
          accept="image/jpg,image/jpeg,image/png,image/webp,image/gif"
          onChange={handleFileChange}
          className="hidden"
        />

        {data.imageUrl ? (
          <div className="relative group">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={data.imageUrl}
              alt="uploaded"
              className="w-full h-32 object-cover rounded-lg border border-border"
            />
            <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity rounded-lg flex items-center justify-center gap-2">
              <button
                onClick={() => inputRef.current?.click()}
                className="p-1.5 bg-bg-card rounded-md text-text-secondary hover:text-text-primary"
              >
                <Upload size={14} />
              </button>
              <button
                onClick={() => updateNodeData(id, { imageUrl: undefined, fileName: undefined })}
                className="p-1.5 bg-bg-card rounded-md text-text-secondary hover:text-red-400"
              >
                <X size={14} />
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
            className="w-full h-24 border-2 border-dashed border-border hover:border-accent-purple rounded-lg flex flex-col items-center justify-center gap-2 text-text-muted hover:text-text-secondary transition-colors"
          >
            {uploading ? (
              <>
                <div className="w-4 h-4 border-2 border-accent-purple border-t-transparent rounded-full animate-spin" />
                <span className="text-xs">Uploading...</span>
              </>
            ) : (
              <>
                <Upload size={18} />
                <span className="text-xs">Click to upload image</span>
                <span className="text-xs text-text-dim">jpg, png, webp, gif</span>
              </>
            )}
          </button>
        )}
      </div>

      {/* Output handle */}
      <Handle
        type="source"
        position={Position.Right}
        id="output"
        data-handletype="image"
        style={{ background: "#22c55e" }}
      />
    </div>
  );
}

export default memo(UploadImageNode);
