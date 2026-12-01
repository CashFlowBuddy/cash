"use client";

import { useCallback, useEffect, useRef } from "react";

import type { Message, Offer } from "@/lib/types";
import { useChatSocketContext } from "@/components/socket-provider";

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
  onNewOffer?: (offer: Offer) => void;
  onOfferUpdated?: (offer: Offer) => void;
  onError?: (message: string) => void;
};

/**
 * Thin wrapper over the global SocketProvider connection. Callbacks are kept
 * in refs so the shared socket is never torn down when a chat page re-renders.
 */
export function useChatSocket(options: UseChatSocketOptions) {
  const { socket, markRoomRead } = useChatSocketContext();
  const optionsRef = useRef(options);
  optionsRef.current = options;

  useEffect(() => {
    if (!socket) return;

    const onHistory = (messages: Message[]) =>
      optionsRef.current.onMessageHistory?.(messages);
    const onNewMessage = (message: Message) =>
      optionsRef.current.onNewMessage?.(message);
    const onUserTyping = (payload: UserTypingPayload) =>
      optionsRef.current.onUserTyping?.(payload);
    const onNewOffer = (offer: Offer) =>
      optionsRef.current.onNewOffer?.(offer);
    const onOfferUpdated = (offer: Offer) =>
      optionsRef.current.onOfferUpdated?.(offer);
    const onError = (payload: { message?: string } | string) => {
      const message =
        typeof payload === "string" ? payload : (payload?.message ?? "Socket error");
      optionsRef.current.onError?.(message);
    };

    socket.on("messageHistory", onHistory);
    socket.on("newMessage", onNewMessage);
    socket.on("userTyping", onUserTyping);
    socket.on("newOffer", onNewOffer);
    socket.on("offerUpdated", onOfferUpdated);
    socket.on("error", onError);

    return () => {
      socket.off("messageHistory", onHistory);
      socket.off("newMessage", onNewMessage);
      socket.off("userTyping", onUserTyping);
      socket.off("newOffer", onNewOffer);
      socket.off("offerUpdated", onOfferUpdated);
      socket.off("error", onError);
    };
  }, [socket]);

  const joinRoom = useCallback(
    (chatRoomId: string) => {
      socket?.emit("joinRoom", { chatRoomId });
    },
    [socket],
  );

  const leaveRoom = useCallback(
    (chatRoomId: string) => {
      socket?.emit("leaveRoom", { chatRoomId });
    },
    [socket],
  );

  const sendMessage = useCallback(
    (chatRoomId: string, content: string) => {
      socket?.emit("sendMessage", { chatRoomId, content });
    },
    [socket],
  );

  const sendTyping = useCallback(
    (chatRoomId: string, isTyping: boolean) => {
      socket?.emit("typing", { chatRoomId, isTyping });
    },
    [socket],
  );

  return { joinRoom, leaveRoom, sendMessage, sendTyping, markRoomRead };
}
