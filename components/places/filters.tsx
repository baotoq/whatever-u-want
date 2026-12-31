"use client";

import { Search, SlidersHorizontal } from "lucide-react";
import { useEffect, useState } from "react";
import { FilterSheet } from "@/components/places/filter-sheet";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { sheetFilterCount, type PlaceFilters } from "@/lib/filters";
import { useT } from "@/lib/i18n";
import { type Kind } from "@/lib/kinds";
import { useDebouncedValue } from "@/lib/use-debounced-value";

export const searchId = "place-search";

type FiltersProps = {
  kind?: Kind;
  value: PlaceFilters;
  onChange: (filters: PlaceFilters) => void;
};

export function Filters({ kind = "food", value, onChange }: FiltersProps) {
  const t = useT(kind);
  const [search, setSearch] = useState(value.q);
  const [syncedQ, setSyncedQ] = useState(value.q);
  if (value.q !== syncedQ) {
    setSyncedQ(value.q);
    if (value.q.trim() !== search.trim()) {
      setSearch(value.q);
    }
  }
  const debouncedSearch = useDebouncedValue(search, 300);

  useEffect(() => {
    if (debouncedSearch.trim() !== value.q.trim()) {
      onChange({ ...value, q: debouncedSearch });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch]);

  const count = sheetFilterCount(value) + (value.includeBlacklisted ? 1 : 0);

  return (
    <div className="flex gap-2">
      <div className="relative flex-1">
        <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          id={searchId}
          type="search"
          value={search}
          placeholder={t.filters.searchPlaceholder}
          aria-label={t.filters.search}
          className="h-11 scroll-mt-20 pl-10 text-base"
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>
      <FilterSheet kind={kind} value={value} onChange={onChange} showBlacklisted>
        <Button variant="outline" className="h-11 gap-1.5" aria-label={t.filters.label}>
          <SlidersHorizontal />
          {t.filters.button}
          {count > 0 && <Badge className="ml-0.5 h-5 min-w-5 px-1">{count}</Badge>}
        </Button>
      </FilterSheet>
    </div>
  );
}
