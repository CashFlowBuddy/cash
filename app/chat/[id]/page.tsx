"use client";

import { useCallback, useEffect, useMemo, useRef, useState, Fragment } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  BadgeDollarSign,
  Check,
  Flag,
  Loader2,
  Plus,
  Send,
  SquareArrowOutUpRight,
  X,
} from "lucide-react";
import { toast } from "sonner";

import { useAuth } from "@/components/auth-provider";
import { ReportButton } from "@/components/report-button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  getChatRooms,
  getMessageHistory,
  getOffers,
  getUserOnline,
  counterOffer,
  makeOffer,
  respondToOffer,
  withdrawOffer,
} from "@/lib/api";
import type { ChatRoom, Message, Offer } from "@/lib/types";
import { STATUS_LABELS } from "@/lib/types";
import { formatPrice, isPriceReduced } from "@/lib/utils";
import { useChatSocket } from "@/hooks/use-chat-socket";

const OFFER_STATUS_STYLES: Record<string, string> = {
  PENDING: "border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-400",
  ACCEPTED: "border-primary/40 bg-primary/10 text-primary",
  DECLINED: "text-muted-foreground",
  WITHDRAWN: "text-muted-foreground",
  COUNTERED: "text-muted-foreground",
};

const OFFER_STATUS_LABELS: Record<string, string> = {
  PENDING: "Pending",
  ACCEPTED: "Accepted",
  DECLINED: "Declined",
  WITHDRAWN: "Withdrawn",
  COUNTERED: "Countered",
};

