"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  ArrowLeft,
  BadgeCheck,
  Clock3,
  Heart,
  MessageCircle,
  Snowflake,
  SquarePen,
  Store,
} from "lucide-react";

import { createChatRoom, getListing, saveListing, unsaveListing, updateListing } from "@/lib/api";
import { authClient } from "@/lib/auth-client";
import type { Listing } from "@/lib/types";
import { CATEGORY_LABELS } from "@/lib/types";
import { formatPrice } from "@/lib/utils";
import { ListingImageCarousel } from "@/components/listing-image-carousel";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatusBadge } from "@/components/status-badge";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { EditListingDialog } from "@/components/edit-listing-dialog";

function ListingDetailsSkeleton() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-6 space-y-6">
      <Skeleton className="h-6 w-64" />
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_340px] gap-6">
        <div className="space-y-4">
          <Skeleton className="h-10 w-3/4" />
          <Skeleton className="aspect-video w-full rounded-xl" />
          <div className="grid grid-cols-5 gap-2">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="aspect-square rounded-md" />
            ))}
          </div>
          <Skeleton className="h-40 w-full rounded-xl" />
        </div>
        <div className="space-y-4">
          <Skeleton className="h-52 w-full rounded-xl" />
          <Skeleton className="h-44 w-full rounded-xl" />
        </div>
      </div>
    </div>
  );
}

