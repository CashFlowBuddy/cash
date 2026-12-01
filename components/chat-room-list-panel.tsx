"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2, MessageCircle } from "lucide-react";
import { toast } from "sonner";

import { useAuth } from "@/components/auth-provider";
import { useChatSocketContext } from "@/components/socket-provider";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { getChatRooms } from "@/lib/api";
import type { ChatRoom, Message } from "@/lib/types";

type ChatRoomListPaneProps = {
  selectedRoomId?: string;
  className?: string;
};

export function ChatRoomListPanel({ selectedRoomId, className }: ChatRoomListPaneProps) {
  const router = useRouter();
  const { user, isPending } = useAuth();
  const { unread, socket } = useChatSocketContext();
  const [rooms, setRooms] = useState<ChatRoom[] | null>(null);

  useEffect(() => {
    if (isPending || !user) return;

    getChatRooms()
      .then((response) => setRooms(response))
      .catch((err) => {
        toast.error(err instanceof Error ? err.message : "Failed to load chat rooms");
        setRooms([]);
      })
      .finally(() => {
        setRooms((current) => current ?? []);
      });
  }, [isPending, user]);

  // Live updates: new messages in any room refresh the preview and re-sort
  useEffect(() => {
    if (!socket) return;

    const onRoomUpdated = (payload: {
      chatRoomId: string;
      message: Message;
      senderId: string;
    }) => {
      setRooms((current) => {
        if (!current) return current;
        const target = current.find((room) => room.id === payload.chatRoomId);
        if (!target) return current;

        const updatedRooms = current.map((room) =>
          room.id === payload.chatRoomId
            ? {
                ...room,
                messages: [
                  {
                    byUserId: payload.message.byUserId,
                    content: payload.message.content,
                    createdAt: payload.message.createdAt,
                  },
                ],
              }
            : room,
        );

        // Move the room with the freshest message to the top
        return updatedRooms.sort((a, b) => {
          const aDate = a.messages?.[0]?.createdAt
            ? new Date(a.messages[0].createdAt).getTime()
            : 0;
          const bDate = b.messages?.[0]?.createdAt
            ? new Date(b.messages[0].createdAt).getTime()
            : 0;
          return bDate - aDate;
        });
      });
    };

    socket.on("roomUpdated", onRoomUpdated);

    // Brand-new conversations (a buyer contacting the seller for the first
    // time) arrive through this event — prepend them to the list
    const onRoomCreated = (room: ChatRoom) => {
      setRooms((current) => {
        if (!current) return current;
        if (current.some((existing) => existing.id === room.id)) return current;
        return [room, ...current];
      });
    };
    socket.on("roomCreated", onRoomCreated);

    return () => {
      socket.off("roomUpdated", onRoomUpdated);
      socket.off("roomCreated", onRoomCreated);
    };
  }, [socket]);

  const loading = user ? rooms === null : false;

  const roomCards = useMemo(() => {
    return (rooms ?? []).map((room) => {
      const otherUser = room.users?.find((roomUser) => roomUser.id !== user?.id);
      const latestMessage = room.messages?.[0];
      const selected = selectedRoomId === room.id;
      const unreadCount = unread[room.id] ?? 0;
      const lastAt = latestMessage?.createdAt
        ? new Date(latestMessage.createdAt)
        : null;
      const timeLabel = lastAt
        ? lastAt.toLocaleDateString("hu-HU", {
            month: "short",
            day: "numeric",
          })
        : null;

      return (
        <button
          key={room.id}
          type="button"
          onClick={() => router.push(`/chat/${room.id}`)}
          className={`w-full rounded-lg border px-3 py-3 text-left transition ${
            selected
              ? "bg-muted border-primary/40"
              : unreadCount > 0
                ? "border-primary/40 hover:bg-muted/50"
                : "hover:bg-muted/50"
          }`}
        >
          <div className="flex items-start gap-3">
            <div className="relative shrink-0">
              <Avatar className="size-10">
                <AvatarImage src={otherUser?.image ?? undefined} alt={otherUser?.name ?? "User"} />
                <AvatarFallback>{otherUser?.name?.charAt(0) ?? "U"}</AvatarFallback>
              </Avatar>
              {unreadCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold text-white">
                  {unreadCount > 9 ? "9+" : unreadCount}
                </span>
              )}
            </div>

            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex items-center justify-between gap-2">
                <p className={`truncate ${unreadCount > 0 ? "font-semibold" : "font-medium"}`}>
                  {otherUser?.name ?? "Unknown user"}
                </p>
                {timeLabel && (
                  <span className="shrink-0 text-[10px] text-muted-foreground">{timeLabel}</span>
                )}
              </div>
              <div className="flex items-center justify-between gap-2">
                <p
                  className={`truncate text-sm ${
                    unreadCount > 0 ? "font-medium text-foreground" : "text-muted-foreground"
                  }`}
                >
                  {latestMessage
                    ? latestMessage.byUserId === user?.id
                      ? `You: ${latestMessage.content}`
                      : latestMessage.content
                    : room.forListing?.title ?? "No messages yet"}
                </p>
                {unreadCount > 0 && (
                  <span className="shrink-0 text-[10px] text-muted-foreground truncate max-w-24">
                    {room.forListing?.title ?? "Listing"}
                  </span>
                )}
              </div>
            </div>
          </div>
        </button>
      );
    });
  }, [rooms, router, selectedRoomId, user?.id, unread]);

  if (isPending) {
    return (
      <div className={`rounded-xl border p-4 ${className ?? ""}`}>
        <div className="py-8 flex justify-center">
          <Loader2 className="size-6 animate-spin text-muted-foreground" />
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className={`rounded-xl border p-4 space-y-4 ${className ?? ""}`}>
        <h2 className="text-lg font-semibold">Chats</h2>
        <p className="text-sm text-muted-foreground">Please log in to open your chat list.</p>
        <Button asChild>
          <Link href="/auth/login">Go to login</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className={`rounded-xl border p-3 space-y-3 ${className ?? ""}`}>
      <h2 className="text-lg font-semibold px-1">Chats</h2>

      {loading ? (
        <div className="py-8 flex justify-center">
          <Loader2 className="size-6 animate-spin text-muted-foreground" />
        </div>
      ) : (rooms ?? []).length === 0 ? (
        <div className="py-10 text-center space-y-2">
          <MessageCircle className="size-8 text-muted-foreground mx-auto" />
          <p className="text-muted-foreground">No conversations yet.</p>
          <p className="text-sm text-muted-foreground">Open a listing and click Message seller.</p>
        </div>
      ) : (
        <div className="space-y-2">{roomCards}</div>
      )}
    </div>
  );
}
