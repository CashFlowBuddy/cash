"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { getCategories } from "@/lib/api";
import type { Category } from "@/lib/types";

interface CategoriesContextValue {
  categories: Category[];
  loading: boolean;
  error: boolean;
  refetch: () => Promise<void>;
  /** Find a category by slug */
  bySlug: (slug: string | null | undefined) => Category | undefined;
}

const CategoriesContext = createContext<CategoriesContextValue | null>(null);

export function CategoriesProvider({ children }: { children: ReactNode }) {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const refetch = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getCategories();
      setCategories(data);
      setError(false);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refetch();
  }, [refetch]);

  const bySlug = useCallback(
    (slug: string | null | undefined) =>
      slug ? categories.find((c) => c.slug === slug) : undefined,
    [categories],
  );

  return (
    <CategoriesContext.Provider value={{ categories, loading, error, refetch, bySlug }}>
      {children}
    </CategoriesContext.Provider>
  );
}

export function useCategories() {
  const ctx = useContext(CategoriesContext);
  if (!ctx) {
    throw new Error("useCategories must be used within CategoriesProvider");
  }
  return ctx;
}
