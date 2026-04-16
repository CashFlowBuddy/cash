"use client";

import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

import { ListingCard } from "@/components/listing-card";
import { getSavedListings } from "@/lib/api";
import type { Listing } from "@/lib/types";

export default function MySavedListingsPage() {
  const [listings, setListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadSavedListings() {
      setLoading(true);

      try {
        const savedListings = await getSavedListings();
        setListings(savedListings.map((listing) => ({ ...listing, isSaved: true })));
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "Failed to load saved listings");
      } finally {
        setLoading(false);
      }
    }

    loadSavedListings();
  }, []);

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold">My Saved Listings</h1>

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="size-6 animate-spin text-muted-foreground" />
        </div>
      ) : listings.length === 0 ? (
        <div className="rounded-lg border p-6 text-center text-muted-foreground">
          You have no saved listings yet.
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {listings.map((listing) => (
            <ListingCard key={listing.id} listing={listing} />
          ))}
        </div>
      )}
    </div>
  );
}