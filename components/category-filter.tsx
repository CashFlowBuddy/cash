"use client";

import { Button } from "@/components/ui/button";
import { LISTING_CATEGORIES, CATEGORY_LABELS, } from "@/lib/types";
import { useRouter, useSearchParams } from "next/navigation";

interface CategoryFilterProps {
  selected?: string | null;
}

export function CategoryFilter({ selected }: CategoryFilterProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  function handleSelect(cat: string | null) {
    const params = new URLSearchParams(searchParams.toString());
    if (cat) {
      params.set("category", cat);
    } else {
      params.delete("category");
    }
    router.push(`/?${params}`);
  }

  return (
    <div className="flex flex-wrap gap-2 justify-center">
      <Button
        variant={!selected ? "default" : "outline"}
        size="sm"
        onClick={() => handleSelect(null)}
      >
        All
      </Button>
      {LISTING_CATEGORIES.map((cat) => (
        <Button
          key={cat}
          variant={selected === cat ? "default" : "outline"}
          size="sm"
          onClick={() => handleSelect(cat)}
        >
          {CATEGORY_LABELS[cat]}
        </Button>
      ))}
    </div>
  );
}
