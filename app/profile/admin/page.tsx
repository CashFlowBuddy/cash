import { LogoutButton } from "@/components/logoutButton";
import { authClient } from "@/lib/auth-client";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
  
export default async function AdminPage() {
  const cookie = (await headers()).get("cookie") ?? "";
  const { data: session, error} = await authClient.getSession({
    fetchOptions: { headers: { cookie } },
  });
  if(!session || !session.user || error) {
    redirect("/auth/login");
  }
  if (session.user.role !== "ADMIN") {
    redirect("/private");
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-zinc-50 dark:bg-black">
      <div className="w-full max-w-xl rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 shadow-sm">
        <h1 className="text-2xl font-semibold mb-2 text-black dark:text-zinc-50">Admin Area</h1>
        <p className="text-zinc-600 dark:text-zinc-400 mb-4">Only admins can access this page.</p>
        <div className="rounded-md bg-zinc-100 dark:bg-zinc-800 p-3 text-sm text-black dark:text-zinc-100">
          <div><span className="font-medium">Welcome,</span> {session.user?.name ?? session.user?.email ?? "Admin"}</div>
        </div>
        <div className="mt-4">
          <LogoutButton />
         </div>
       </div>
     </div>
   );
}
