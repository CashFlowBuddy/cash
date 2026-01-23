import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { AuthActions } from "@/components/auth/AuthActions";
import { auth } from "@/lib/auth";

export default async function PrivatePage() {
  const session = await auth.api.getSession({ headers: await headers() });
  const user = session?.user;
  if (!user) redirect("/login");

  return (
    <div className="flex min-h-screen items-center justify-center bg-zinc-50 dark:bg-black">
      <div className="w-full max-w-xl rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 shadow-sm">
        <h1 className="text-2xl font-semibold mb-2 text-black dark:text-zinc-50">Private Area</h1>
        <p className="text-zinc-600 dark:text-zinc-400 mb-4">Only visible to authenticated users.</p>
        <div className="rounded-md bg-zinc-100 dark:bg-zinc-800 p-3 text-sm text-black dark:text-zinc-100">
          <div><span className="font-medium">Name:</span> {user?.name ?? "—"}</div>
          <div><span className="font-medium">Email:</span> {user?.email ?? "—"}</div>
          <div><span className="font-medium">Role:</span> {user?.role ?? "USER"}</div>
        </div>
        <AuthActions />
      </div>
    </div>
  );
}
