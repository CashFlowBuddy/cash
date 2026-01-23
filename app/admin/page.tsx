import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { AuthActions } from "@/components/auth/AuthActions";
import { auth } from "@/lib/auth";

export default async function AdminPage() {
  const session = await auth.api.getSession({ headers: await headers() });
  const user = session?.user;
  if (!user) redirect("/login");
  if (user.role !== "ADMIN") redirect("/private");

  return (
    <div className="flex min-h-screen items-center justify-center bg-zinc-50 dark:bg-black">
      <div className="w-full max-w-xl rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 shadow-sm">
        <h1 className="text-2xl font-semibold mb-2 text-black dark:text-zinc-50">Admin Area</h1>
        <p className="text-zinc-600 dark:text-zinc-400 mb-4">Only admins can access this page.</p>
        <div className="rounded-md bg-zinc-100 dark:bg-zinc-800 p-3 text-sm text-black dark:text-zinc-100">
          <div><span className="font-medium">Welcome,</span> {user.name ?? user.email ?? "Admin"}</div>
          <div><span className="font-medium">Role:</span> {user.role}</div>
        </div>
        <AuthActions />
      </div>
    </div>
  );
}
