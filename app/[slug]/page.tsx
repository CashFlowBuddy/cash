"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  ArrowLeft,
  BadgeCheck,
  Clock3,
  Eye,
  Heart,
  Loader2,
  MessageCircle,
  RefreshCw,
  Share2,
  Snowflake,
  SquarePen,
  Store,
} from "lucide-react";

import { createChatRoom, getListing, getSimilarListings, getUserOnline, getUserResponseTime, renewListing, saveListing, unsaveListing, updateListing } from "@/lib/api";
import { authClient } from "@/lib/auth-client";
import type { Listing } from "@/lib/types";
import { formatPrice, isPriceReduced } from "@/lib/utils";
import { ListingImageCarousel } from "@/components/listing-image-carousel";
import { ListingCard } from "@/components/listing-card";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatusBadge } from "@/components/status-badge";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { EditListingDialog } from "@/components/edit-listing-dialog";
import { ReportButton } from "@/components/report-button";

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
  const [renewing, setRenewing] = useState(false);
  const [listing, setListing] = useState<Listing | null>(null);
  const [similar, setSimilar] = useState<Listing[]>([]);
  const [sellerOnline, setSellerOnline] = useState<boolean | null>(null);
  const [responseTime, setResponseTime] = useState<string | null>(null);
  const [editOpen, setEditOpen] = useState(false);

  useEffect(() => {
    if (!slug) return;
    setLoading(true);
    getListing(slug)
    .then((listing) => {
        setListing(listing);
        getSimilarListings(slug)
          .then(setSimilar)
          .catch(() => setSimilar([]));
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

  // Seller presence + response time (separate effect: needs the session to
  // be resolved first so we don't show our own status on our own listing)
  useEffect(() => {
    if (!listing?.user?.id) return;
    if (session?.user?.id && listing.user.id === session.user.id) {
      setSellerOnline(null);
      setResponseTime(null);
      return;
    }
    getUserOnline(listing.user.id)
      .then((res) => setSellerOnline(res.online))
      .catch(() => setSellerOnline(null));
    getUserResponseTime(listing.user.id)
      .then((res) => setResponseTime(res.label))
      .catch(() => setResponseTime(null));
  }, [listing?.user?.id, session?.user?.id]);

  const handleRenew = async () => {    if (!listing || renewing) return;
    setRenewing(true);
    try {
      const updated = await renewListing(listing.id);
      setListing(updated);
      toast.success("Listing renewed - it's back at the top");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not renew listing");
    } finally {
      setRenewing(false);
    }
  };

  const handleShare = async () => {
    const shareData = {
      title: listing?.title ?? "CashFlowBuddy listing",
      url: window.location.href,
    };
    if (navigator.share) {
      try {
        await navigator.share(shareData);
      } catch {
        // user cancelled the share sheet
      }
      return;
    }
    try {
      await navigator.clipboard.writeText(window.location.href);
      toast.success("Link copied to clipboard");
    } catch {
      toast.error("Could not copy the link");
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

  const categoryLabel = listing
    ? (listing.subcategory?.label ?? listing.category?.label ?? "Uncategorized")
    : "";
  const postedDate = useMemo(() => {
    if (!listing) return "";
    return new Intl.DateTimeFormat("hu-HU", {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date(listing.createdAt));
  }, [listing]);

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
          <Link href="/browse">
            <ArrowLeft className="size-4" />
            Back to listings
          </Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 pt-6 space-y-6">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          // JSON.stringify does not escape "</script>", so user-controlled
          // title/description could break out of the script element and
          // inject HTML. Escape the angle brackets and line separators that
          // matter inside embedded script contexts.
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "Product",
            name: listing.title,
            description: listing.description.slice(0, 500),
            sku: listing.id,
            ...(listing.pictures?.[0]?.url
              ? { image: [new URL(listing.pictures[0].url, window.location.origin).href] }
              : {}),
            offers: {
              "@type": "Offer",
              price: listing.price,
              priceCurrency: "HUF",
              availability:
                listing.status === "AVAILABLE"
                  ? "https://schema.org/InStock"
                  : "https://schema.org/OutOfStock",
            },
          }).replace(/</g, "\\u003c").replace(/>/g, "\\u003e").replace(/[\u2028\u2029]/g, (c) => "\\u" + c.charCodeAt(0).toString(16).padStart(4, "0")),
        }}
      />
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
            <div className="rounded-lg border border-destructive/20 bg-destructive/10 p-4">
              <div className="flex items-start gap-3">
                <Clock3 className="size-5 text-destructive" />
                <p className="text-sm text-destructive">
                  An admin has archived this listing.
                  {listing.statusReason && session?.user.id === listing.userId && (
                    <span className="block mt-1 font-medium">
                      Reason: {listing.statusReason}
                    </span>
                  )}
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
                  <CardTitle className="text-2xl md:text-3xl leading-tight flex items-center gap-2">
                    {listing.status === "FROZEN" && <Snowflake className="size-6 shrink-0" />}
                    {listing.title}
                  </CardTitle>
                  <p className="text-xs text-muted-foreground flex items-center gap-3">
                    {(listing.watchersCount ?? 0) > 0 && (
                      <span className="inline-flex items-center gap-1">
                        <Heart className="size-3" />
                        {listing.watchersCount} saved this
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1">
                      <Eye className="size-3" />
                      {listing.viewCount ?? 0} views
                    </span>
                  </p>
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
                    className="flex-1"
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
                    className="flex-1"
                    size="lg"
                    variant="destructive"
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
              {listing.acceptedOfferPrice != null ? (
                <>
                  <p className="text-sm">Agreed price for you</p>
                  <div className="flex items-end gap-2 flex-wrap">
                    <h2 className="text-3xl font-bold text-primary">
                      {formatPrice(listing.acceptedOfferPrice)}
                    </h2>
                    {isPriceReduced(listing) &&
                      (listing.previousPrice as number) !== listing.acceptedOfferPrice && (
                        <span className="text-sm text-muted-foreground line-through pb-1">
                          {formatPrice(listing.previousPrice as number)}
                        </span>
                      )}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    This is your accepted offer - pay this amount in the handover.
                  </p>
                </>
              ) : (
                <>
                  <p className="text-sm">Current price</p>
                  <div className="flex items-end gap-2 flex-wrap">
                    {isPriceReduced(listing) ? (
                      <>
                        <h2 className="text-3xl font-bold text-primary">
                          {formatPrice(listing.price)}
                        </h2>
                        <span className="text-sm text-muted-foreground line-through pb-1">
                          {formatPrice(listing.previousPrice as number)}
                        </span>
                      </>
                    ) : (
                      <h2 className="text-3xl font-bold text-primary">
                        {formatPrice(listing.price)}
                      </h2>
                    )}
                  </div>
                </>
              )}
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
                      <Button className="w-full" variant="secondary" size="lg"
                      onClick={handleToggleFreeze} disabled={listing.status !== "AVAILABLE" && listing.status !== "FROZEN"}>
                        <Snowflake className="size-4" />
                        {listing.status === "FROZEN" ? "Unfreeze" : "Freeze"}
                      </Button>
                      <Button
                        className="w-full" variant="outline" size="lg"
                        onClick={handleToggleSold} disabled={listing.status === "PENDING" || listing.status === "ARCHIVED"}>
                        <BadgeCheck className="size-4" />
                        {listing.status === "SOLD" ? "Mark as available" : "Mark as sold"}
                      </Button>
                      <Button className="w-full" variant="outline" size="lg" onClick={() => setEditOpen(true)}>
                        <SquarePen className="size-4" />
                        Edit listing
                      </Button>
                      {(listing.status === "AVAILABLE" || listing.status === "FROZEN") && (
                        <Button
                          className="w-full" variant="outline" size="lg"
                          onClick={handleRenew}
                          disabled={renewing}
                        >
                          {renewing ? <Loader2 className="size-4 animate-spin" /> : <RefreshCw className="size-4" />}
                          Renew listing
                        </Button>
                      )}
                    </>
                  )
              )}
              <Button variant="outline" className="w-full" size="lg" onClick={handleShare}>
                <Share2 className="size-4" />
                Share listing
              </Button>
              {session?.user.id !== listing.userId && (
                <ReportButton
                  targetType="LISTING"
                  targetId={listing.id}
                  label="Report listing"
                  title="Report this listing"
                  className="w-full"
                />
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
                <div className="relative">
                  <Avatar className="size-10">
                    <AvatarImage src={listing.user?.image ?? undefined} alt={listing.user?.name ?? "Unknown seller"} />
                    <AvatarFallback></AvatarFallback>
                  </Avatar>
                  {sellerOnline && (
                    <span
                      className="absolute bottom-0 right-0 size-3 rounded-full border-2 border-card bg-primary"
                      title="Online now"
                    />
                  )}
                </div>
                <div>
                  <p className="font-medium">{listing.user?.name ?? "Unknown seller"}{listing.user?.role === "ADMIN" && <span className="text-xs text-muted-foreground ml-1">| Admin</span>}</p>
                  <p className="text-xs text-muted-foreground">Posted {postedDate}</p>
                  {responseTime && (
                    <p className="text-xs text-muted-foreground">{responseTime}</p>
                  )}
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

        {similar.length > 0 && (
          <section className="lg:col-span-2 space-y-3">
            <h2 className="text-xl font-semibold">Similar listings</h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
              {similar.map((item) => (
                <ListingCard key={item.id} listing={item} />
              ))}
            </div>
          </section>
        )}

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