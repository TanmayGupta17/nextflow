// app/page.tsx
import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import Link from "next/link";

export default async function HomePage() {
  const { userId } = await auth();
  if (userId) redirect("/workflow");

  return (
    <main className="min-h-screen bg-bg-primary flex flex-col items-center justify-center p-6">
      {/* Background dots */}
      <div
        className="fixed inset-0 opacity-30"
        style={{
          backgroundImage: "radial-gradient(circle, #333 1px, transparent 1px)",
          backgroundSize: "28px 28px",
        }}
      />

      <div className="relative z-10 flex flex-col items-center gap-8 max-w-2xl text-center">
        {/* Logo */}
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-accent-purple flex items-center justify-center">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" fill="white" strokeWidth="1.5" stroke="white" strokeLinejoin="round"/>
            </svg>
          </div>
          <span className="text-2xl font-bold text-text-primary tracking-tight">NextFlow</span>
        </div>

        {/* Headline */}
        <div className="flex flex-col gap-3">
          <h1 className="text-5xl font-bold text-text-primary leading-tight">
            Build LLM Workflows<br />
            <span className="text-accent-purple">Visually</span>
          </h1>
          <p className="text-text-secondary text-lg max-w-md mx-auto">
            Connect AI nodes, process images and video, and orchestrate complex LLM pipelines — without writing boilerplate.
          </p>
        </div>

        {/* CTA */}
        <div className="flex items-center gap-4">
          <Link
            href="/sign-up"
            className="px-6 py-3 bg-accent-purple hover:bg-accent-purple-dim text-white font-semibold rounded-xl transition-all duration-200 hover:shadow-lg hover:shadow-accent-purple-glow"
          >
            Get Started Free
          </Link>
          <Link
            href="/sign-in"
            className="px-6 py-3 border border-border-light text-text-secondary hover:text-text-primary hover:border-border-focus rounded-xl transition-all duration-200"
          >
            Sign In
          </Link>
        </div>

        {/* Feature grid */}
        <div className="grid grid-cols-3 gap-4 mt-4 w-full">
          {[
            { icon: "⚡", title: "Gemini API", desc: "Powered by Google's latest models" },
            { icon: "🔗", title: "React Flow", desc: "Drag-and-drop visual canvas" },
            { icon: "🚀", title: "Trigger.dev", desc: "Background task execution" },
          ].map((f) => (
            <div key={f.title} className="bg-bg-card border border-border rounded-xl p-4 text-left">
              <div className="text-2xl mb-2">{f.icon}</div>
              <div className="text-text-primary font-semibold text-sm">{f.title}</div>
              <div className="text-text-muted text-xs mt-1">{f.desc}</div>
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}
