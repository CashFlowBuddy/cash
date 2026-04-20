import type { Metadata } from "next";

type ListingMetadataResponse = {
  title?: string;
  description?: string;
};

const FALLBACK_METADATA: Metadata = {
  title: "Listing | CashFlowBuddy",
  description: "A marketplace for buying and selling used items.",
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

  return {
    title: `${listing.title} | CashFlowBuddy`,
    description:
      trimmedDescription && trimmedDescription.length > 0
        ? trimmedDescription
        : FALLBACK_METADATA.description,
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