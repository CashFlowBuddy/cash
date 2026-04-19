"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2, MessageCircle } from "lucide-react";
import { toast } from "sonner";

import { useAuth } from "@/components/auth-provider";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { getChatRooms } from "@/lib/api";
import type { ChatRoom } from "@/lib/types";

type ChatRoomListPaneProps = {
  selectedRoomId?: string;
  className?: string;
};

export function ChatRoomListPanel({ selectedRoomId, className }: ChatRoomListPaneProps) {
  const router = useRouter();
  const { user, isPending } = useAuth();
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

  const loading = user ? rooms === null : false;

  const roomCards = useMemo(() => {
    return (rooms ?? []).map((room) => {
      const otherUser = room.users?.find((roomUser) => roomUser.id !== user?.id);
      const latestMessage = room.messages?.[0];
      const selected = selectedRoomId === room.id;

      return (
        <button
          key={room.id}
          type="button"
          onClick={() => router.push(`/chat/${room.id}`)}
          className={`w-full rounded-lg border px-3 py-3 text-left transition ${selected ? "bg-muted border-primary/40" : "hover:bg-muted/50"}`}
        >
          <div className="flex items-start gap-3">
            <Avatar className="size-10">
              <AvatarImage src={otherUser?.image ?? undefined} alt={otherUser?.name ?? "User"} />
              <AvatarFallback>{otherUser?.name?.charAt(0) ?? "U"}</AvatarFallback>
            </Avatar>

            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex items-center justify-between gap-2">
                <p className="font-medium">{otherUser?.name ?? "Unknown user"}</p>
                <p className="text-xs text-muted-foreground truncate min-w-0 flex-1">
                  {room.forListing?.title ?? "Listing"}
                </p>
              </div>
              <p className="text-sm text-muted-foreground truncate">
                {latestMessage?.content ?? "No messages yet"}
              </p>
            </div>
          </div>
        </button>
      );
    });
  }, [rooms, router, selectedRoomId, user?.id]);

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