export default function ListingPage() {
  const params = useParams<{ slug: string }>();
  const slug = params?.slug;
  const router = useRouter();
  const { data: session } = authClient.useSession();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [listing, setListing] = useState<Listing | null>(null);
  const [editOpen, setEditOpen] = useState(false);

  useEffect(() => {
    if (!slug) return;
    setLoading(true);
    getListing(slug)
    .then((listing) => {
        setListing(listing);
      })
      .catch((err) => {
        console.error("Failed to fetch listing:", err);
      })
      .finally(() => {
        setLoading(false);
      });
  }, [slug]);

  const handleToggleSave = async () => {
    if (!listing || saving) return;

    if (!session?.user) {
      router.push("/auth/login");
      return;
    }

    setSaving(true);
    const nextSaved = !listing.isSaved;

    setListing((current) => {
      if (!current) return current;
      return { ...current, isSaved: nextSaved };
    });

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
      toast.error("Could not update saved listing");
      setListing((current) => {
        if (!current) return current;
        return { ...current, isSaved: !nextSaved };
      });
    } finally {
      setSaving(false);
    }
  };

  const handleToggleFreeze = async () => {
    if (!listing) return;
    const nextStatus = listing.status === "FROZEN" ? "AVAILABLE" : "FROZEN";
    try {
      await updateListing(listing.id, { status: nextStatus });
      setListing((current) => current ? { ...current, status: nextStatus } : current);
      toast.success(nextStatus === "FROZEN" ? "Listing frozen" : "Listing unfrozen");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not update listing status");
    }
  };

  const handleToggleSold = async () => {
    if (!listing) return;
    const nextStatus = listing.status === "SOLD" ? "AVAILABLE" : "SOLD";
    try {
      await updateListing(listing.id, { status: nextStatus });
      setListing((current) => current ? { ...current, status: nextStatus } : current);
      toast.success(nextStatus === "SOLD" ? "Listing marked as sold" : "Listing marked as available");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not update listing status");
    }
  };

  const handleAdminStatusChange = async (
    nextStatus: "AVAILABLE" | "ARCHIVED",
    successMessage: string,
    errorMessage: string,
  ) => {
    if (!listing || updatingStatus) return;
    setUpdatingStatus(true);
    try {
      await updateListing(listing.id, { status: nextStatus });
      setListing((current) => (current ? { ...current, status: nextStatus } : current));
      toast.success(successMessage);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : errorMessage);
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handleStartChat = async () => {
    if (!listing) return;

    if (!session?.user) {
      router.push("/auth/login");
      return;
    }

    if (listing.userId === session.user.id) {
      toast.error("You cannot start chat on your own listing");
      return;
    }

    try {
      const response = await createChatRoom(listing.id);
      router.push(`/chat/${response.room.id}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not open chat room");
    }
  };

  const categoryLabel = listing ? CATEGORY_LABELS[listing.category] ?? listing.category : "";
  const postedDate = useMemo(() => {
    if (!listing) return "";
    return new Intl.DateTimeFormat("hu-HU", {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date(listing.createdAt));
  }, [listing]);

  const hasDiscount =
    listing?.discountedPrice != null && listing.discountedPrice < listing.price;

  if (loading) {
    return <ListingDetailsSkeleton />;
  }

  if (!listing) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center space-y-4">
        <h1 className="text-2xl font-semibold">Listing not found</h1>
        <p className="text-muted-foreground">
          This listing may have been removed, archived, or the link is invalid.
        </p>
        <Button asChild>
          <Link href="/">
            <ArrowLeft className="size-4" />
            Back to home
          </Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 pt-6 space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_340px] gap-6 items-start">
        <div className="space-y-4">
          {listing.status === "PENDING" && (
            <div className="rounded-lg bg-yellow-50 p-4 border">
              <div className="flex items-start gap-3">
                <Clock3 className="size-5 text-yellow-700" />
                <p className="text-sm text-yellow-700">
                  This listing is pending review and is not visible to other users. It will be reviewed by our team shortly.
                </p>
              </div>
            </div>
          )}
          {listing.status === "ARCHIVED" && (
            <div className="rounded-lg bg-red-50 p-4 border">
              <div className="flex items-start gap-3">
                <Clock3 className="size-5 text-red-700" />
                <p className="text-sm text-red-700">
                  An admin has archived this listing.
                </p>
              </div>
            </div>
          )}
          <Card className="overflow-hidden gap-3">
            <CardHeader>
              <div className="flex items-start justify-between">
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="secondary">{categoryLabel}</Badge>
                    <StatusBadge status={listing.status} />
                  </div>
                  <CardTitle className={`text-2xl md:text-3xl leading-tight flex items-center gap-2 ${listing.status === "FROZEN" ? "text-blue-400" : ""}`}>
                    {listing.status === "FROZEN" && <Snowflake className="size-6 shrink-0" />}
                    {listing.title}
                  </CardTitle>
                </div>
                <Button
                  size="icon"
                  variant="outline"
                  aria-label={listing.isSaved ? "Remove saved listing" : "Save listing"}
                  onClick={handleToggleSave}
                  disabled={saving}
                >
                  <Heart className={`size-4 ${listing.isSaved ? "fill-current text-destructive" : ""}`} />
                </Button>
              </div>
            </CardHeader>

            <CardContent className="pt-0 space-y-4">
              <ListingImageCarousel title={listing.title} pictures={listing.pictures} />

              <div className="rounded-xl border bg-card p-4 space-y-4">
                <h2 className="text-lg font-semibold">Description</h2>
                <p className="text-sm text-muted-foreground whitespace-pre-line leading-relaxed">
                  {listing.description}
                </p>
              </div>
            </CardContent>
          </Card>
        </div>

        <aside className="space-y-4 lg:sticky lg:top-20">
          {session?.user.role === "ADMIN" && listing.status === "PENDING" && (
                <div className="flex items-center gap-2">
                  <Button
                    className="flex-1 bg-green-600 hover:bg-green-700 text-white"
                    size="lg"
                    onClick={() =>
                      handleAdminStatusChange(
                        "AVAILABLE",
                        "Listing approved",
                        "Could not approve listing",
                      )
                    }
                    disabled={updatingStatus}
                  >
                    Approve
                  </Button>
                  <Button
                    className="flex-1 bg-red-600 hover:bg-red-700 text-white"
                    size="lg"
                    onClick={() =>
                      handleAdminStatusChange(
                        "ARCHIVED",
                        "Listing archived",
                        "Could not archive listing",
                      )
                    }
                    disabled={updatingStatus}
                  >
                    Disapprove
                  </Button>
                </div>
              )}
          <Card className="gap-3">
            <CardHeader className="pb-3">
              <p className="text-sm">Current price</p>
              <div className="flex items-end gap-2 flex-wrap">
                {hasDiscount && listing.discountedPrice != null ? (
                  <>
                    <h2 className="text-3xl font-bold text-primary">
                      {formatPrice(listing.discountedPrice)}
                    </h2>
                    <span className="text-sm text-muted-foreground line-through pb-1">
                      {formatPrice(listing.price)}
                    </span>
                  </>
                ) : (
                  <h2 className="text-3xl font-bold text-primary">
                    {formatPrice(listing.price)}
                  </h2>
                )}
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              {session?.user.id !== listing.userId ? (
                <Button className="w-full" size="lg" onClick={handleStartChat}>
                  <MessageCircle className="size-4" />
                  Message seller
                </Button>
              ) : (
                  session?.user && (session.user.id === listing.userId) && (
                    <>
                      <Button className="w-full bg-blue-400 hover:bg-blue-500 text-white" size="lg"
                      onClick={handleToggleFreeze} disabled={listing.status !== "AVAILABLE" && listing.status !== "FROZEN"}>
                        <Snowflake className="size-4" />
                        {listing.status === "FROZEN" ? "Unfreeze" : "Freeze"}
                      </Button>
                      <Button
                        className="w-full bg-purple-600 hover:bg-purple-700 text-white" size="lg"
                        onClick={handleToggleSold} disabled={listing.status === "PENDING" || listing.status === "ARCHIVED"}>
                        <BadgeCheck className="size-4" />
                        {listing.status === "SOLD" ? "Mark as available" : "Mark as sold"}
                      </Button>
                      <Button className="w-full" size="lg" onClick={() => setEditOpen(true)}>
                        <SquarePen className="size-4" />
                        Edit listing
                      </Button>
                    </>
                  )
              )}
              <Button
                variant="outline"
                className="w-full"
                size="lg"
                onClick={handleToggleSave}
                disabled={saving}
              >
                <Heart className={`size-4 ${listing.isSaved ? "fill-current text-destructive" : ""}`} />
                {listing.isSaved ? "Saved" : "Save listing"}
              </Button>
            </CardContent>
          </Card>

          <Card className="gap-3">
            <CardHeader>
              <CardTitle className="text-base">Seller</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center gap-3 overflow-clip hover:cursor-pointer" onClick={() => router.push(`/users/${listing.user?.id}`)}>
                <Avatar className="size-10">
                  <AvatarImage src={listing.user?.image ?? undefined} alt={listing.user?.name ?? "Unknown seller"} />
                  <AvatarFallback></AvatarFallback>
                </Avatar>
                <div>
                  <p className="font-medium">{listing.user?.name ?? "Unknown seller"}{listing.user?.role === "ADMIN" && <span className="text-xs text-muted-foreground ml-1">| Admin</span>}</p>
                  <p className="text-xs text-muted-foreground">Posted {postedDate}</p>
                </div>
              </div>
              <Separator />
              <Button variant="outline" className="w-full" asChild>
                <Link href={`/users/${listing.user?.id}`}>
                  <Store className="size-4" />
                  View seller profile
                </Link>
              </Button>
            </CardContent>
          </Card>
        </aside>
        <EditListingDialog
          listing={listing}
          open={!!editOpen}
          onOpenChange={(open) => setEditOpen(open)}
          onSaved={(updated) => setListing(updated)}
        />
      </div>
    </div>
  );
}