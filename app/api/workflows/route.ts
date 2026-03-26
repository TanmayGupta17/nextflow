// app/api/workflows/route.ts
import { auth } from "@clerk/nextjs/server";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const SaveWorkflowSchema = z.object({
  id: z.string().optional(),
  name: z.string().min(1).max(200),
  nodes: z.array(z.any()),
  edges: z.array(z.any()),
});

export async function GET() {
  try {
    const { userId } = await auth();
    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const workflows = await prisma.workflow.findMany({
      where: { userId },
      orderBy: { updatedAt: "desc" },
      select: { id: true, name: true, updatedAt: true, createdAt: true },
    });

    return NextResponse.json({ workflows });
  } catch (error) {
    console.error("GET /api/workflows failed", error);
    const details = error instanceof Error ? error.message : String(error);
    return NextResponse.json(
      {
        error: "Failed to fetch workflows",
        ...(process.env.NODE_ENV === "development" ? { details } : {}),
      },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const { userId } = await auth();
    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = await req.json();
    const parsed = SaveWorkflowSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    }

    const { id, name, nodes, edges } = parsed.data;

    if (id) {
      // Update existing
      const existing = await prisma.workflow.findFirst({ where: { id, userId } });
      if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });

      const updated = await prisma.workflow.update({
        where: { id },
        data: { name, nodes, edges },
      });
      return NextResponse.json({ workflow: updated });
    }

    // Create new
    const workflow = await prisma.workflow.create({
      data: { name, nodes, edges, userId },
    });
    return NextResponse.json({ workflow }, { status: 201 });
  } catch (error) {
    console.error("POST /api/workflows failed", error);
    const details = error instanceof Error ? error.message : String(error);
    return NextResponse.json(
      {
        error: "Failed to save workflow",
        ...(process.env.NODE_ENV === "development" ? { details } : {}),
      },
      { status: 500 }
    );
  }
}
