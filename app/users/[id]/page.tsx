"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { ListingCard } from "@/components/listing-card";
import { getUserById } from "@/lib/api";
import { ReportButton } from "@/components/report-button";
import type { PublicSeller } from "@/lib/types";

export default function SellerPage() {
  const params = useParams<{ id: string }>();
  const sellerId = params?.id;

  const [seller, setSeller] = useState<PublicSeller | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!sellerId) {
      setError("Seller not found");
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    getUserById(sellerId)
      .then((data) => setSeller(data))
      .catch((err: unknown) => {
        const message = err instanceof Error ? err.message : "Failed to load seller profile";
        setError(message);
        setSeller(null);
      })
      .finally(() => setLoading(false));
  }, [sellerId]);

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-6 space-y-6">
        <Card>
          <CardContent className="py-6">
            <div className="flex items-center gap-4">
              <Skeleton className="size-20 rounded-full" />
              <div className="space-y-2">
                <Skeleton className="h-6 w-40" />
                <Skeleton className="h-4 w-28" />
              </div>
            </div>
          </CardContent>
        </Card>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {Array.from({ length: 8 }).map((_, idx) => (
            <div key={idx} className="space-y-3">
              <Skeleton className="aspect-4/3" />
              <Skeleton className="h-3 w-1/2" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (error || !seller) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-16 text-center">
        <h1 className="text-2xl font-semibold">Seller not found</h1>
        <p className="text-sm text-muted-foreground mt-2">
          {error ?? "The seller profile does not exist or is unavailable."}
        </p>
      </div>
    );
  }

  const joinedDate = new Date(seller.createdAt).toLocaleDateString();
  const listingCount = seller.listings?.length ?? 0;
  const initial = seller.name?.charAt(0)?.toUpperCase() ?? "?";

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Seller Profile</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4 min-w-0">
            <Avatar className="size-16 sm:size-25">
              <AvatarImage src={seller.image ?? undefined} alt={seller.name} />
              <AvatarFallback className="text-xl">{initial}</AvatarFallback>
            </Avatar>
            <div className="min-w-0">
              <p className="text-xl font-semibold truncate">{seller.name || "Unknown seller"} {seller.role && seller.role === "ADMIN" && <span className="text-sm text-muted-foreground ml-1">| Admin</span>}</p>
              <p className="text-sm text-muted-foreground">Member since {joinedDate}</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="text-sm text-muted-foreground">{listingCount} listing{listingCount === 1 ? "" : "s"}</div>
            <ReportButton
              targetType="USER"
              targetId={seller.id}
              label="Report user"
              title="Report this seller"
              variant="icon"
            />
          </div>
        </CardContent>
      </Card>

      <section className="space-y-3">
        <h2 className="text-xl font-semibold">Listings by {seller.name || "this seller"}</h2>
        {listingCount === 0 ? (
          <div className="text-center py-12 text-muted-foreground border rounded-lg">
            This seller has no listings yet.
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {seller.listings?.map((listing) => (
              <ListingCard key={listing.id} listing={listing} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
