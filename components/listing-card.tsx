"use client";

import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { Listing } from "@/lib/types";
import { CATEGORY_LABELS } from "@/lib/types";
import { formatPrice } from "@/lib/utils";

interface ListingCardProps {
  listing: Listing;
  isSaved?: boolean;
  showSaveButton?: boolean;
  onSaveToggle?: (id: string, saved: boolean) => void;
}

export function ListingCard({
  listing,
}: ListingCardProps) {
  const mainImage = listing.pictures?.[0]?.url;
  const hasDiscount =
    listing.discountedPrice != null && listing.discountedPrice < listing.price;

  return (
    <Link href={`/listings/${listing.id}`}>
      <Card className="group overflow-hidden transition-shadow hover:shadow-md py-0 gap-0">
        {/* Image */}
        <div className="relative aspect-4/3 bg-muted overflow-hidden">
          {mainImage ? (
            <img
              src={mainImage}
              alt={listing.title}
              className="object-cover w-full h-full transition-transform group-hover:scale-105"
            />
          ) : (
            <div className="flex items-center justify-center h-full text-muted-foreground text-sm">
              No image
            </div>
          )}

          {listing.status !== "AVAILABLE" && (
            <Badge
              variant="secondary"
              className="absolute top-2 left-2 text-xs"
            >
              {listing.status}
            </Badge>
          )}
        </div>

        {/* Content */}
        <CardContent className="p-3 space-y-1.5">
          <div className="flex items-start justify-between gap-2">
            <h3 className="font-medium text-sm line-clamp-1">
              {listing.title}
            </h3>
            <Badge variant="outline" className="text-[10px] shrink-0">
              {CATEGORY_LABELS[listing.category]}
            </Badge>
          </div>
          <p className="text-xs text-muted-foreground line-clamp-2">
            {listing.description}
          </p>
          <div className="flex items-baseline gap-2 pt-1">
            {hasDiscount && listing.discountedPrice != null ? (
              <>
                <span className="font-bold text-primary">
                  {formatPrice(listing.discountedPrice)}
                </span>
                <span className="text-xs text-muted-foreground line-through">
                  {formatPrice(listing.price)}
                </span>
              </>
            ) : (
              <span className="font-bold text-primary">
                {formatPrice(listing.price)}
              </span>
            )}
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}
