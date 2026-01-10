"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useSession, signOut } from "@/lib/auth-client";

export default function AdminPage() {
  const router = useRouter();
  const { data, isPending, error } = useSession();

  const user = data?.user as { name?: string | null; email?: string | null; role?: "USER" | "ADMIN" } | undefined;

  useEffect(() => {
    if (!isPending) {
      if (!user) {
        router.replace("/login");
      } else if (user.role !== "ADMIN") {
        router.replace("/private");
      }
    }
  }, [isPending, user, router]);

  if (isPending) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="text-zinc-600 dark:text-zinc-400">Loading…</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="text-red-600 dark:text-red-400">{String(error)}</div>
      </div>
    );
  }

  if (!user || user.role !== "ADMIN") return null;

  return (
    <div className="flex min-h-screen items-center justify-center bg-zinc-50 dark:bg-black">
      <div className="w-full max-w-xl rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 shadow-sm">
        <h1 className="text-2xl font-semibold mb-2 text-black dark:text-zinc-50">Admin Area</h1>
        <p className="text-zinc-600 dark:text-zinc-400 mb-4">Only admins can access this page.</p>
        <div className="rounded-md bg-zinc-100 dark:bg-zinc-800 p-3 text-sm text-black dark:text-zinc-100">
          <div><span className="font-medium">Welcome,</span> {user.name ?? user.email ?? "Admin"}</div>
          <div><span className="font-medium">Role:</span> {user.role}</div>
        </div>
        <div className="mt-6 flex gap-3">
          <button
            className="rounded-md bg-black text-white dark:bg-zinc-50 dark:text-black px-4 py-2"
            onClick={() => router.push("/")}
          >
            Go Home
          </button>
          <button
            className="rounded-md bg-zinc-200 text-black dark:bg-zinc-800 dark:text-zinc-50 px-4 py-2"
            onClick={() => signOut()}
          >
            Sign Out
          </button>
        </div>
      </div>
    </div>
  );
}
