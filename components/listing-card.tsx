"use client";

import { useEffect, useState, type MouseEvent } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Card, CardContent } from "@/components/ui/card";
import { StatusBadge } from "@/components/status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { Listing } from "@/lib/types";
import { formatPrice, isPriceReduced } from "@/lib/utils";
import { authClient } from "@/lib/auth-client";
import { saveListing, unsaveListing } from "@/lib/api";
import { Heart, Snowflake, Store } from "lucide-react";
import { toast } from "sonner";

interface ListingCardProps {
  listing: Listing;
  /** Renders a smaller card (used in horizontal strips). */
  compact?: boolean;
}

export function ListingCard({
  listing,
  compact = false,
}: ListingCardProps) {
  const router = useRouter();
  const { data: session } = authClient.useSession();

  const mainImage = listing.pictures?.[0]?.url;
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
    <Card className="group overflow-hidden py-0 gap-0 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-md">
      <div className={`relative ${compact ? "aspect-square" : "aspect-4/3"} bg-muted overflow-hidden`}>
        <Link href={href} className="block h-full">
          {mainImage ? (
            <Image
              src={mainImage}
              alt={listing.title}
              width={compact ? 320 : 480}
              height={compact ? 320 : 360}
              sizes={compact ? "200px" : "(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"}
              loading={compact ? "lazy" : undefined}
              className="object-contain w-full h-full transition-transform duration-300 group-hover:scale-[1.03]"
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

      <CardContent className={compact ? "p-2" : "p-3"}>
        <Link href={href} className="block space-y-1.5">
          <div className="flex items-start justify-between gap-2">
            <h3 className={`font-medium text-sm flex items-center gap-1 ${listing.status === "FROZEN" ? "text-muted-foreground" : ""}`}>
              {listing.status === "FROZEN" && <Snowflake className="size-4 shrink-0" />}
              <span className="line-clamp-2">{listing.title}</span>
            </h3>
            {!compact && (
              <Badge variant="outline" className="text-[10px] shrink-0">
                {listing.subcategory?.label ?? listing.category?.label ?? "Uncategorized"}
              </Badge>
            )}
          </div>
          {!compact && (
            <p className="text-xs text-muted-foreground line-clamp-1">
              {listing.description}
            </p>
          )}
          <div className="flex items-baseline gap-2 pt-1">
            {listing.acceptedOfferPrice != null ? (
              <>
                <span className="font-bold text-primary">
                  {formatPrice(listing.acceptedOfferPrice)}
                </span>
                <span className="rounded-full bg-primary/10 px-1.5 py-0.5 text-[9px] font-semibold text-primary">
                  Agreed
                </span>
              </>
            ) : isPriceReduced(listing) ? (
              <>
                <span className="font-bold text-primary">
                  {formatPrice(listing.price)}
                </span>
                <span className="text-xs text-muted-foreground line-through">
                  {formatPrice(listing.previousPrice as number)}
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
