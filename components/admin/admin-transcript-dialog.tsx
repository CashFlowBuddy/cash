"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Loader2 } from "lucide-react";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { getAdminChatTranscript } from "@/lib/api";
import { formatPrice } from "@/lib/utils";

interface AdminTranscriptDialogProps {
  roomId: string | null;
  onOpenChange: (open: boolean) => void;
}

export function AdminTranscriptDialog({
  roomId,
  onOpenChange,
}: AdminTranscriptDialogProps) {
  const [transcript, setTranscript] = useState<Awaited<
    ReturnType<typeof getAdminChatTranscript>
  > | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!roomId) {
      setTranscript(null);
      return;
    }
    setLoading(true);
    getAdminChatTranscript(roomId)
      .then(setTranscript)
      .catch(() => setTranscript(null))
      .finally(() => setLoading(false));
  }, [roomId]);

  return (
    <Dialog open={!!roomId} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg max-h-[85vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle>Chat transcript</DialogTitle>
        </DialogHeader>

        {loading ? (
          <div className="flex justify-center py-10">
            <Loader2 className="size-6 animate-spin text-muted-foreground" />
          </div>
        ) : !transcript ? (
          <p className="py-8 text-center text-sm text-muted-foreground">
            The chat room no longer exists.
          </p>
        ) : (
          <div className="flex min-h-0 flex-1 flex-col gap-3">
            {/* Participants */}
            <div className="flex items-center gap-2">
              {transcript.users.map((user) => (
                <div
                  key={user.id}
                  className="flex items-center gap-2 rounded-full border bg-muted/50 py-1 pl-1 pr-3"
                >
                  <Avatar className="size-6">
                    <AvatarImage src={user.image ?? undefined} alt={user.name} />
                    <AvatarFallback>{user.name?.charAt(0) ?? "U"}</AvatarFallback>
                  </Avatar>
                  <span className="text-xs font-medium">{user.name}</span>
                </div>
              ))}
            </div>

            {/* Listing context */}
            {transcript.forListing && (
              <Link
                href={`/${transcript.forListing.url}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-3 rounded-lg border bg-muted/40 p-2.5 transition-colors hover:bg-muted/70"
              >
                <div className="size-9 shrink-0 overflow-hidden rounded-md border bg-muted">
                  {transcript.forListing.pictures?.[0]?.url ? (
                    <img
                      src={transcript.forListing.pictures[0].url}
                      alt={transcript.forListing.title}
                      className="size-full object-cover"
                    />
                  ) : null}
                </div>
                <p className="min-w-0 flex-1 truncate text-sm font-medium">
                  {transcript.forListing.title}
                </p>
                <p className="shrink-0 text-sm font-bold text-primary">
                  {formatPrice(transcript.forListing.price)}
                </p>
              </Link>
            )}

            {/* Messages, read-only */}
            <div className="min-h-0 flex-1 space-y-2 overflow-y-auto rounded-lg border bg-muted/20 p-3">
              {transcript.messages.length === 0 ? (
                <p className="py-6 text-center text-sm text-muted-foreground">
                  No messages in this conversation.
                </p>
              ) : (
                transcript.messages.map((message, index) => (
                  <div
                    key={`${message.createdAt}-${index}`}
                    className="max-w-[85%] rounded-2xl rounded-bl-md bg-muted px-3 py-2"
                  >
                    <p className="text-[10px] font-medium text-muted-foreground">
                      {message.byUser?.name ?? message.byUserId} ·{" "}
                      {new Date(message.createdAt).toLocaleString("hu-HU")}
                    </p>
                    <p className="mt-0.5 whitespace-pre-wrap text-sm wrap-break-word">
                      {message.content}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
