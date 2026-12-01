"use client";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useCategories } from "@/components/categories-provider";
import { useRouter, useSearchParams } from "next/navigation";

interface CategoryFilterProps {
  selected?: string | null;
}

export function CategoryFilter({ selected }: CategoryFilterProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { categories, loading } = useCategories();

  const selectedCategory = categories.find((c) => c.slug === selected);
  const subcategory = searchParams.get("subcategory");

  function updateParams(mutate: (params: URLSearchParams) => void) {
    const params = new URLSearchParams(searchParams.toString());
    mutate(params);
    params.delete("subcategory");
    router.push(`/browse?${params}`);
  }

  function handleSelect(slug: string | null) {
    updateParams((params) => {
      if (slug) {
        params.set("category", slug);
      } else {
        params.delete("category");
      }
    });
  }

  function handleSelectSubcategory(slug: string | null) {
    const params = new URLSearchParams(searchParams.toString());
    if (slug) {
      params.set("subcategory", slug);
    } else {
      params.delete("subcategory");
    }
    router.push(`/browse?${params}`);
  }

  if (loading) {
    return (
      <div className="flex flex-wrap gap-2 justify-center">
        {Array.from({ length: 8 }).map((_, i) => (
          <Skeleton key={i} className="h-9 w-24 rounded-full" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2 justify-center">
        <Button
          variant={!selected ? "default" : "outline"}
          size="sm"
          onClick={() => handleSelect(null)}
        >
          All
        </Button>
        {categories.map((category) => (
          <Button
            key={category.id}
            variant={selected === category.slug ? "default" : "outline"}
            size="sm"
            onClick={() => handleSelect(category.slug)}
          >
            {category.label}
          </Button>
        ))}
      </div>
      {selectedCategory && selectedCategory.subcategories.length > 0 && (
        <div className="flex flex-wrap gap-1.5 justify-center pt-1">
          <Button
            variant={!subcategory ? "secondary" : "ghost"}
            size="sm"
            className="h-7 text-xs"
            onClick={() => handleSelectSubcategory(null)}
          >
            All {selectedCategory.label}
          </Button>
          {selectedCategory.subcategories.map((sub) => (
            <Button
              key={sub.id}
              variant={subcategory === sub.slug ? "secondary" : "ghost"}
              size="sm"
              className="h-7 text-xs"
              onClick={() => handleSelectSubcategory(sub.slug)}
            >
              {sub.label}
            </Button>
          ))}
        </div>
      )}
    </div>
  );
}
