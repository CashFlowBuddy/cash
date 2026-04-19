"use client";

import { useParams } from "next/navigation";

import { ChatRoomListPanel } from "@/components/chat-room-list-panel";

export default function ChatLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const params = useParams<{ id?: string }>();
  const selectedRoomId = params?.id;

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 grid grid-cols-1 md:grid-cols-[340px_1fr] gap-4">
      <ChatRoomListPanel
        selectedRoomId={selectedRoomId}
        className={selectedRoomId ? "hidden md:block" : "block"}
      />
      {children}
    </div>
  );
}