function daySeparatorLabel(date: Date): string {
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);

  if (date.toDateString() === today.toDateString()) return "Today";
  if (date.toDateString() === yesterday.toDateString()) return "Yesterday";
  return date.toLocaleDateString("hu-HU", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

/**
 * Canonical message identity — author + creation time. Stable across
 * payload shapes (socket rows carry an id, history rows may not), so
 * dedupe and React keys never collide.
 */
function messageKey(message: Message): string {
  return `${message.byUserId}-${message.createdAt}`;
}

export default function ChatRoomPage() {
  const params = useParams<{ id: string }>();
  const roomId = params?.id;
  const router = useRouter();

  const { user, isPending } = useAuth();

  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [messageText, setMessageText] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [hasMoreMessages, setHasMoreMessages] = useState(false);
  const [oldestCursor, setOldestCursor] = useState<string | null>(null);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [room, setRoom] = useState<ChatRoom | null>(null);
  const [typingUserName, setTypingUserName] = useState("");
  const [otherUserOnline, setOtherUserOnline] = useState(false);

  // Offers
  const [offers, setOffers] = useState<Offer[]>([]);
  const [offersOpen, setOffersOpen] = useState(false);
  const [offerView, setOfferView] = useState<"list" | "new" | "counter">("list");
  const [offerAmount, setOfferAmount] = useState("");
  const [counterTarget, setCounterTarget] = useState<Offer | null>(null);
  const [counterAmount, setCounterAmount] = useState("");
  const [offerBusy, setOfferBusy] = useState<string | null>(null);

  const typingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  /** Mount order of each message within its loaded batch — powers the stagger. */
  const batchRef = useRef<Map<string, number>>(new Map());

  const registerBatch = useCallback((messages: Message[]) => {
    messages.forEach((message, index) => {
      batchRef.current.set(messageKey(message), index);
    });
  }, []);

  const scrollToBottom = useCallback(() => {
    if (!messagesEndRef.current) return;
    messagesEndRef.current.scrollIntoView({ behavior: "smooth" });
  }, []);

  /** Fetches the previous page of messages, preserving scroll position. */
  const loadOlderMessages = useCallback(async () => {
    if (!roomId || !oldestCursor || loadingOlder) return;
    const container = scrollRef.current;
    const previousHeight = container?.scrollHeight ?? 0;

    setLoadingOlder(true);
    try {
      const older = await getMessageHistory(roomId, {
        before: oldestCursor,
        limit: 50,
      });
      if (older?.messages && older.messages.length > 0) {
        registerBatch(older.messages);
        setMessages((current) => [...older.messages, ...current]);
        setOldestCursor(older.oldestCursor);
        setHasMoreMessages(older.hasMore);
      } else {
        setHasMoreMessages(false);
      }
      // Keep the viewport anchored to the same messages after prepending
      requestAnimationFrame(() => {
        if (container) {
          container.scrollTop += container.scrollHeight - previousHeight;
        }
      });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load earlier messages");
    } finally {
      setLoadingOlder(false);
    }
  }, [roomId, oldestCursor, loadingOlder]);

  /** Auto-load when the user scrolls near the top… */
  const handleScroll = useCallback(() => {
    const container = scrollRef.current;
    if (!container || loadingOlder || !hasMoreMessages) return;
    if (container.scrollTop < 120) {
      loadOlderMessages();
    }
  }, [loadingOlder, hasMoreMessages, loadOlderMessages]);

  /** …and auto-fill when the history is too short to scroll at all. */
  useEffect(() => {
    if (loading || !hasMoreMessages) return;
    const container = scrollRef.current;
    if (container && container.scrollHeight <= container.clientHeight + 40) {
      loadOlderMessages();
    }
  }, [messages, hasMoreMessages, loading, loadOlderMessages]);

  const onMessageHistory = useCallback((history: Message[]) => {
    // The socket re-sends the latest page on every join/reconnect — merge it
    // with what we have (including older pages loaded via pagination)
    setMessages((current) => {
      const seen = new Set(current.map(messageKey));
      const fresh = history.filter((m) => !seen.has(messageKey(m)));
      if (fresh.length === 0) return current;
      registerBatch(fresh);
      return [...current, ...fresh].sort(
        (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
      );
    });
  }, [registerBatch]);

  const onNewMessage = useCallback((incomingMessage: Message) => {
    batchRef.current.set(messageKey(incomingMessage), 0);
    setMessages((current) => {
      const seen = new Set(current.map(messageKey));
      if (seen.has(messageKey(incomingMessage))) return current;
      return [...current, incomingMessage];
    });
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

  const upsertOffer = useCallback((offer: Offer) => {
    setOffers((current) =>
      current.some((o) => o.id === offer.id) ? current : [...current, offer],
    );
  }, []);

  const onNewOffer = useCallback(
    (offer: Offer) => {
      upsertOffer(offer);
      if (offer.buyerId === user?.id && offer.counteredById != null) {
        toast.success("The seller sent you a counteroffer");
      } else if (offer.buyerId !== user?.id) {
        toast.success("A new offer arrived");
      }
      // Own plain offers stay silent - the sender just created them
    },
    [upsertOffer, user?.id],
  );

  const onOfferUpdated = useCallback((offer: Offer) => {
    setOffers((current) => current.map((o) => (o.id === offer.id ? offer : o)));
    toast.info(
      offer.status === "ACCEPTED"
        ? "An offer was accepted"
        : offer.status === "DECLINED"
          ? "An offer was declined"
          : offer.status === "COUNTERED"
            ? "An offer was countered"
            : "An offer was withdrawn",
    );
  }, []);

  const { joinRoom, leaveRoom, sendMessage, sendTyping } = useChatSocket({
    enabled: Boolean(roomId && user),
    onMessageHistory,
    onNewMessage,
    onUserTyping,
    onNewOffer,
    onOfferUpdated,
    onError: onSocketError,
  });

  useEffect(() => {
    if (isPending || !user || !roomId) return;

    Promise.all([
      getChatRooms(),
      getMessageHistory(roomId),
      getOffers(roomId),
    ])
      .then(([rooms, history, roomOffers]) => {
        const foundRoom = rooms.find((candidateRoom) => candidateRoom.id === roomId) ?? null;
        if (!foundRoom) {
          toast.error("Chat room not found");
          router.push("/chat");
          return;
        }

        setRoom(foundRoom);
        // Defensive against an outdated backend still returning a bare array
        const historyMessages = Array.isArray(history?.messages)
          ? history.messages
          : Array.isArray(history)
            ? (history as unknown as Message[])
            : [];
        setMessages(historyMessages);
        registerBatch(historyMessages);
        setHasMoreMessages(history?.hasMore ?? false);
        setOldestCursor(history?.oldestCursor ?? null);
        setOffers(roomOffers);
        // Initial open: land on the newest message instantly (before any
        // "scroll only when near bottom" logic applies)
        if (historyMessages.length > 0) {
          requestAnimationFrame(() => {
            const container = scrollRef.current;
            if (container) {
              container.scrollTop = container.scrollHeight;
            }
          });
        }
      })
      .catch((err) => {
        toast.error(err instanceof Error ? err.message : "Failed to load chat room");
      })
      .finally(() => {
        setLoading(false);
      });
  }, [isPending, user, roomId, router]);

  // Presence snapshot for the other participant
  const otherUserId = room?.users?.find(
    (candidateUser) => candidateUser.id !== user?.id,
  )?.id;
  useEffect(() => {
    if (!otherUserId) {
      setOtherUserOnline(false);
      return;
    }
    getUserOnline(otherUserId)
      .then((res) => setOtherUserOnline(res.online))
      .catch(() => setOtherUserOnline(false));
  }, [otherUserId]);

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

  // Auto-scroll to the newest message only when the user is already near
  // the bottom — never when they're reading older history (prevents the
  // jump-to-bottom when prepending pages or receiving messages mid-scroll).
  useEffect(() => {
    const container = scrollRef.current;
    if (!container) return;
    const distanceFromBottom =
      container.scrollHeight - container.scrollTop - container.clientHeight;
    if (distanceFromBottom < 150) {
      scrollToBottom();
    }
  }, [messages, scrollToBottom]);

  const otherUser = useMemo(() => {
    return room?.users?.find((roomUser) => roomUser.id !== user?.id) ?? null;
  }, [room, user?.id]);

  // "Can make offers" = not the listing owner. The room payload carries the
  // owner id, so the seller correctly sees no offer buttons.
  const amBuyer = Boolean(
    room && user && room.forListing && user.id !== room.forListing.userId,
  );

  const listing = room?.forListing ?? null;
  const listingCover = listing?.pictures?.[0]?.url;

  // Chat price precedence: accepted offer > current asking price.
  // The "was" strikethrough comes from the single-price model's previousPrice.
  const acceptedOffer = useMemo(() => {
    const accepted = offers.filter((offer) => offer.status === "ACCEPTED");
    if (accepted.length === 0) return null;
    return accepted.reduce((latest, offer) => {
      const latestAt = new Date(latest.respondedAt ?? latest.createdAt).getTime();
      const offerAt = new Date(offer.respondedAt ?? offer.createdAt).getTime();
      return offerAt > latestAt ? offer : latest;
    });
  }, [offers]);
  const listingPrice = acceptedOffer ? acceptedOffer.amount : (listing?.price ?? null);
  const listingHasDiscount = Boolean(listing && !acceptedOffer && isPriceReduced(listing));

  const pendingOfferCount = offers.filter((o) => o.status === "PENDING").length;

  /** Messages and offers, merged chronologically. */
  const timeline = useMemo(() => {
    const events: Array<
      | { kind: "message"; at: number; message: Message }
      | { kind: "offer"; at: number; offer: Offer }
    > = [
      ...messages.map((message) => ({
        kind: "message" as const,
        at: new Date(message.createdAt).getTime(),
        message,
      })),
      ...offers.map((offer) => ({
        kind: "offer" as const,
        at: new Date(offer.createdAt).getTime(),
        offer,
      })),
    ];
    return events.sort((a, b) => a.at - b.at);
  }, [messages, offers]);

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

  const handleMakeOffer = async () => {
    if (!roomId || !offerAmount.trim()) return;
    const amount = parseFloat(offerAmount);
    if (isNaN(amount) || amount <= 0) {
      toast.error("Enter a valid amount");
      return;
    }
    setOfferBusy("create");
    try {
      const offer = await makeOffer(roomId, amount);
      upsertOffer(offer);
      setOfferView("list");
      setOfferAmount("");
      toast.success("Offer sent to the seller");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to send offer");
    } finally {
      setOfferBusy(null);
    }
  };

  const handleRespondOffer = async (offerId: string, action: "accept" | "decline") => {
    setOfferBusy(offerId + action);
    try {
      const updated = await respondToOffer(offerId, action);
      setOffers((current) => current.map((o) => (o.id === updated.id ? updated : o)));
      toast.success(
        action === "accept"
          ? "Offer accepted - agree on the handover in the chat"
          : "Offer declined",
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to respond to offer");
    } finally {
      setOfferBusy(null);
    }
  };

  const handleWithdrawOffer = async (offerId: string) => {
    setOfferBusy(offerId + "withdraw");
    try {
      const updated = await withdrawOffer(offerId);
      setOffers((current) => current.map((o) => (o.id === updated.id ? updated : o)));
      toast.success("Offer withdrawn");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to withdraw offer");
    } finally {
      setOfferBusy(null);
    }
  };

  const handleCounterOffer = async () => {
    if (!counterTarget || !counterAmount.trim()) return;
    const amount = parseFloat(counterAmount);
    if (isNaN(amount) || amount <= 0) {
      toast.error("Enter a valid amount");
      return;
    }
    setOfferBusy("counter");
    try {
      const created = await counterOffer(counterTarget.id, amount);
      setOffers((current) => [
        ...current.map((o) =>
          o.id === counterTarget.id ? { ...o, status: "COUNTERED" as const } : o,
        ),
        created,
      ]);
      setCounterTarget(null);
      setCounterAmount("");
      setOffersOpen(true);
      setOfferView("list");
      toast.success("Counteroffer sent");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to send counteroffer");
    } finally {
      setOfferBusy(null);
    }
  };

  const openCounterView = (offer: Offer) => {
    setCounterTarget(offer);
    setCounterAmount(String(offer.amount));
    setOffersOpen(true);
    setOfferView("counter");
  };

  /** Who can act on a pending offer, from the viewer's perspective. */
  const offerActions = (
    offer: Offer,
  ): "accept" | "withdraw" | "none" => {
    if (offer.status !== "PENDING") return "none";
    const myOffer = offer.buyerId === user?.id;
    const isCounter = offer.counteredById != null;
    if (isCounter) {
      // The counteroffer binds the same buyer - they accept or decline it
      return myOffer ? "accept" : "none";
    }
    return myOffer ? "withdraw" : "accept";
  };

  if (isPending || !user) {
    return (
      <div className="flex justify-center py-20">
        <Loader2 className="size-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <>
      <Card className="flex h-[calc(100dvh-7.5rem)] flex-col gap-0 py-0">
        {/* Header: who you're talking to */}
        <CardHeader className="px-4 py-3 gap-0">
          <div className="flex items-center">
            <Button asChild type="button" variant="ghost" size="icon" className="md:hidden shrink-0">
              <Link href="/chat">
                <ArrowLeft className="size-5" />
              </Link>
            </Button>

            <Link
              href={`/users/${otherUser?.id}`}
              className="flex min-w-0 flex-1 items-center gap-2.5 rounded-lg"
            >
              <div className="relative shrink-0">
                <Avatar className="size-9">
                  <AvatarImage src={otherUser?.image ?? undefined} alt={otherUser?.name ?? "User"} />
                  <AvatarFallback>{otherUser?.name?.charAt(0) ?? "U"}</AvatarFallback>
                </Avatar>
                {otherUserOnline && (
                  <span
                    className="absolute bottom-0 right-0 size-2.5 rounded-full border-2 border-card bg-primary"
                    title="Online now"
                  />
                )}
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold leading-tight">
                  {otherUser?.name ?? "User"}
                </p>
                <p className="text-[11px] leading-tight text-muted-foreground">
                  {otherUserOnline ? "Online now" : "Offline"}
                </p>
              </div>
            </Link>

            <div className="flex shrink-0 items-center gap-1">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="relative"
                onClick={() => {
                  setOffersOpen(true);
                  setOfferView("list");
                }}
              >
                <BadgeDollarSign className="size-4" />
                <span className="hidden sm:inline">Offers</span>
                {pendingOfferCount > 0 && (
                  <span className="absolute -top-0.5 right-0.5 flex size-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold text-white">
                    {pendingOfferCount}
                  </span>
                )}
              </Button>
              {room && user && (
                <ReportButton
                  targetType="CHAT"
                  targetId={room.id}
                  label="Report"
                  title={`Report ${otherUser?.name ?? "this chat"}`}
                  variant="icon"
                  className="inline-flex"
                />
              )}
              <Button
                asChild
                type="button"
                variant="ghost"
                size="icon"
                className="shrink-0"
              >
                <Link href={`/${room?.forListing?.url}`} target="_blank" rel="noopener noreferrer">
                  <SquareArrowOutUpRight className="size-4" />
                </Link>
              </Button>
            </div>
          </div>
        </CardHeader>

        {/* Listing strip */}
        {listing && (
          <Link
            href={`/${listing.url}`}
            className="flex items-center gap-3 border-b bg-muted/40 px-4 py-2.5 transition-colors hover:bg-muted/70 border-t"
          >
            <div className="size-10 shrink-0 overflow-hidden rounded-md border bg-muted">
              {listingCover ? (
                <img
                  src={listingCover}
                  alt={listing.title}
                  className="size-full object-cover"
                />
              ) : (
                <div className="flex size-full items-center justify-center text-muted-foreground">
                  <SquareArrowOutUpRight className="size-3.5" />
                </div>
              )}
            </div>
            <p className="min-w-0 flex-1 truncate text-sm font-medium">
              {listing.title}
            </p>
            <div className="shrink-0 text-right">
              {listingPrice != null && (
                <p className="flex items-baseline justify-end gap-1.5 text-sm leading-tight">
                  <span
                    className={`font-bold ${
                      acceptedOffer ? "text-foreground" : "text-primary"
                    }`}
                  >
                    {formatPrice(listingPrice)}
                  </span>
                  {listingHasDiscount && (
                    <span className="text-[10px] text-muted-foreground line-through">
                      {formatPrice((listing?.previousPrice ?? 0) as number)}
                    </span>
                  )}
                </p>
              )}
              {acceptedOffer ? (
                <p className="text-[10px] leading-tight font-medium text-primary">
                  Agreed price
                </p>
              ) : null}
              {listing.status !== "AVAILABLE" && listing.status !== "FROZEN" && (
                <p className="text-[10px] leading-tight text-muted-foreground">
                  {STATUS_LABELS[listing.status] ?? listing.status}
                </p>
              )}
            </div>
          </Link>
        )}

        {/* Messages + offers, merged chronologically */}
        <CardContent className="flex min-h-0 flex-1 flex-col p-0">
          <div
            ref={scrollRef}
            className="flex-1 space-y-2 overflow-y-auto px-4 py-4"
            onScroll={handleScroll}
          >
            {loading ? (
              <div className="flex h-full items-center justify-center">
                <Loader2 className="size-6 animate-spin text-muted-foreground" />
              </div>
            ) : timeline.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center gap-1 text-center">
                <p className="text-sm text-muted-foreground">No messages yet.</p>
                <p className="text-xs text-muted-foreground">
                  {amBuyer
                    ? "Ask about the item, condition, or pickup - or make an offer."
                    : "The buyer will see your replies here instantly."}
                </p>
              </div>
            ) : (
              timeline.map((event) => {
                const at = new Date(event.at);

                if (event.kind === "offer") {
                  const offer = event.offer;
                  const isCounter = offer.counteredById != null;
                  const myOffer = offer.buyerId === user.id;
                  const action = offerActions(offer);
                  const resolvedLabel =
                    offer.status === "PENDING"
                      ? null
                      : (OFFER_STATUS_LABELS[offer.status] ?? offer.status);

                  return (
                    <div
                      key={offer.id}
                      data-offer-id={offer.id}
                      className="message-in flex justify-center"
                    >
                      <div className="w-full max-w-sm rounded-xl border-2 border-primary/25 bg-primary/5 p-3">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-xs font-medium text-muted-foreground">
                            {isCounter
                              ? "Counteroffer"
                              : myOffer
                                ? "You offered"
                                : `${offer.buyer?.name ?? "The buyer"} offered`}
                          </p>
                          {resolvedLabel && (
                            <span
                              className={`rounded-full border px-2 py-0.5 text-[10px] font-medium ${
                                OFFER_STATUS_STYLES[offer.status] ?? ""
                              }`}
                            >
                              {resolvedLabel}
                            </span>
                          )}
                        </div>
                        <p className="text-xl font-bold text-primary">
                          {formatPrice(offer.amount)}
                        </p>
                        {offer.status === "PENDING" && (
                          <div className="mt-2 flex flex-wrap justify-center gap-1.5">
                            {action === "accept" && (
                              <>
                                <Button
                                  size="sm"
                                  className="h-7 text-xs"
                                  disabled={offerBusy === offer.id + "accept"}
                                  onClick={() => handleRespondOffer(offer.id, "accept")}
                                >
                                  {offerBusy === offer.id + "accept" ? (
                                    <Loader2 className="size-3 animate-spin" />
                                  ) : (
                                    <Check className="size-3" />
                                  )}
                                  Accept
                                </Button>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  className="h-7 text-xs"
                                  disabled={offerBusy === offer.id + "decline"}
                                  onClick={() => handleRespondOffer(offer.id, "decline")}
                                >
                                  <X className="size-3" />
                                  Decline
                                </Button>
                                {!isCounter && (
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    className="h-7 text-xs"
                                    onClick={() => openCounterView(offer)}
                                  >
                                    Counter…
                                  </Button>
                                )}
                              </>
                            )}
                            {action === "withdraw" && (
                              <Button
                                size="sm"
                                variant="ghost"
                                className="h-7 text-xs"
                                disabled={offerBusy === offer.id + "withdraw"}
                                onClick={() => handleWithdrawOffer(offer.id)}
                              >
                                {offerBusy === offer.id + "withdraw" ? (
                                  <Loader2 className="size-3 animate-spin" />
                                ) : (
                                  <X className="size-3" />
                                )}
                                Withdraw
                              </Button>
                            )}
                          </div>
                        )}
                        <p className="mt-1 text-center text-[10px] text-muted-foreground">
                          {at.toLocaleString("hu-HU")}
                        </p>
                      </div>
                    </div>
                  );
                }

                const message = event.message;
                const previousEvent = timeline[timeline.indexOf(event) - 1];
                const showDate =
                  !previousEvent ||
                  new Date(previousEvent.at).toDateString() !== at.toDateString();

                return (
                  <Fragment key={messageKey(message)}>
                    {showDate && (
                      <div className="flex justify-center py-2">
                        <span className="rounded-full bg-muted px-2.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                          {daySeparatorLabel(at)}
                        </span>
                      </div>
                    )}
                    <div
                      className={`message-in flex ${
                        message.byUserId === user.id ? "justify-end" : "justify-start"
                      }`}
                      style={{
                        animationDelay: `${Math.min(
                          (batchRef.current.get(messageKey(message)) ?? 0) * 25,
                          250,
                        )}ms`,
                      }}
                    >
                      <div
                        className={`max-w-[85%] px-3 py-2 sm:max-w-[70%] ${
                          message.byUserId === user.id
                            ? "rounded-2xl rounded-br-md bg-primary text-primary-foreground"
                            : "rounded-2xl rounded-bl-md bg-muted"
                        }`}
                      >
                        <p className="whitespace-pre-wrap text-sm wrap-break-word">
                          {message.content}
                        </p>
                        <p className="mt-1 text-right text-[10px] opacity-70">
                          {at.toLocaleTimeString("hu-HU", {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </p>
                      </div>
                    </div>
                  </Fragment>
                );
              })
            )}
            <div ref={messagesEndRef} />
          </div>

          {typingUserName ? (
            <p className="px-4 pb-1 text-xs text-muted-foreground">
              {typingUserName} is typing…
            </p>
          ) : null}

          <div className="flex items-center gap-2 border-t p-3">
            {amBuyer && (
              <Button
                type="button"
                variant="outline"
                size="icon"
                className="shrink-0"
                aria-label="Make an offer"
                title="Make an offer"
                onClick={() => {
                  setOffersOpen(true);
                  setOfferView("new");
                }}
              >
                <BadgeDollarSign className="size-4" />
              </Button>
            )}
            <Input
              placeholder="Write a message…"
              value={messageText}
              onChange={(event) => handleTypingChange(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey) {
                  event.preventDefault();
                  handleSendMessage();
                }
              }}
              disabled={loading}
              className="rounded-full"
            />
            <Button
              type="button"
              size="icon"
              className="shrink-0 rounded-full"
              onClick={handleSendMessage}
              disabled={loading || !messageText.trim()}
              aria-label="Send message"
            >
              {sending ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <Send className="size-4" />
              )}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Offers popup */}
      <Dialog
        open={offersOpen}
        onOpenChange={(open) => {
          setOffersOpen(open);
          if (open) setOfferView("list");
        }}
      >
        <DialogContent className="sm:max-w-md">
          {offerView === "list" ? (
            <>
              <DialogHeader>
                <DialogTitle>Offers</DialogTitle>
              </DialogHeader>
              <div className="max-h-[55vh] space-y-2 overflow-y-auto">
                {offers.length === 0 ? (
                  <div className="rounded-lg border bg-muted/40 px-4 py-8 text-center">
                    <p className="text-sm text-muted-foreground">No offers yet.</p>
                    {amBuyer && (
                      <p className="mt-1 text-xs text-muted-foreground">
                        Make an offer to propose your price.
                      </p>
                    )}
                  </div>
                ) : (
                  offers.map((offer) => {
                    const myOffer = offer.buyerId === user.id;
                    const isCounter = offer.counteredById != null;
                    const action = offerActions(offer);
                    return (
                      <div
                        key={offer.id}
                        className="flex items-center gap-3 rounded-lg border p-3"
                      >
                        <Avatar className="size-8 shrink-0">
                          <AvatarImage
                            src={offer.buyer?.image ?? undefined}
                            alt={offer.buyer?.name ?? "User"}
                          />
                          <AvatarFallback>
                            {offer.buyer?.name?.charAt(0) ?? "U"}
                          </AvatarFallback>
                        </Avatar>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium">
                            {isCounter
                              ? "Counteroffer"
                              : myOffer
                                ? "Your offer"
                                : (offer.buyer?.name ?? "Buyer")}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {new Date(offer.createdAt).toLocaleString("hu-HU")}
                          </p>
                        </div>
                        <div className="flex shrink-0 flex-col items-end gap-1.5">
                          <p className="text-sm font-bold text-primary">
                            {formatPrice(offer.amount)}
                          </p>
                          {offer.status === "PENDING" ? (
                            <div className="flex flex-wrap justify-end gap-1.5">
                              {action === "accept" && (
                                <>
                                  <Button
                                    size="sm"
                                    className="h-7 text-xs"
                                    disabled={offerBusy === offer.id + "accept"}
                                    onClick={() => handleRespondOffer(offer.id, "accept")}
                                  >
                                    {offerBusy === offer.id + "accept" ? (
                                      <Loader2 className="size-3 animate-spin" />
                                    ) : (
                                      <Check className="size-3" />
                                    )}
                                    Accept
                                  </Button>
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    className="h-7 text-xs"
                                    disabled={offerBusy === offer.id + "decline"}
                                    onClick={() => handleRespondOffer(offer.id, "decline")}
                                  >
                                    <X className="size-3" />
                                    Decline
                                  </Button>
                                  {!isCounter && (
                                    <Button
                                      size="sm"
                                      variant="ghost"
                                      className="h-7 text-xs"
                                      onClick={() => openCounterView(offer)}
                                    >
                                      Counter…
                                    </Button>
                                  )}
                                </>
                              )}
                              {action === "withdraw" && (
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  className="h-7 text-xs"
                                  disabled={offerBusy === offer.id + "withdraw"}
                                  onClick={() => handleWithdrawOffer(offer.id)}
                                >
                                  {offerBusy === offer.id + "withdraw" ? (
                                    <Loader2 className="size-3 animate-spin" />
                                  ) : (
                                    <X className="size-3" />
                                  )}
                                  Withdraw
                                </Button>
                              )}
                            </div>
                          ) : (
                            <Badge
                              variant="outline"
                              className={`text-[10px] ${OFFER_STATUS_STYLES[offer.status] ?? ""}`}
                            >
                              {OFFER_STATUS_LABELS[offer.status] ?? offer.status}
                            </Badge>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
              {amBuyer && (
                <DialogFooter>
                  <Button className="w-full" onClick={() => setOfferView("new")}>
                    <Plus className="size-4" />
                    Make an offer
                  </Button>
                </DialogFooter>
              )}
            </>
          ) : offerView === "new" ? (
            <>
              <DialogHeader>
                <DialogTitle>Make an offer</DialogTitle>
              </DialogHeader>
              <div className="space-y-1.5 py-2">
                <Label htmlFor="offer-amount">Amount (Ft)</Label>
                <Input
                  id="offer-amount"
                  type="number"
                  min="1"
                  step="1"
                  value={offerAmount}
                  onChange={(event) => setOfferAmount(event.target.value)}
                  placeholder="e.g. 15000"
                  autoFocus
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      event.preventDefault();
                      handleMakeOffer();
                    }
                  }}
                />
                <p className="text-xs text-muted-foreground">
                  If the seller accepts, this becomes your price for this
                  listing. You can withdraw the offer while it is pending.
                </p>
              </div>
              <DialogFooter className="gap-2">
                <Button variant="ghost" onClick={() => setOfferView("list")}>
                  Back
                </Button>
                <Button
                  onClick={handleMakeOffer}
                  disabled={offerBusy === "create" || !offerAmount.trim()}
                >
                  {offerBusy === "create" && (
                    <Loader2 className="mr-2 size-4 animate-spin" />
                  )}
                  Send offer
                </Button>
              </DialogFooter>
            </>
          ) : (
            <>
              <DialogHeader>
                <DialogTitle>Counteroffer</DialogTitle>
              </DialogHeader>
              {counterTarget && (
                <p className="text-sm text-muted-foreground">
                  {counterTarget.buyer?.name ?? "The buyer"} offered{" "}
                  {formatPrice(counterTarget.amount)}. Propose a different
                  amount - the original offer is marked as countered.
                </p>
              )}
              <div className="space-y-1.5 py-2">
                <Label htmlFor="counter-amount">Your price (Ft)</Label>
                <Input
                  id="counter-amount"
                  type="number"
                  min="1"
                  step="1"
                  value={counterAmount}
                  onChange={(event) => setCounterAmount(event.target.value)}
                  autoFocus
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      event.preventDefault();
                      handleCounterOffer();
                    }
                  }}
                />
              </div>
              <DialogFooter className="gap-2">
                <Button variant="ghost" onClick={() => setOfferView("list")}>
                  Back
                </Button>
                <Button
                  onClick={handleCounterOffer}
                  disabled={offerBusy === "counter" || !counterAmount.trim()}
                >
                  {offerBusy === "counter" && (
                    <Loader2 className="mr-2 size-4 animate-spin" />
                  )}
                  Send counteroffer
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
