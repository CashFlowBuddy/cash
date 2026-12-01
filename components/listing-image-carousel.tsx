"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { Store } from "lucide-react";

import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
  type CarouselApi,
} from "@/components/ui/carousel";
import type { Picture } from "@/lib/types";
import { cn } from "@/lib/utils";

interface ListingImageCarouselProps {
  title: string;
  pictures?: Picture[];
}

export function ListingImageCarousel({
  title,
  pictures,
}: ListingImageCarouselProps) {
  const imageUrls = (pictures ?? [])
    .slice()
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
    .map((picture) => picture.url);
  const [api, setApi] = useState<CarouselApi>();
  const [selectedIndex, setSelectedIndex] = useState(0);

  useEffect(() => {
    if (!api) return;

    const onSelect = () => {
      setSelectedIndex(api.selectedScrollSnap());
    };

    onSelect();
    api.on("select", onSelect);
    api.on("reInit", onSelect);

    return () => {
      api.off("select", onSelect);
      api.off("reInit", onSelect);
    };
  }, [api]);

  if (imageUrls.length === 0) {
    return (
      <div className="aspect-video w-full rounded-xl border bg-muted">
        <div className="flex flex-col items-center justify-center h-full text-muted-foreground">
          <div className="flex items-center gap-1 text-primary">
            <Store className="size-8 text-primary" />
            <p className="font-semibold text-primary text-2xl">CashFlowBuddy</p>
          </div>
          <p className="text-2xl">No image</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <Carousel
        setApi={setApi}
        opts={{ loop: imageUrls.length > 1 }}
        className="w-full"
      >
        <CarouselContent >
          {imageUrls.map((url, index) => (
            <CarouselItem key={url + index}>
              <div className="aspect-square md:aspect-video w-full rounded-xl border bg-muted overflow-hidden">
                <Image
                  src={url}
                  alt={`${title} image ${index + 1}`}
                  width={1200}
                  height={900}
                  sizes="(max-width: 768px) 100vw, 66vw"
                  priority={index === 0}
                  className="w-full h-full object-contain"
                />
              </div>
            </CarouselItem>
          ))}
        </CarouselContent>

        {imageUrls.length > 1 ? (
          <>
            <CarouselPrevious className="left-3 top-1/2 bg-background/90 hover:bg-background" />
            <CarouselNext className="right-3 top-1/2 bg-background/90 hover:bg-background" />
          </>
        ) : null}
      </Carousel>

      {imageUrls.length > 1 ? (
        <div className="grid grid-cols-3 md:grid-cols-6 gap-2 overflow-auto">
          {imageUrls.map((url, index) => (
            <button
              key={`thumb-${url}-${index}`}
              type="button"
              onClick={() => api?.scrollTo(index)}
              className={cn(
                "relative aspect-video rounded-md overflow-hidden border-2 transition",
                selectedIndex === index
                  ? "border-primary ring-2 ring-primary/25"
                  : "border-transparent hover:border-border"
              )}
            >
              <Image
                src={url}
                alt={`${title} thumbnail ${index + 1}`}
                width={160}
                height={90}
                sizes="120px"
                loading="lazy"
                className="w-full h-full object-contain bg-muted"
              />
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}