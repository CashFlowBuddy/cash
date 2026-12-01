import Link from "next/link";
import Image from "next/image";
import type { Metadata } from "next";
import {
  ArrowRight,
  BadgeCheck,
  Heart,
  MessageCircle,
  Plus,
  Search,
  ShieldCheck,
  Store,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { getListings } from "@/lib/api";
import type { Category, Listing } from "@/lib/types";
import { formatPrice } from "@/lib/utils";

export const metadata: Metadata = {
  title: "CashFlowBuddy - Buy and sell second-hand items",
  description:
    "A marketplace for buying and selling used items. Browse local listings, chat directly with sellers, and keep your favorites in one place.",
};

async function getCategories(): Promise<Category[]> {
  if (!process.env.API_URL) return [];
  try {
    const res = await fetch(`${process.env.API_URL}/api/categories`, {
      cache: "no-store",
    });
    if (!res.ok) return [];
    return (await res.json()) as Category[];
  } catch {
    return [];
  }
}

async function getFeaturedListings(): Promise<Listing[]> {
  if (!process.env.API_URL) return [];
  try {
    const res = await fetch(`${process.env.API_URL}/api/listings`, {
      cache: "no-store",
    });
    if (!res.ok) return [];
    const payload = await res.json();
    const listings = (payload?.items ?? []) as Listing[];
    return listings.filter((l) => l.status === "AVAILABLE").slice(0, 4);
  } catch {
    return [];
  }
}

const STEPS = [
  {
    icon: Plus,
    title: "A listing in minutes",
    body: "Add up to six photos, set a price, and your item is online right away.",
  },
  {
    icon: MessageCircle,
    title: "Chats with buyers",
    body: "Every listing has its own chat room, with typing indicators and instant messages.",
  },
  {
    icon: BadgeCheck,
    title: "One tap to sold",
    body: "Freeze a listing while you negotiate, then mark it sold when the deal is done.",
  },
];

export default async function LandingPage() {
  const [featured, categories] = await Promise.all([
    getFeaturedListings(),
    getCategories(),
  ]);
  const hasFeatured = featured.length >= 4;

  return (
    <main>
      {/* Hero - fills the first screen */}
      <section className="border-b bg-gradient-to-b from-primary/5 to-background">
        <div className="mx-auto grid min-h-[calc(100dvh-57px)] max-w-7xl gap-10 px-4 py-16 lg:grid-cols-2 lg:items-center">
          <div className="space-y-6">
            <Badge variant="secondary" className="gap-1.5">
              <ShieldCheck className="size-3.5 text-primary" />
              Every listing reviewed by our team
            </Badge>
            <h1 className="text-4xl font-bold tracking-tight text-balance md:text-5xl">
              Buy and sell second-hand items, without the hassle.
            </h1>
            <p className="max-w-md text-lg text-muted-foreground">
              Browse listings from people nearby, chat directly with sellers,
              and save your favorites - all in one place.
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <Button size="lg" asChild>
                <Link href="/browse">
                  Start browsing
                  <ArrowRight className="size-4" />
                </Link>
              </Button>
              <Button size="lg" variant="outline" asChild>
                <Link href="/auth/signup">Sell an item</Link>
              </Button>
            </div>
          </div>

          {/* App frame: the real browse UI, with live listings when the API is reachable */}
          <div className="rounded-2xl border bg-card shadow-lg">
            <div className="flex items-center gap-2 border-b px-4 py-2.5">
              <span className="size-2.5 rounded-full bg-muted-foreground/30" />
              <span className="size-2.5 rounded-full bg-muted-foreground/30" />
              <span className="size-2.5 rounded-full bg-muted-foreground/30" />
              <span className="ml-2 text-xs text-muted-foreground">
                CashFlowBuddy
              </span>
            </div>
            {/* App chrome: search + category chips - the product's own interface */}
            <div className="space-y-3 border-b p-4">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  className="h-9 pl-9 pr-16"
                  placeholder="Search listings..."
                  readOnly
                  tabIndex={-1}
                  aria-hidden="true"
                />
                <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">
                  Search
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {categories.slice(0, 5).map((category, i) => (
                  <span
                    key={category.id}
                    className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
                      i === 0
                        ? "border-primary/30 bg-primary/10 text-primary"
                        : "bg-muted/60 text-muted-foreground"
                    }`}
                  >
                    {category.label}
                  </span>
                ))}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3 p-4">
              {hasFeatured
                ? featured.slice(0, 4).map((listing) => (
                    <Link
                      key={listing.id}
                      href={`/${listing.url}`}
                      className="group block overflow-hidden rounded-lg border bg-background transition-transform hover:-translate-y-0.5"
                    >
                      <div className="aspect-4/3 overflow-hidden bg-muted">
                        {listing.pictures?.[0]?.url ? (
                          <Image
                            src={listing.pictures[0].url}
                            alt={listing.title}
                            width={480}
                            height={360}
                            sizes="(max-width: 1024px) 50vw, 25vw"
                            className="size-full object-contain transition-transform duration-300 group-hover:scale-[1.03]"
                          />
                        ) : (
                          <div className="flex size-full items-center justify-center">
                            <Store className="size-6 text-muted-foreground/50" />
                          </div>
                        )}
                      </div>
                      <div className="space-y-1 p-2.5">
                        <p className="line-clamp-1 text-xs font-medium">
                          {listing.title}
                        </p>
                        <p className="text-sm font-bold text-primary">
                          {formatPrice(listing.price)}
                        </p>
                      </div>
                    </Link>
                  ))
                : // API unreachable: the frame still shows the app's UI, no fake data
                  null}
              {hasFeatured || (
                <div className="col-span-2 flex aspect-video items-center justify-center rounded-lg border bg-muted/40">
                  <div className="flex flex-col items-center gap-2 text-muted-foreground">
                    <Store className="size-8" />
                    <p className="text-sm font-medium">
                      Live listings appear here
                    </p>
                    <p className="text-xs">
                      {featured.length > 0
                        ? "Open the marketplace to see everything on offer."
                        : "Connect the marketplace to see everything on offer."}
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* How it works - one screen */}
      <section className="border-b">
        <div className="mx-auto flex min-h-[calc(100dvh-57px)] max-w-7xl flex-col justify-center px-4 py-16">
          <h2 className="text-3xl font-bold tracking-tight text-balance md:text-4xl">
            Three steps, one flow
          </h2>
          <p className="mt-3 max-w-md text-muted-foreground">
            From photos to a done deal, the whole flow lives in one app.
          </p>
          <div className="mt-12 grid gap-10 md:grid-cols-3">
            {STEPS.map((step, i) => (
              <div key={step.title} className="relative space-y-4">
                <div className="flex items-center gap-4">
                  <div className="flex size-12 items-center justify-center rounded-xl bg-primary/10">
                    <step.icon className="size-5 text-primary" />
                  </div>
                  <span className="text-4xl font-bold text-primary/15">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                </div>
                <h3 className="text-xl font-semibold">{step.title}</h3>
                <p className="max-w-xs text-sm leading-relaxed text-muted-foreground">
                  {step.body}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Categories - one screen (hidden if the API is unreachable) */}
      {categories.length > 0 && (
        <section className="border-b">
          <div className="mx-auto flex min-h-[calc(100dvh-57px)] max-w-7xl flex-col justify-center px-4 py-16">
            <h2 className="text-3xl font-bold tracking-tight text-balance md:text-4xl">
              Everything, sorted by category
            </h2>
            <p className="mt-3 max-w-md text-muted-foreground">
              From electronics to toys and games - pick a category and start
              browsing.
            </p>
            <div className="mt-10 flex max-w-3xl flex-wrap gap-3">
              {categories.map((category) => (
                <Link
                  key={category.id}
                  href={`/browse?category=${category.slug}`}
                  className="rounded-full border bg-card px-5 py-2.5 text-sm font-medium transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:bg-primary/5"
                >
                  {category.label}
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* CTA - one screen */}
      <section>
        <div className="mx-auto flex min-h-[calc(100dvh-57px)] max-w-7xl flex-col justify-center px-4 py-16">
          <div className="rounded-2xl border bg-primary/5 p-10 text-center md:p-16">
            <h2 className="text-3xl font-bold tracking-tight text-balance md:text-4xl">
              A second life for your unused items
            </h2>
            <p className="mx-auto mt-4 max-w-md text-muted-foreground">
              Create a free account and list your first item today.
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <Button size="lg" asChild>
                <Link href="/auth/signup">Create an account</Link>
              </Button>
              <Button size="lg" variant="outline" asChild>
                <Link href="/browse">
                  <Heart className="size-4" />
                  Browse listings
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
