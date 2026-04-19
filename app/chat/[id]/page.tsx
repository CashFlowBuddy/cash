"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, Loader2, Send, SquareArrowOutUpRight } from "lucide-react";
import { toast } from "sonner";

import { useAuth } from "@/components/auth-provider";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { getChatRooms, getMessageHistory } from "@/lib/api";
import type { ChatRoom, Message } from "@/lib/types";
import { useChatSocket } from "@/hooks/use-chat-socket";

export default function ChatRoomPage() {
  const params = useParams<{ id: string }>();
  const roomId = params?.id;
  const router = useRouter();

  const { user, isPending } = useAuth();

  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [messageText, setMessageText] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [room, setRoom] = useState<ChatRoom | null>(null);
  const [typingUserName, setTypingUserName] = useState("");

  const typingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  const scrollToBottom = useCallback(() => {
    if (!messagesEndRef.current) return;
    messagesEndRef.current.scrollIntoView({ behavior: "smooth" });
  }, []);

  const onMessageHistory = useCallback((history: Message[]) => {
    setMessages(history);
  }, []);

  const onNewMessage = useCallback((incomingMessage: Message) => {
    setMessages((currentMessages) => [...currentMessages, incomingMessage]);
  }, []);

  const onUserTyping = useCallback(
    (payload: { userId: string; userName: string; isTyping: boolean }) => {
      if (payload.userId === user?.id) return;
      setTypingUserName(payload.isTyping ? payload.userName : "");
    },
    [user?.id],
  );

  const onSocketError = useCallback((message: string) => {
    toast.error(message);
  }, []);

  const { joinRoom, leaveRoom, sendMessage, sendTyping } = useChatSocket({
    enabled: Boolean(roomId && user),
    onMessageHistory,
    onNewMessage,
    onUserTyping,
    onError: onSocketError,
  });

  useEffect(() => {
    if (isPending || !user || !roomId) return;

    Promise.all([getChatRooms(), getMessageHistory(roomId)])
      .then(([rooms, history]) => {
        const foundRoom = rooms.find((candidateRoom) => candidateRoom.id === roomId) ?? null;
        if (!foundRoom) {
          toast.error("Chat room not found");
          router.push("/chat");
          return;
        }

        setRoom(foundRoom);
        setMessages(history);
      })
      .catch((err) => {
        toast.error(err instanceof Error ? err.message : "Failed to load chat room");
      })
      .finally(() => {
        setLoading(false);
      });
  }, [isPending, user, roomId, router]);

  useEffect(() => {
    if (!roomId || !user) return;

    joinRoom(roomId);
    return () => {
      leaveRoom(roomId);
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
        typingTimeoutRef.current = null;
      }
    };
  }, [roomId, user, joinRoom, leaveRoom]);

  useEffect(() => {
    scrollToBottom();
  }, [messages, scrollToBottom]);

  const otherUser = useMemo(() => {
    return room?.users?.find((roomUser) => roomUser.id !== user?.id) ?? null;
  }, [room, user?.id]);

  const handleSendMessage = () => {
    if (!roomId || !messageText.trim() || sending) return;

    setSending(true);
    sendMessage(roomId, messageText.trim());
    sendTyping(roomId, false);
    setMessageText("");
    setSending(false);
  };

  const handleTypingChange = (nextValue: string) => {
    setMessageText(nextValue);

    if (!roomId) return;

    sendTyping(roomId, true);

    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    typingTimeoutRef.current = setTimeout(() => {
      sendTyping(roomId, false);
      typingTimeoutRef.current = null;
    }, 1000);
  };

  if (isPending) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 flex justify-center">
        <Loader2 className="size-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center space-y-3">
        <h1 className="text-2xl font-semibold">Please sign in to open chats</h1>
        <Button asChild>
          <Link href="/auth/login">Go to login</Link>
        </Button>
      </div>
    );
  }

  return (
    <Card>
      <CardHeader className="border-b flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0 flex-1">
          <Button asChild type="button" variant="ghost" size="icon" className="md:hidden shrink-0">
            <Link href="/chat">
              <ArrowLeft className="size-5" />
            </Link>
          </Button>

          <Avatar className="size-10 shrink-0" onClick={() => router.push(`/users/${otherUser?.id}`)} style={{ cursor: "pointer" }}>
            <AvatarImage src={otherUser?.image ?? undefined} alt={otherUser?.name ?? "User"} />
            <AvatarFallback>{otherUser?.name?.charAt(0) ?? "U"}</AvatarFallback>
          </Avatar>

          <div className="min-w-0 flex-1">
            <CardTitle className="text-base leading-tight truncate" onClick={() => router.push(`/users/${otherUser?.id}`)} style={{ cursor: "pointer" }}>
              {otherUser?.name ?? "User"}
            </CardTitle>
            <p className="text-xs text-muted-foreground truncate mt-0.5">
              {room?.forListing?.title ?? "Listing"}
            </p>
          </div>
        </div>
        <Button asChild type="button" variant="ghost" className="shrink-0 whitespace-nowrap">
          <Link href={`/${room?.forListing?.url}`} target="_blank" rel="noopener noreferrer">
            Open listing
            <SquareArrowOutUpRight className="size-5" />
          </Link>
        </Button>
      </CardHeader>

      <CardContent className="space-y-3">
        <div className="h-[55vh] overflow-y-auto rounded-md border p-3 space-y-2 bg-muted/20">
          {loading ? (
            <div className="h-full flex items-center justify-center">
              <Loader2 className="size-6 animate-spin text-muted-foreground" />
            </div>
          ) : messages.length === 0 ? (
            <p className="text-center text-sm text-muted-foreground pt-6">
              No messages yet. Start the conversation.
            </p>
          ) : (
            messages.map((message, index) => {
              const ownMessage = message.byUserId === user.id;
              const messageDate = new Date(message.createdAt);
              const key = message.id ?? `${message.createdAt}-${index}`;

              return (
                <div key={key} className={`flex ${ownMessage ? "justify-end" : "justify-start"}`}>
                  <div
                    className={`max-w-[80%] rounded-lg px-3 py-2 ${
                      ownMessage ? "bg-primary text-primary-foreground" : "bg-background border"
                    }`}
                  >
                    <p className="text-sm whitespace-pre-wrap">{message.content}</p>
                    <p className="text-[10px] opacity-70 mt-1 text-right">
                      {messageDate.toLocaleString("hu-HU")}
                    </p>
                  </div>
                </div>
              );
            })
          )}
          <div ref={messagesEndRef} />
        </div>

        {typingUserName ? (
          <p className="text-xs text-muted-foreground">{typingUserName} is typing...</p>
        ) : null}

        <div className="flex items-center gap-2">
          <Input
            placeholder="Write a message..."
            value={messageText}
            onChange={(event) => handleTypingChange(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey) {
                event.preventDefault();
                handleSendMessage();
              }
            }}
            disabled={loading}
          />
          <Button type="button" onClick={handleSendMessage} disabled={loading || !messageText.trim()}>
            {sending ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />}
            Send
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
