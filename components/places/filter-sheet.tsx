"use client";

import { useQuery } from "@tanstack/react-query";
import { useState, type ComponentProps, type ReactNode } from "react";
import { AreaInput } from "@/components/places/area-input";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Chip } from "@/components/ui/chip";
import { Label } from "@/components/ui/label";
import { Sheet, SheetContent, SheetFooter, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { api } from "@/lib/api";
import { distanceLimits, emptyFilters, statusFilters, toggle, type PlaceFilters } from "@/lib/filters";
import { useT } from "@/lib/i18n";
import { withKind, type Kind } from "@/lib/kinds";
import { priceBands, type TagWithCount } from "@/lib/places";
import { queryKeys } from "@/lib/query-keys";
import { fold } from "@/lib/text";

type FilterSheetProps = {
  kind?: Kind;
  value: PlaceFilters;
  onChange: (filters: PlaceFilters) => void;
  showDistance?: boolean;
  showBlacklisted?: boolean;
  children: ReactNode;
};

export function FilterSheet({ kind = "food", value, onChange, showDistance = false, showBlacklisted = false, children }: FilterSheetProps) {
  const t = useT(kind);
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(value);
  const tags = useQuery({
    queryKey: queryKeys.tagsOf(kind),
    queryFn: () => api<{ items: TagWithCount[] }>(withKind("/api/tags", kind)),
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
      <SheetContent side="bottom" className="max-h-[85dvh] rounded-t-4xl">
        <SheetHeader>
          <SheetTitle>{t.filters.title}</SheetTitle>
        </SheetHeader>
        <div className="space-y-5 overflow-y-auto px-6">
          <Section title={t.filters.status}>
            {statusFilters.map((s) => (
              <FilterChip key={s} selected={draft.status.includes(s)} onClick={() => setDraft((d) => ({ ...d, status: toggle(d.status, s) }))}>
                {t.status[s]}
              </FilterChip>
            ))}
            <FilterChip selected={draft.regular} onClick={() => setDraft((d) => ({ ...d, regular: !d.regular }))}>
              ⭐ {t.status.regular}
            </FilterChip>
          </Section>

          {showBlacklisted && (
            <div className="flex items-center gap-2">
              <Checkbox
                id="filter-blacklisted"
                checked={draft.includeBlacklisted}
                onCheckedChange={(checked) => setDraft((d) => ({ ...d, includeBlacklisted: checked === true }))}
              />
              <Label htmlFor="filter-blacklisted">{t.filters.showBlacklisted}</Label>
            </div>
          )}

          {showDistance && (
            <Section title={t.filters.distance}>
              {distanceLimits.map((km) => (
                <FilterChip
                  key={km}
                  selected={draft.withinKm === km}
                  onClick={() => setDraft((d) => ({ ...d, withinKm: d.withinKm === km ? null : km }))}
                >
                  {t.filters.withinKm(km)}
                </FilterChip>
              ))}
            </Section>
          )}

          <Section title={t.filters.tags}>
            {(tags.data ?? []).map((tag) => (
              <FilterChip key={tag.id} selected={selectedTagKeys.has(fold(tag.name))} onClick={() => toggleTag(tag.name)}>
                {tag.name}
              </FilterChip>
            ))}
          </Section>

          <Section title={t.place.price}>
            {priceBands.map((band) => (
              <FilterChip key={band} selected={draft.price.includes(band)} onClick={() => setDraft((d) => ({ ...d, price: toggle(d.price, band) }))}>
                {t.price[band]}
              </FilterChip>
            ))}
          </Section>

          <div className="space-y-2">
            <Label htmlFor="filter-area">{t.place.area}</Label>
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
          <Button variant="outline" className="h-11 flex-1" onClick={() => setDraft(emptyFilters)}>
            {t.filters.clear}
          </Button>
          <Button className="h-11 flex-1" onClick={apply}>
            {t.filters.apply}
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

function FilterChip({ selected, ...props }: ComponentProps<typeof Chip>) {
  return <Chip selected={selected} aria-pressed={selected} {...props} />;
}
