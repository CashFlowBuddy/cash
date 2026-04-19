"use client";

import { useCallback, useEffect, useRef } from "react";
import { io, Socket } from "socket.io-client";

import type { Message } from "@/lib/types";

type UserTypingPayload = {
  userId: string;
  userName: string;
  isTyping: boolean;
};

type UseChatSocketOptions = {
  enabled: boolean;
  onMessageHistory?: (messages: Message[]) => void;
  onNewMessage?: (message: Message) => void;
  onUserTyping?: (payload: UserTypingPayload) => void;
  onError?: (message: string) => void;
};

const SOCKET_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3000";

export function useChatSocket(options: UseChatSocketOptions) {
  const socketRef = useRef<Socket | null>(null);
  const { enabled, onMessageHistory, onNewMessage, onUserTyping, onError } = options;

  useEffect(() => {
    if (!enabled) return;

    const socket = io(SOCKET_URL, {
      withCredentials: true,
      transports: ["websocket", "polling"],
      reconnection: true,
    });

    socket.on("messageHistory", (messages: Message[]) => {
      onMessageHistory?.(messages);
    });

    socket.on("newMessage", (message: Message) => {
      onNewMessage?.(message);
    });

    socket.on("userTyping", (payload: UserTypingPayload) => {
      onUserTyping?.(payload);
    });

    socket.on("error", (payload: { message?: string } | string) => {
      if (typeof payload === "string") {
        onError?.(payload);
        return;
      }
      onError?.(payload?.message ?? "Socket error");
    });

    socketRef.current = socket;

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, [enabled, onMessageHistory, onNewMessage, onUserTyping, onError]);

  const joinRoom = useCallback((chatRoomId: string) => {
    socketRef.current?.emit("joinRoom", { chatRoomId });
  }, []);

  const leaveRoom = useCallback((chatRoomId: string) => {
    socketRef.current?.emit("leaveRoom", { chatRoomId });
  }, []);

  const sendMessage = useCallback((chatRoomId: string, content: string) => {
    socketRef.current?.emit("sendMessage", { chatRoomId, content });
  }, []);

  const sendTyping = useCallback((chatRoomId: string, isTyping: boolean) => {
    socketRef.current?.emit("typing", { chatRoomId, isTyping });
  }, []);

  return {
    joinRoom,
    leaveRoom,
    sendMessage,
    sendTyping,
  };
}
