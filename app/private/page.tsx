import { LogoutButton } from "@/components/logoutButton";
import { authClient } from "@/lib/auth-client";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
  
export default async function PrivatePage() {
  const cookie = (await headers()).get("cookie") ?? "";
  const { data: session, error} = await authClient.getSession({
    fetchOptions: { headers: { cookie } },
  });
  if(!session || !session.user ||error) {
    redirect("/auth/login");
  }
  const user = session.user;
  
  return (
    <div className="flex min-h-screen items-center justify-center bg-zinc-50 dark:bg-black">
      <div className="w-full max-w-xl rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 shadow-sm">
        <h1 className="text-2xl font-semibold mb-2 text-black dark:text-zinc-50">
          Private Area
        </h1>
        <p className="text-zinc-600 dark:text-zinc-400 mb-4">
          Only visible to authenticated users.
        </p>
        <div className="rounded-md bg-zinc-100 dark:bg-zinc-800 p-3 text-sm text-black dark:text-zinc-100">
          <div>
            <span className="font-medium">Name:</span> {user?.name ?? "—"}
          </div>
          <div>
            <span className="font-medium">Email:</span> {user?.email ?? "—"}
          </div>
          <div>
            <span className="font-medium">Role:</span> {user?.role ?? "—"}
          </div>
        </div>
        <div className="mt-4">
          <LogoutButton />
        </div>
      </div>
    </div>
  );
}
