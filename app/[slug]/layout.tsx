import type { Metadata } from "next";

type ListingMetadataResponse = {
  title?: string;
  description?: string;
  pictures?: Array<{ url: string }>;
  price?: number;
};

const FALLBACK_TITLE = "Listing | CashFlowBuddy";
const FALLBACK_DESCRIPTION = "A marketplace for buying and selling used items.";

const FALLBACK_METADATA: Metadata = {
  title: FALLBACK_TITLE,
  description: FALLBACK_DESCRIPTION,
};

async function fetchListingMetadata(slug: string): Promise<ListingMetadataResponse | null> {
  if (!process.env.API_URL) {
    return null;
  }

  try {
    const res = await fetch(`${process.env.API_URL}/api/listings/${encodeURIComponent(slug)}`, {
      cache: "no-store",
    });

    if (!res.ok) {
      return null;
    }

    return (await res.json()) as ListingMetadataResponse;
  } catch {
    return null;
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const listing = await fetchListingMetadata(slug);

  if (!listing?.title) {
    return FALLBACK_METADATA;
  }

  const trimmedDescription = listing.description?.trim();
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  const ogImage = listing.pictures?.[0]?.url
    ? new URL(listing.pictures[0].url, process.env.API_URL).href
    : undefined;

  return {
    title: `${listing.title} | CashFlowBuddy`,
    description:
      trimmedDescription && trimmedDescription.length > 0
        ? trimmedDescription
        : FALLBACK_DESCRIPTION,
    openGraph: {
      title: listing.title,
      description: trimmedDescription || FALLBACK_DESCRIPTION,
      type: "website",
      url: `${siteUrl}/${encodeURIComponent(slug)}`,
      ...(ogImage
        ? {
            images: [
              {
                url: ogImage,
                width: 1200,
                height: 900,
                alt: listing.title,
              },
            ],
          }
        : {}),
    },
    twitter: {
      card: ogImage ? "summary_large_image" : "summary",
      title: listing.title,
      ...(ogImage ? { images: [ogImage] } : {}),
    },
  };
}

export default async function ListingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>{children}</>
  );
}