"use client";

import { useMemo, useState } from "react";
import { useDebounce } from "./useDebounce";

export interface UseFilterOptions<T, F extends string = string> {
  items: T[];
  initialFilter?: F;
  searchDelayMs?: number;
  searchPredicate: (item: T, normalizedQuery: string) => boolean;
  filterPredicate?: (item: T, activeFilter: F) => boolean;
}

export function useFilter<T, F extends string = string>({
  items,
  initialFilter,
  searchDelayMs = 250,
  searchPredicate,
  filterPredicate,
}: UseFilterOptions<T, F>) {
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [activeFilter, setActiveFilter] = useState<F>(
    (initialFilter ?? ("all" as F))
  );

  const debouncedQuery = useDebounce(searchQuery, searchDelayMs);

  const filteredItems = useMemo(() => {
    const normalizedQuery = debouncedQuery.trim().toLowerCase();

    return items.filter((item) => {
      const matchesFilter = filterPredicate
        ? filterPredicate(item, activeFilter)
        : true;
      if (!matchesFilter) return false;

      if (!normalizedQuery) return true;
      return searchPredicate(item, normalizedQuery);
    });
  }, [items, debouncedQuery, activeFilter, searchPredicate, filterPredicate]);

  return {
    searchQuery,
    setSearchQuery,
    debouncedQuery,
    activeFilter,
    setActiveFilter,
    filteredItems,
  };
}