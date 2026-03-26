# NextFlow — LLM Workflow Builder

A pixel-perfect Krea.ai-inspired LLM workflow builder built with Next.js, React Flow, Clerk, Prisma, Trigger.dev, and Google Gemini.

---

## 🚀 Quick Start

### 1. Install dependencies

```bash
npm install
```

### 2. Set up environment variables

Copy `.env.local` and fill in your real keys:

```bash
# Already exists — just fill in the values
```

| Variable | Where to get it |
|---|---|
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | [clerk.com](https://clerk.com) → your app → API Keys |
| `CLERK_SECRET_KEY` | Same as above |
| `DATABASE_URL` | [neon.tech](https://neon.tech) → create a project → connection string |
| `GOOGLE_GENERATIVE_AI_API_KEY` | [aistudio.google.com](https://aistudio.google.com) → Get API Key |
| `TRIGGER_SECRET_KEY` | [trigger.dev](https://trigger.dev) → project → API Keys |
| `NEXT_PUBLIC_TRIGGER_PUBLIC_API_KEY` | Same as above |
| `NEXT_PUBLIC_TRANSLOADIT_KEY` | [transloadit.com](https://transloadit.com) → your account |
| `TRANSLOADIT_SECRET` | Same as above |

### 3. Set up the database

```bash
npx prisma generate
npx prisma db push
```

### 4. Set up Trigger.dev

```bash
npx trigger.dev@latest dev
```

This starts the Trigger.dev dev server which handles background task execution (LLM calls, FFmpeg crop, frame extraction).

### 5. Run the app

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

---

## 📁 Project Structure

```
nextflow/
├── app/
│   ├── page.tsx                    # Landing page
│   ├── layout.tsx                  # Root layout (Clerk provider)
│   ├── globals.css                 # Global styles (Krea dark theme)
│   ├── sign-in/                    # Clerk sign-in
│   ├── sign-up/                    # Clerk sign-up
│   ├── workflow/                   # Main app (protected)
│   └── api/
│       ├── workflows/              # CRUD for workflows
│       │   └── [id]/
│       │       ├── route.ts        # GET/DELETE workflow by ID
│       │       └── history/        # GET run history
│       └── run-workflow/           # Execute workflow
│
├── components/
│   ├── WorkflowBuilder.tsx         # Main orchestrator
│   ├── canvas/
│   │   ├── TopBar.tsx              # Header with run/save/undo
│   │   └── WorkflowCanvas.tsx      # React Flow canvas
│   ├── nodes/
│   │   ├── TextNode.tsx            # Text input node
│   │   ├── UploadImageNode.tsx     # Image upload via Transloadit
│   │   ├── UploadVideoNode.tsx     # Video upload via Transloadit
│   │   ├── LLMNode.tsx             # Google Gemini execution
│   │   ├── CropImageNode.tsx       # FFmpeg crop via Transloadit
│   │   ├── ExtractFrameNode.tsx    # FFmpeg frame extraction
│   │   └── NodeStatusBadge.tsx     # Running/success/error badge
│   └── sidebar/
│       ├── LeftSidebar.tsx         # Node palette (6 node types)
│       └── RightSidebar.tsx        # Workflow run history
│
├── store/
│   └── workflowStore.ts            # Zustand state (nodes, edges, history, undo/redo)
│
├── types/
│   └── index.ts                    # TypeScript types for all nodes
│
├── lib/
│   ├── prisma.ts                   # Prisma client singleton
│   └── utils.ts                    # cn(), formatDuration(), etc.
│
├── trigger/
│   └── tasks.ts                    # Trigger.dev tasks (LLM, crop, extract frame)
│
├── prisma/
│   └── schema.prisma               # DB schema (Workflow, WorkflowRun)
│
└── middleware.ts                   # Clerk auth middleware
```

---

## 🎨 Features

### Node Types (6 total)
| Node | Purpose | Integration |
|---|---|---|
| **Text** | Static text input | — |
| **Upload Image** | Image upload with preview | Transloadit |
| **Upload Video** | Video upload with player | Transloadit |
| **Run LLM** | AI text/vision generation | Google Gemini |
| **Crop Image** | Crop images by % | Transloadit/FFmpeg |
| **Extract Frame** | Pull frame from video | Transloadit/FFmpeg |

### Canvas Features
- ✅ React Flow with dot-grid background
- ✅ Smooth pan/zoom + MiniMap
- ✅ Drag nodes from sidebar OR click to add
- ✅ Animated purple edges
- ✅ Type-safe connections (image ↔ image, text ↔ text)
- ✅ DAG validation (no circular connections)
- ✅ Undo/Redo (50-step history)
- ✅ Delete nodes (Delete/Backspace key)
- ✅ Multi-select (Shift+click)
- ✅ Node glow animation during execution

### Execution
- ✅ Parallel execution for independent branches
- ✅ Topological sort for correct ordering
- ✅ Run all / Run selected / Run single
- ✅ Per-node status badges (running / success / error)
- ✅ Workflow run history with node-level details

### Auth & Persistence
- ✅ Clerk authentication (sign in / sign up)
- ✅ All routes protected
- ✅ Workflows saved to PostgreSQL via Prisma
- ✅ Run history persisted
- ✅ Export/import workflow as JSON

---

## 🚢 Deploy to Vercel

1. Push to GitHub
2. Import to [vercel.com](https://vercel.com)
3. Add all environment variables from `.env.local`
4. Deploy!

For Trigger.dev in production, deploy your tasks:
```bash
npx trigger.dev@latest deploy
```

---

## 🔑 API Keys Checklist

- [ ] Clerk (free) — [clerk.com](https://clerk.com)
- [ ] Neon PostgreSQL (free tier) — [neon.tech](https://neon.tech)
- [ ] Google AI Studio / Gemini (free) — [aistudio.google.com](https://aistudio.google.com)
- [ ] Trigger.dev (free) — [trigger.dev](https://trigger.dev)
- [ ] Transloadit (free trial) — [transloadit.com](https://transloadit.com)
"# nextflow"  
