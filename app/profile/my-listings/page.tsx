"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { BadgeCheck, Loader2, Pencil, Send, Snowflake, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { ListingCard } from "@/components/listing-card";
import { EditListingDialog } from "@/components/edit-listing-dialog";
import { getMyListings, deleteListing, updateListing } from "@/lib/api";
import type { Listing } from "@/lib/types";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";

export default function MyListingsPage() {
  const [listings, setListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [freezingId, setFreezingId] = useState<string | null>(null);
  const [sellingId, setSellingId] = useState<string | null>(null);
  const [editListing, setEditListing] = useState<Listing | null>(null);

  useEffect(() => {
    async function load() {
      setLoading(true);
      try {
        const data = await getMyListings();
        setListings(data);
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "Failed to load listings");
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  async function handleMarkSold(listing: Listing) {
    setSellingId(listing.id);
    const nextStatus = listing.status === "SOLD" ? "AVAILABLE" : "SOLD";
    try {
      const updated = await updateListing(listing.id, { status: nextStatus });
      setListings((prev) => prev.map((l) => (l.id === listing.id ? { ...l, status: updated.status } : l)));
      toast.success(nextStatus === "SOLD" ? "Listing marked as sold" : "Listing marked as available");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update listing");
    } finally {
      setSellingId(null);
    }
  }

  async function handleFreeze(listing: Listing) {
    setFreezingId(listing.id);
    const nextStatus = listing.status === "FROZEN" ? "AVAILABLE" : "FROZEN";
    try {
      const updated = await updateListing(listing.id, { status: nextStatus });
      setListings((prev) => prev.map((l) => (l.id === listing.id ? { ...l, status: updated.status } : l)));
      toast.success(nextStatus === "FROZEN" ? "Listing frozen" : "Listing unfrozen");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update listing");
    } finally {
      setFreezingId(null);
    }
  }

  async function handlePublish(listing: Listing) {
    setFreezingId(listing.id);
    try {
      const updated = await updateListing(listing.id, { status: "PENDING" });
      setListings((prev) => prev.map((l) => (l.id === listing.id ? { ...l, status: updated.status } : l)));
      toast.success("Listing submitted for review");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to publish listing");
    } finally {
      setFreezingId(null);
    }
  }

  async function handleDelete(id: string) {
    setDeletingId(id);
    try {
      await deleteListing(id);
      setListings((prev) => prev.filter((l) => l.id !== id));
      toast.success("Listing deleted");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to delete listing");
    } finally {
      setDeletingId(null);
      setConfirmId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold">My Listings</h1>
        <Button asChild>
          <Link href="/profile/new">+ New Listing</Link>
        </Button>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="size-6 animate-spin text-muted-foreground" />
        </div>
      ) : listings.length === 0 ? (
        <div className="rounded-lg border p-6 text-center text-muted-foreground flex flex-col items-center gap-2">
          You have no listings yet.
          <Link href="/profile/new" className="underline underline-offset-2">
            Create one!
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4 xl:grid-cols-3">
          {listings.map((listing) => (
            <div key={listing.id} className="relative group">
              <ListingCard listing={listing} />
              <div className="absolute bottom-2 right-2 flex gap-1">
                {listing.status === "DRAFT" && (
                  <Button
                    size="icon"
                    variant="default"
                    className="size-8"
                    disabled={freezingId === listing.id}
                    onClick={() => handlePublish(listing)}
                    title="Publish (submit for review)"
                  >
                    {freezingId === listing.id ? (
                      <Loader2 className="size-4 animate-spin" />
                    ) : (
                      <Send className="size-4" />
                    )}
                  </Button>
                )}
                <Button
                  size="icon"
                  variant="secondary"
                  className="size-8"
                  onClick={() => setEditListing(listing)}
                >
                  <Pencil className="size-4" />
                </Button>
                <Button
                  size="icon"
                  variant={listing.status === "SOLD" ? "default" : "secondary"}
                  className="size-8"
                  disabled={sellingId === listing.id || listing.status === "PENDING" || listing.status === "ARCHIVED" || listing.status === "DRAFT"}
                  onClick={() => handleMarkSold(listing)}
                  title={listing.status === "SOLD" ? "Mark as available" : "Mark as sold"}
                >
                  {sellingId === listing.id ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <BadgeCheck className="size-4" />
                  )}
                </Button>
                {listing.status !== "DRAFT" && (
                  <Button
                    size="icon"
                    variant={listing.status === "FROZEN" ? "default" : "secondary"}
                    className="size-8"
                    disabled={freezingId === listing.id}
                    onClick={() => handleFreeze(listing)}
                  >
                    {freezingId === listing.id ? (
                      <Loader2 className="size-4 animate-spin" />
                    ) : (
                      <Snowflake className="size-4" />
                    )}
                  </Button>
                )}
                <Button
                  size="icon"
                  variant="destructive"
                  className="size-8"
                  onClick={() => setConfirmId(listing.id)}
                >
                  <Trash2 className="size-4" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      <EditListingDialog
        listing={editListing}
        open={!!editListing}
        onOpenChange={(open) => !open && setEditListing(null)}
        onSaved={(updated) =>
          setListings((prev) => prev.map((l) => (l.id === updated.id ? { ...l, ...updated } : l)))
        }
      />

      <Dialog open={!!confirmId} onOpenChange={(open) => !open && setConfirmId(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete listing?</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            This action cannot be undone. The listing will be permanently removed.
          </p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmId(null)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              disabled={deletingId === confirmId}
              onClick={() => confirmId && handleDelete(confirmId)}
            >
              {deletingId === confirmId ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                "Delete"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
