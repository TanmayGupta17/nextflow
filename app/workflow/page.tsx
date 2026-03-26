// app/workflow/page.tsx
import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import WorkflowBuilder from "@/components/WorkflowBuilder";

export default async function WorkflowPage() {
  const { userId } = await auth();
  if (!userId) redirect("/sign-in");

  return <WorkflowBuilder />;
}
