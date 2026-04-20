"use client";

import { useEffect, useState, type MouseEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Card, CardContent } from "@/components/ui/card";
import { StatusBadge } from "@/components/status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { Listing } from "@/lib/types";
import { CATEGORY_LABELS } from "@/lib/types";
import { formatPrice } from "@/lib/utils";
import { authClient } from "@/lib/auth-client";
import { saveListing, unsaveListing } from "@/lib/api";
import { Heart, Snowflake, Store } from "lucide-react";
import { toast } from "sonner";

interface ListingCardProps {
  listing: Listing;
}

export function ListingCard({
  listing,
}: ListingCardProps) {
  const router = useRouter();
  const { data: session } = authClient.useSession();

  const mainImage = listing.pictures?.[0]?.url;
  const hasDiscount =
    listing.discountedPrice != null && listing.discountedPrice < listing.price;
  const href = `/${listing.url}`;

  const [saving, setSaving] = useState(false);
  const [isSaved, setIsSaved] = useState(Boolean(listing.isSaved));

  useEffect(() => {
    setIsSaved(Boolean(listing.isSaved));
  }, [listing.isSaved]);

  const handleToggleSave = async (event: MouseEvent<HTMLButtonElement>) => {
    event.preventDefault();
    event.stopPropagation();

    if (saving) return;

    if (!session?.user) {
      router.push("/auth/login");
      return;
    }

    const nextSaved = !isSaved;
    setIsSaved(nextSaved);
    setSaving(true);

    try {
      if (nextSaved) {
        await saveListing(listing.id);
        toast.success("Listing saved");
      } else {
        await unsaveListing(listing.id);
        toast.success("Listing removed from saved");
      }
    } catch (err) {
      console.error("Failed to update saved listing:", err);
      setIsSaved(!nextSaved);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card className="group overflow-hidden transition-shadow hover:shadow-md py-0 gap-0">
      <div className="relative aspect-4/3 bg-muted overflow-hidden">
        <Link href={href} className="block h-full">
          {mainImage ? (
            <img
              src={mainImage}
              alt={listing.title}
              className="object-contain w-full h-full transition-transform group-hover:scale-105"
            />
          ) : (
            <div className="flex flex-col items-center justify-center h-full text-muted-foreground text-sm">
              <div className="flex items-center gap-1 text-primary">
                <Store className="size-4 text-primary" />
                <p className="font-semibold text-primary">CashFlowBuddy</p>
              </div>
              <p className="text-md">No image</p>
            </div>
          )}

          {listing.status !== "AVAILABLE" && (
            <StatusBadge
              status={listing.status}
              className="absolute top-2 left-2 text-xs"
            />
          )}
        </Link>

        <Button
          type="button"
          size="icon"
          variant="secondary"
          className="absolute top-2 right-2 z-10 size-8 rounded-full"
          aria-label={isSaved ? "Remove saved listing" : "Save listing"}
          onClick={handleToggleSave}
          disabled={saving}
        >
          <Heart className={`size-4 ${isSaved ? "fill-current text-destructive" : ""}`} />
        </Button>
      </div>

      <CardContent className="p-3">
        <Link href={href} className="block space-y-1.5">
          <div className="flex items-start justify-between gap-2">
            <h3 className={`font-medium text-sm flex items-center gap-1 ${listing.status === "FROZEN" ? "text-blue-400" : ""}`}>
              {listing.status === "FROZEN" && <Snowflake className="size-4 shrink-0" />}
              <span className="line-clamp-2">{listing.title}</span>
            </h3>
            <Badge variant="outline" className="text-[10px] shrink-0">
              {CATEGORY_LABELS[listing.category]}
            </Badge>
          </div>
          <p className="text-xs text-muted-foreground line-clamp-1">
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
        </Link>
      </CardContent>
    </Card>
  );
}
