import { authClient } from "@/lib/auth-client";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

export default async function AdminLayout({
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

  if (session.user.role !== "ADMIN") {
    redirect("/profile");
  }

  return children;
}