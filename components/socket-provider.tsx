"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { io, type Socket } from "socket.io-client";
import { useAuth } from "@/components/auth-provider";

const SOCKET_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3000";

interface SocketContextValue {
  socket: Socket | null;
  connected: boolean;
  /** roomId -> unread message count */
  unread: Record<string, number>;
  totalUnread: number;
  markRoomRead: (chatRoomId: string) => void;
}

const SocketContext = createContext<SocketContextValue | null>(null);

export function SocketProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [socket, setSocket] = useState<Socket | null>(null);
  const [connected, setConnected] = useState(false);
  const [unread, setUnread] = useState<Record<string, number>>({});
  const unreadRef = useRef<Record<string, number>>({});

  useEffect(() => {
    if (!user) {
      setSocket(null);
      setConnected(false);
      setUnread({});
      return;
    }

    const client = io(SOCKET_URL, {
      withCredentials: true,
      transports: ["websocket", "polling"],
      reconnection: true,
    });

    client.on("connect", () => setConnected(true));
    client.on("disconnect", () => setConnected(false));

    client.on("unreadCounts", (counts: Record<string, number>) => {
      // A count of 0 for a room clears it
      const next = { ...unreadRef.current };
      for (const [roomId, count] of Object.entries(counts)) {
        if (count > 0) {
          next[roomId] = count;
        } else {
          delete next[roomId];
        }
      }
      unreadRef.current = next;
      setUnread(next);
    });

    setSocket(client);

    return () => {
      client.disconnect();
      setSocket(null);
      setConnected(false);
    };
  }, [user?.id]);

  const markRoomRead = useCallback((chatRoomId: string) => {
    socket?.emit("readRoom", { chatRoomId });
  }, [socket]);

  const totalUnread = useMemo(
    () => Object.values(unread).reduce((sum, count) => sum + count, 0),
    [unread],
  );

  // Reflect unread messages in the browser tab title
  useEffect(() => {
    const base = "CashFlowBuddy";
    document.title = totalUnread > 0 ? `(${totalUnread}) ${base}` : base;
  }, [totalUnread]);

  return (
    <SocketContext.Provider
      value={{ socket, connected, unread, totalUnread, markRoomRead }}
    >
      {children}
    </SocketContext.Provider>
  );
}

export function useChatSocketContext() {
  const ctx = useContext(SocketContext);
  if (!ctx) {
    throw new Error("useChatSocketContext must be used within SocketProvider");
  }
  return ctx;
}
