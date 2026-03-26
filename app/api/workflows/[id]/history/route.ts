// app/api/workflows/[id]/history/route.ts
import { auth } from "@clerk/nextjs/server";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;

  const runs = await prisma.workflowRun.findMany({
    where: { workflowId: id, userId },
    orderBy: { createdAt: "desc" },
    take: 100,
  });

  return NextResponse.json({ runs });
}
