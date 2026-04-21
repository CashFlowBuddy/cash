import { authClient } from "@/lib/auth-client";
import { ChatLayoutShell } from "@/components/chat-layout-shell";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

export default async function ChatLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const cookie = (await headers()).get("cookie") ?? "";
  const { data: session, error } = await authClient.getSession({
    fetchOptions: { headers: { cookie } },
  });

  if (!session || !session.user || error) {
    redirect("/auth/login");
  }

  return (
    <ChatLayoutShell>{children}</ChatLayoutShell>
  );
}
