"use client";

import { useEffect, useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { ListingCard } from "@/components/listing-card";
import { CategoryFilter } from "@/components/category-filter";
import { Skeleton } from "@/components/ui/skeleton";
import { getListings, getSavedListings } from "@/lib/api";
import { authClient } from "@/lib/auth-client";
import type { Listing } from "@/lib/types";

function BrowseContent() {
  const searchParams = useSearchParams();
  const category = searchParams.get("category") as string | null;
  const search = searchParams.get("search") ?? undefined;

  const [listings, setListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);
  const { data: session } = authClient.useSession();

  useEffect(() => {
    setLoading(true);
    const params: { category?: string; search?: string } = {};
    if (category) params.category = category;
    if (search) params.search = search;

    Promise.all([
      getListings(params),
      session?.user ? getSavedListings() : Promise.resolve<Listing[]>([]),
    ])
      .then(([items, savedItems]) => {
        const savedIds = savedItems.map((saved) => saved.id);
        const merged = items.map((item) => ({
          ...item,
          isSaved: savedIds.includes(item.id),
        }));

        setListings(merged);
      })
      .catch(() => setListings([]))
      .finally(() => setLoading(false));
  }, [category, search, session?.user]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 space-y-6">
      <div className="text-center space-y-2">
        <h1 className="text-3xl font-bold tracking-tight">
          Find what you need
        </h1>
        <p className="text-muted-foreground">
          Browse through thousands of listings from our community
        </p>
      </div>
      <CategoryFilter selected={category} />
      {search && (
        <p className="text-sm text-muted-foreground text-center">
          Showing results for "<span className="font-medium text-primary">{search}</span>"
        </p>
      )}
      {loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="space-y-3">
              <Skeleton className="aspect-4/3" />
              <Skeleton className="h-3 w-1/2" />
            </div>
          ))}
        </div>
      ) : listings.length === 0 ? (
        <div className="text-center py-16 text-muted-foreground">
          <p className="text-lg font-medium">No listings found</p>
          <p className="text-sm mt-1">
            Try adjusting your search or filters
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {listings.map((listing) => (
            <ListingCard
              key={listing.id}
              listing={listing}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export default function Home() {
  return (
    <Suspense>
      <BrowseContent />
    </Suspense>
  );
}