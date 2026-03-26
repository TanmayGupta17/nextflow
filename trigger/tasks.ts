// trigger/tasks.ts
import { task } from "@trigger.dev/sdk/v3";
import { GoogleGenerativeAI, Part } from "@google/generative-ai";

// ---- LLM Task ----
export const runLLMTask = task({
  id: "run-llm",
  maxDuration: 120,
  run: async (payload: {
    model: string;
    systemPrompt?: string;
    userMessage: string;
    imageUrls?: string[];
  }) => {
    const genAI = new GoogleGenerativeAI(process.env.GOOGLE_GENERATIVE_AI_API_KEY!);
    const model = genAI.getGenerativeModel({ model: payload.model });

    const parts: Part[] = [];

    if (payload.systemPrompt) {
      parts.push({ text: `System: ${payload.systemPrompt}\n\n` });
    }

    // Add images if provided
    if (payload.imageUrls && payload.imageUrls.length > 0) {
      for (const url of payload.imageUrls) {
        try {
          const response = await fetch(url);
          const buffer = await response.arrayBuffer();
          const base64 = Buffer.from(buffer).toString("base64");
          const mimeType = response.headers.get("content-type") || "image/jpeg";
          parts.push({
            inlineData: {
              data: base64,
              mimeType: mimeType as "image/jpeg" | "image/png" | "image/webp" | "image/gif",
            },
          });
        } catch (e) {
          console.error("Failed to fetch image:", url, e);
        }
      }
    }

    parts.push({ text: payload.userMessage });

    const result = await model.generateContent(parts);
    const response = result.response;
    const text = response.text();

    return { output: text };
  },
});

// ---- Crop Image Task (FFmpeg via Trigger.dev) ----
export const cropImageTask = task({
  id: "crop-image",
  maxDuration: 120,
  run: async (payload: {
    imageUrl: string;
    x: number;       // percentage
    y: number;       // percentage
    width: number;   // percentage
    height: number;  // percentage
    transloaditKey: string;
    transloaditSecret: string;
  }) => {
    // Use Transloadit for FFmpeg crop
    const template = {
      steps: {
        import: {
          robot: "/http/import",
          url: payload.imageUrl,
        },
        crop: {
          robot: "/image/resize",
          use: "import",
          // Transloadit crop via coordinates
          output_meta: false,
        },
        export: {
          robot: "/file/store",
          use: "crop",
          provider: "transloadit",
        },
      },
    };

    // For now use Transloadit assembly
    const formData = new FormData();
    formData.append(
      "params",
      JSON.stringify({
        auth: { key: payload.transloaditKey },
        steps: {
          ":original": { robot: "/upload/handle" },
          cropped: {
            robot: "/image/resize",
            use: ":original",
            // x/y/width/height as px would need image dimensions
            // Using percentage-based crop simulation
            width: Math.round(payload.width * 10),
            height: Math.round(payload.height * 10),
            resize_strategy: "crop",
            gravity: "NorthWest",
          },
        },
      })
    );

    // Since we're importing from URL not uploading, use /http/import
    const assemblyResponse = await fetch("https://api2.transloadit.com/assemblies", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${payload.transloaditKey}`,
      },
      body: JSON.stringify({
        auth: { key: payload.transloaditKey },
        steps: {
          imported: {
            robot: "/http/import",
            url: payload.imageUrl,
          },
          cropped: {
            robot: "/image/resize",
            use: "imported",
            width: Math.max(1, Math.round(payload.width * 10)),
            height: Math.max(1, Math.round(payload.height * 10)),
            resize_strategy: "crop",
          },
        },
      }),
    });

    if (!assemblyResponse.ok) {
      const err = await assemblyResponse.text();
      throw new Error(`Transloadit error: ${err}`);
    }

    const assembly = await assemblyResponse.json();

    // Poll for result
    let result = assembly;
    const assemblyUrl = assembly.assembly_ssl_url || assembly.assembly_url;

    for (let i = 0; i < 30; i++) {
      if (result.ok === "ASSEMBLY_COMPLETED") break;
      if (result.error) throw new Error(result.message || "Assembly failed");
      await new Promise((r) => setTimeout(r, 2000));
      const poll = await fetch(assemblyUrl);
      result = await poll.json();
    }

    const files = result.results?.cropped;
    if (!files || files.length === 0) throw new Error("No cropped image returned");

    return { output: files[0].ssl_url || files[0].url };
  },
});

// ---- Extract Frame Task ----
export const extractFrameTask = task({
  id: "extract-frame",
  maxDuration: 180,
  run: async (payload: {
    videoUrl: string;
    timestamp: string; // seconds or "50%"
    transloaditKey: string;
  }) => {
    // Parse timestamp
    let offsetSeconds = 0;
    if (payload.timestamp.endsWith("%")) {
      // Percentage — Transloadit handles this
      offsetSeconds = -1; // sentinel
    } else {
      offsetSeconds = parseFloat(payload.timestamp) || 0;
    }

    const ffmpegArgs =
      offsetSeconds >= 0
        ? ["-ss", String(offsetSeconds), "-vframes", "1"]
        : ["-vframes", "1"];

    const assemblyResponse = await fetch("https://api2.transloadit.com/assemblies", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        auth: { key: payload.transloaditKey },
        steps: {
          imported: {
            robot: "/http/import",
            url: payload.videoUrl,
          },
          frame: {
            robot: "/video/thumbs",
            use: "imported",
            count: 1,
            offsets:
              offsetSeconds >= 0
                ? [offsetSeconds]
                : undefined,
            offset_unit: "seconds",
            format: "jpg",
          },
        },
      }),
    });

    if (!assemblyResponse.ok) {
      throw new Error(`Transloadit error: ${await assemblyResponse.text()}`);
    }

    const assembly = await assemblyResponse.json();
    let result = assembly;
    const assemblyUrl = assembly.assembly_ssl_url || assembly.assembly_url;

    for (let i = 0; i < 30; i++) {
      if (result.ok === "ASSEMBLY_COMPLETED") break;
      if (result.error) throw new Error(result.message || "Assembly failed");
      await new Promise((r) => setTimeout(r, 2000));
      const poll = await fetch(assemblyUrl);
      result = await poll.json();
    }

    const files = result.results?.frame;
    if (!files || files.length === 0) throw new Error("No frame extracted");

    return { output: files[0].ssl_url || files[0].url };
  },
});
