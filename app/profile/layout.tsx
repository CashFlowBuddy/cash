import { authClient } from "@/lib/auth-client";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { ProfileSidebar } from "@/components/profile-sidebar";

export default async function AccountLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const cookie = (await headers()).get("cookie") ?? "";
  const { data: session, error } = await authClient.getSession({
    fetchOptions: { headers: { cookie } },
  });

  if (!session || !session.user || error) {
    redirect("/auth/login");
  }

  return (
    <div className="mx-auto max-w-7xl flex flex-col md:flex-row">
      <ProfileSidebar />
      <main className="flex-1 p-4 md:py-8 md:px-10">{children}</main>
    </div>
  );
}
