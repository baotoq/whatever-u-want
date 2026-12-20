"use client";

import { useQuery } from "@tanstack/react-query";
import { Search, SlidersHorizontal, X } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { AreaInput } from "@/components/places/area-input";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Sheet, SheetContent, SheetFooter, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { api } from "@/lib/api";
import { emptyFilters, sheetFilterCount, statusFilters, toggle, type PlaceFilters } from "@/lib/filters";
import { priceBandLabels, priceBands, statusLabels, type TagWithCount } from "@/lib/places";
import { queryKeys } from "@/lib/query-keys";
import { fold } from "@/lib/text";
import { useDebouncedValue } from "@/lib/use-debounced-value";

type FiltersProps = {
  value: PlaceFilters;
  onChange: (filters: PlaceFilters) => void;
};

export function Filters({ value, onChange }: FiltersProps) {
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

  const count = sheetFilterCount(value);

  return (
    <div className="flex gap-2">
      <div className="relative flex-1">
        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          type="search"
          value={search}
          placeholder="Tìm tên quán hoặc món"
          aria-label="Tìm quán"
          className="h-11 pl-9 text-base"
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>
      <FilterSheet value={value} onChange={onChange}>
        <Button variant="outline" className="h-11 gap-1.5" aria-label="Bộ lọc">
          <SlidersHorizontal />
          Lọc
          {count > 0 && <Badge className="ml-0.5 h-5 min-w-5 px-1">{count}</Badge>}
        </Button>
      </FilterSheet>
    </div>
  );
}

function FilterSheet({ value, onChange, children }: FiltersProps & { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(value);
  const tags = useQuery({
    queryKey: queryKeys.tags,
    queryFn: () => api<{ items: TagWithCount[] }>("/api/tags"),
    select: (data) => data.items,
    enabled: open,
  });

  const selectedTagKeys = new Set(draft.tag.map(fold));
  const toggleTag = (name: string) =>
    setDraft((d) => ({
      ...d,
      tag: selectedTagKeys.has(fold(name)) ? d.tag.filter((t) => fold(t) !== fold(name)) : [...d.tag, name],
    }));

  const apply = () => {
    onChange({ ...draft, q: value.q });
    setOpen(false);
  };

  return (
    <Sheet
      open={open}
      onOpenChange={(next) => {
        if (next) setDraft(value);
        setOpen(next);
      }}
    >
      <SheetTrigger asChild>{children}</SheetTrigger>
      <SheetContent side="bottom" className="max-h-[85dvh] rounded-t-2xl">
        <SheetHeader>
          <SheetTitle>Lọc quán</SheetTitle>
        </SheetHeader>
        <div className="space-y-5 overflow-y-auto px-4">
          <Section title="Trạng thái">
            {statusFilters.map((s) => (
              <Chip key={s} selected={draft.status.includes(s)} onClick={() => setDraft((d) => ({ ...d, status: toggle(d.status, s) }))}>
                {statusLabels[s]}
              </Chip>
            ))}
          </Section>

          <Section title="Tag (phải có hết)">
            {(tags.data ?? []).map((t) => (
              <Chip key={t.id} selected={selectedTagKeys.has(fold(t.name))} onClick={() => toggleTag(t.name)}>
                {t.name}
              </Chip>
            ))}
          </Section>

          <Section title="Giá / người">
            {priceBands.map((band) => (
              <Chip key={band} selected={draft.price.includes(band)} onClick={() => setDraft((d) => ({ ...d, price: toggle(d.price, band) }))}>
                {priceBandLabels[band]}
              </Chip>
            ))}
          </Section>

          <div className="space-y-2">
            <Label htmlFor="filter-area">Khu vực</Label>
            <AreaInput
              id="filter-area"
              value={draft.area}
              onChange={(area) => setDraft((d) => ({ ...d, area }))}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.nativeEvent.isComposing) {
                  e.preventDefault();
                  apply();
                }
              }}
            />
          </div>
        </div>
        <SheetFooter className="flex-row gap-2">
          <Button
            variant="outline"
            className="h-11 flex-1"
            onClick={() => setDraft({ ...emptyFilters, includeBlacklisted: draft.includeBlacklisted })}
          >
            Bỏ lọc
          </Button>
          <Button className="h-11 flex-1" onClick={apply}>
            Xem kết quả
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="space-y-2">
      <p className="text-sm font-medium">{title}</p>
      <div className="flex flex-wrap gap-1.5">{children}</div>
    </div>
  );
}

function Chip({ selected, onClick, children }: { selected: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" aria-pressed={selected} onClick={onClick}>
      <Badge variant={selected ? "default" : "secondary"} className="h-8 gap-1 px-3 text-sm">
        {children}
        {selected && <X />}
      </Badge>
    </button>
  );
}
