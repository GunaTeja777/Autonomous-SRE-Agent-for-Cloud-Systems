"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowRight } from "lucide-react";
import { useAuth } from "@/lib/auth";

export default function LoginPage() {
  const router = useRouter();
  const { login, loginDemo } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) return;
    setError(null);
    setSubmitting(true);
    try {
      await login(email.trim(), password);
      router.push("/dashboard");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to sign in. Check credentials."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#09090B] px-4 py-12">
      <div className="w-full max-w-sm rounded-lg border border-zinc-800 bg-[#111113] p-7">
        <Link
          href="/"
          className="inline-flex items-center gap-2 font-mono text-sm font-semibold text-zinc-100 mb-7"
        >
          <span className="inline-block h-2.5 w-2.5 rounded-xs bg-orange-500" />
          <span>aegis/sre</span>
        </Link>

        <h1 className="text-xl font-bold tracking-tight text-zinc-50">
          Sign in to workspace
        </h1>
        <p className="mt-1 text-xs text-zinc-400">
          Access your clusters, incident traces, and safety gates.
        </p>

        {error && (
          <div className="mt-4 rounded-md border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="block text-xs font-medium text-zinc-300 mb-1.5">
              Work Email
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-md border border-zinc-800 bg-[#09090B] px-3 py-2 text-sm text-zinc-100 placeholder-zinc-600 focus:border-zinc-500 focus:outline-none"
              placeholder="you@company.com"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-300 mb-1.5">
              Password
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-md border border-zinc-800 bg-[#09090B] px-3 py-2 text-sm text-zinc-100 placeholder-zinc-600 focus:border-zinc-500 focus:outline-none"
              placeholder="••••••••"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full inline-flex items-center justify-center gap-2 rounded-md bg-zinc-100 px-4 py-2 text-xs font-semibold text-zinc-950 hover:bg-white disabled:opacity-50 transition"
          >
            {submitting ? "Signing in..." : "Continue to Console"}
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </form>

        <button
          type="button"
          onClick={() => {
            setEmail("sre@aegissre.io");
            setPassword("aegis123");
            setError(null);
          }}
          className="mt-3 w-full rounded-md border border-zinc-800 bg-[#09090B] px-4 py-2 font-mono text-[11px] text-zinc-400 hover:border-zinc-700 hover:text-zinc-200 transition"
        >
          Fill Default Account (sre@aegissre.io / aegis123)
        </button>

        <button
          type="button"
          onClick={() => {
            loginDemo();
            router.push("/dashboard");
          }}
          className="mt-2 w-full rounded-md border border-zinc-800/60 bg-transparent px-4 py-2 text-xs font-medium text-zinc-500 hover:text-zinc-300 transition"
        >
          Explore Demo Workspace (No Backend)
        </button>

        <p className="mt-6 text-center text-xs text-zinc-500">
          No workspace yet?{" "}
          <Link href="/signup" className="text-zinc-200 hover:underline">
            Create organization
          </Link>
        </p>
      </div>
    </div>
  );
}
