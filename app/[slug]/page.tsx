import type { Metadata } from "next";

import type { Listing } from "@/lib/types";

import { ListingPageClient } from "./listing-page-client";

type ListingPageProps = {
  params: Promise<{ slug: string }>;
};

function getSiteUrl() {
  const siteUrl =
    process.env.NEXT_PUBLIC_APP_URL ??
    process.env.NEXT_PUBLIC_SITE_URL ??
    process.env.APP_URL ??
    "http://localhost:3000";

  return siteUrl;
}

function toAbsoluteUrl(url: string, baseUrl: string) {
  if (!url) return "";
  if (/^https?:\/\//i.test(url)) return url;
  if (url.startsWith("//")) return `https:${url}`;

  try {
    return new URL(url, baseUrl).toString();
  } catch {
    return "";
  }
}

function buildDescription(listing: Listing) {
  const plainDescription = listing.description?.trim() ?? "";
  if (!plainDescription) return "View this listing on CashFlowBuddy.";
  return plainDescription.length > 160
    ? `${plainDescription.slice(0, 157)}...`
    : plainDescription;
}

async function getListingForMetadata(slug: string): Promise<Listing | null> {
  const apiBase = process.env.API_URL?.replace(/\/$/, "");
  const siteUrl = getSiteUrl();
  const baseUrl = apiBase || siteUrl;

  try {
    const response = await fetch(`${baseUrl}/api/listings/${encodeURIComponent(slug)}`, {
      headers: { Accept: "application/json" },
      next: { revalidate: 60 },
    });

    if (!response.ok) {
      return null;
    }

    return (await response.json()) as Listing;
  } catch {
    return null;
  }
}

export async function generateMetadata({ params }: ListingPageProps): Promise<Metadata> {
  const { slug } = await params;
  const siteUrl = getSiteUrl();
  const listing = await getListingForMetadata(slug);
  const listingPath = `/${slug}`;
  const listingAbsoluteUrl = toAbsoluteUrl(listingPath, siteUrl);

  if (!listing) {
    return {
      title: "Listing not found | CashFlowBuddy",
      description: "This listing may have been removed or the link is invalid.",
      alternates: {
        canonical: listingAbsoluteUrl,
      },
    };
  }

  const description = buildDescription(listing);
  const imageUrl = toAbsoluteUrl(listing.pictures?.[0]?.url ?? "", siteUrl);

  return {
    title: `${listing.title} | CashFlowBuddy`,
    description,
    alternates: {
      canonical: listingAbsoluteUrl,
    },
    openGraph: {
      type: "website",
      title: listing.title,
      description,
      url: listingAbsoluteUrl,
      images: imageUrl
        ? [
            {
              url: imageUrl,
              alt: listing.title,
            },
          ]
        : [],
    },
    twitter: {
      card: imageUrl ? "summary_large_image" : "summary",
      title: listing.title,
      description,
      images: imageUrl ? [imageUrl] : [],
    },
  };
}

export default async function ListingPage({ params }: ListingPageProps) {
  const { slug } = await params;
  return <ListingPageClient slug={slug} />;
}
