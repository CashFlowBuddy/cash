"use client";

import { useCallback, useEffect, useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { Loader2 } from "lucide-react";
import { ListingCard } from "@/components/listing-card";
import { CategoryFilter } from "@/components/category-filter";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { getListings, getSavedListings } from "@/lib/api";
import { useAuth } from "@/components/auth-provider";
import type { Listing, ListingSort } from "@/lib/types";

const PAGE_SIZE = 24;

const SORT_OPTIONS: Array<{ value: ListingSort; label: string }> = [
  { value: "newest", label: "Newest first" },
  { value: "price_asc", label: "Price: low to high" },
  { value: "price_desc", label: "Price: high to low" },
];

function BrowseContent() {
  const searchParams = useSearchParams();
  const category = searchParams.get("category") as string | null;
  const subcategory = searchParams.get("subcategory");
  const search = searchParams.get("search") ?? undefined;

  const [listings, setListings] = useState<Listing[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageCount, setPageCount] = useState(1);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [sort, setSort] = useState<ListingSort>("newest");
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const { user } = useAuth();

  const fetchData = useCallback(
    async (targetPage: number, append: boolean) => {
      const minNum = minPrice === "" ? undefined : Number(minPrice);
      const maxNum = maxPrice === "" ? undefined : Number(maxPrice);
      const hasPriceFilter =
        (minNum !== undefined && Number.isFinite(minNum)) ||
        (maxNum !== undefined && Number.isFinite(maxNum));

      append ? setLoadingMore(true) : setLoading(true);
      try {
        const [result, savedItems] = await Promise.all([
          getListings({
            category: category ?? undefined,
            subcategory: subcategory ?? undefined,
            search,
            sort,
            minPrice: hasPriceFilter ? minNum : undefined,
            maxPrice: hasPriceFilter ? maxNum : undefined,
            page: targetPage,
            pageSize: PAGE_SIZE,
          }),
          user ? getSavedListings() : Promise.resolve<Listing[]>([]),
        ]);

        const savedIds = new Set(savedItems.map((saved) => saved.id));
        const merged = result.items.map((item) => ({
          ...item,
          isSaved: savedIds.has(item.id),
        }));

        setListings((prev) => (append ? [...prev, ...merged] : merged));
        setTotal(result.total);
        setPage(result.page);
        setPageCount(result.pageCount);
      } catch {
        if (!append) setListings([]);
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [category, subcategory, search, sort, minPrice, maxPrice, user],
  );

  // Refetch when filters change
  useEffect(() => {
    fetchData(1, false);
  }, [fetchData]);

  const handleLoadMore = () => {
    if (page < pageCount) {
      fetchData(page + 1, true);
    }
  };

  const isFiltered = Boolean(
    category || subcategory || search || minPrice || maxPrice || sort !== "newest",
  );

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

      {/* Sort + price filter */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          {loading ? "" : `${total} listing${total === 1 ? "" : "s"}`}
          {search && total > 0 && (
            <>
              {" "}for &quot;<span className="font-medium text-primary">{search}</span>&quot;
            </>
          )}
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <Input
            type="number"
            min="0"
            placeholder="Min Ft"
            value={minPrice}
            onChange={(e) => setMinPrice(e.target.value)}
            className="h-9 w-28"
            aria-label="Minimum price"
          />
          <span className="text-muted-foreground">–</span>
          <Input
            type="number"
            min="0"
            placeholder="Max Ft"
            value={maxPrice}
            onChange={(e) => setMaxPrice(e.target.value)}
            className="h-9 w-28"
            aria-label="Maximum price"
          />
          <Select value={sort} onValueChange={(value) => setSort(value as ListingSort)}>
            <SelectTrigger className="h-9 w-48" aria-label="Sort listings">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {SORT_OPTIONS.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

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
            {isFiltered
              ? "Try adjusting your search or filters"
              : "Be the first to list something"}
          </p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {listings.map((listing) => (
              <ListingCard key={listing.id} listing={listing} />
            ))}
          </div>
          {page < pageCount && (
            <div className="flex justify-center pt-2">
              <Button
                variant="outline"
                onClick={handleLoadMore}
                disabled={loadingMore}
              >
                {loadingMore ? (
                  <>
                    <Loader2 className="size-4 animate-spin" />
                    Loading…
                  </>
                ) : (
                  "Load more"
                )}
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default function BrowsePage() {
  return (
    <Suspense>
      <BrowseContent />
    </Suspense>
  );
}
