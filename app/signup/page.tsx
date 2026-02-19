"use client";
import { useState } from "react";
import Link from "next/link";
import { authClient } from "@/lib/auth-client";


export default function RegisterPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleRegister(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const { data, error } = await authClient.signUp.email({ name, email, password, callbackURL: process.env.NEXT_PUBLIC_URL + "/private" });
      if (error) throw error;
    } catch (err: any) {
      setError(err?.message ?? "Registration failed");
    } finally {
      setLoading(false);
    }
  }

  async function handleGithub() {
    setLoading(true);
    setError(null);
    try {
      const { data, error } = await authClient.signIn.social({ provider: "github", callbackURL: process.env.NEXT_PUBLIC_URL + "/private" });
      if (error) throw error;
    } catch (err: any) {
      setError(err?.message ?? "GitHub signup failed");
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-zinc-50 dark:bg-black">
      <div className="w-full max-w-md rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 shadow-sm">
        <h1 className="text-2xl font-semibold mb-4 text-black dark:text-zinc-50">
          Create your account
        </h1>
        {error && (
          <div className="mb-3 text-sm text-red-600 dark:text-red-400">{error}</div>
        )}
        <form className="space-y-3" onSubmit={handleRegister}>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Name"
            className="w-full rounded-md border px-3 py-2 bg-white dark:bg-zinc-800 border-zinc-200 dark:border-zinc-700 text-black dark:text-zinc-50"
            required
          />
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Email"
            className="w-full rounded-md border px-3 py-2 bg-white dark:bg-zinc-800 border-zinc-200 dark:border-zinc-700 text-black dark:text-zinc-50"
            required
          />
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Password"
            className="w-full rounded-md border px-3 py-2 bg-white dark:bg-zinc-800 border-zinc-200 dark:border-zinc-700 text-black dark:text-zinc-50"
            required
          />
          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-md bg-black text-white dark:bg-zinc-50 dark:text-black py-2 disabled:opacity-60"
          >
            {loading ? "Creating…" : "Create account"}
          </button>
        </form>
        <p className="mt-4 text-sm text-zinc-600 dark:text-zinc-400">
          Already have an account? <Link className="underline" href="/login">Sign in</Link>
        </p>
        <div className="mt-4 flex items-center">
          <div className="h-px flex-1 bg-zinc-200 dark:bg-zinc-700" />
          <span className="mx-3 text-xs text-zinc-500 dark:text-zinc-400">OR</span>
          <div className="h-px flex-1 bg-zinc-200 dark:bg-zinc-700" />
        </div>
        <button
          onClick={handleGithub}
          disabled={loading}
          className="mt-4 w-full rounded-md bg-[#24292e] text-white py-2 disabled:opacity-60"
        >
          {loading ? "Redirecting…" : "Continue with GitHub"}
        </button>
      </div>
    </div>
  );
}