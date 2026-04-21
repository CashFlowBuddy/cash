import { authClient } from "@/lib/auth-client";
import { ChatLayoutShell } from "@/components/chat-layout-shell";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

export default async function ChatLayout({
  children,
  params,
}: Readonly<{
  children: React.ReactNode;
  params: Promise<{ id?: string }>;
}>) {
  const cookie = (await headers()).get("cookie") ?? "";
  const { data: session, error } = await authClient.getSession({
    fetchOptions: { headers: { cookie } },
  });

  if (!session || !session.user || error) {
    redirect("/auth/login");
  }

  const { id } = await params;

  return (
    <ChatLayoutShell selectedRoomId={id}>{children}</ChatLayoutShell>
  );
}
