import type { MetadataRoute } from "next";

type ListingSummary = { url: string; updatedAt?: string };

async function getListings(): Promise<ListingSummary[]> {
  if (!process.env.API_URL) return [];
  try {
    const res = await fetch(`${process.env.API_URL}/api/listings`, {
      cache: "no-store",
    });
    if (!res.ok) return [];
    const payload = await res.json();
    return (payload?.items ?? []) as ListingSummary[];
  } catch {
    return [];
  }
}

async function getCategories(): Promise<Array<{ slug: string }>> {
  if (!process.env.API_URL) return [];
  try {
    const res = await fetch(`${process.env.API_URL}/api/categories`, {
      cache: "no-store",
    });
    if (!res.ok) return [];
    return (await res.json()) as Array<{ slug: string }>;
  } catch {
    return [];
  }
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl =
    process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

  const staticEntries: MetadataRoute.Sitemap = [
    { url: siteUrl, changeFrequency: "daily", priority: 1 },
    { url: `${siteUrl}/browse`, changeFrequency: "hourly", priority: 0.9 },
  ];

  const [listings, categories] = await Promise.all([
    getListings(),
    getCategories(),
  ]);

  const categoryEntries: MetadataRoute.Sitemap = categories.map(
    (category) => ({
      url: `${siteUrl}/browse?category=${category.slug}`,
      changeFrequency: "daily",
      priority: 0.7,
    }),
  );

  const listingEntries: MetadataRoute.Sitemap = listings.map((listing) => ({
    url: `${siteUrl}/${listing.url}`,
    ...(listing.updatedAt
      ? { lastModified: new Date(listing.updatedAt) }
      : {}),
    changeFrequency: "daily",
    priority: 0.8,
  }));

  return [...staticEntries, ...categoryEntries, ...listingEntries];
}
