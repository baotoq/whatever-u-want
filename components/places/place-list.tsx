"use client";

import type { LucideIcon } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect } from "react";
import { Filters } from "@/components/places/filters";
import { PlaceCard } from "@/components/places/place-card";
import { Button } from "@/components/ui/button";
import { emptyFilters, filtersFromParams, filtersToParams, hasAnyFilter, type PlaceFilters } from "@/lib/filters";
import { useT } from "@/lib/i18n";
import { kindOptions, type Kind } from "@/lib/kinds";
import { usePlaces } from "@/lib/offline-data";
import { refreshSnapshot } from "@/lib/snapshot";

type PlaceListProps = {
  kind: Kind;
  pages: readonly { href: string; name: "map" | "tags" | "history" | "missed" | "removed"; icon: LucideIcon }[];
};

export function PlaceList({ kind, pages }: PlaceListProps) {
  const t = useT(kind);
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const filters = filtersFromParams(searchParams);

  const places = usePlaces(filters, kind);
  const loaded = places.isSuccess;
  useEffect(() => {
    if (loaded) void refreshSnapshot();
  }, [loaded]);

  const setFilters = (next: PlaceFilters) => {
    const qs = filtersToParams(next).toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };

  const filtered = hasAnyFilter(filters);

  return (
    <>
      <Filters kind={kind} value={filters} onChange={setFilters} />
      <nav className="flex gap-1.5">
        {pages.map(({ href, name, icon: Icon }) => (
          <Button key={href} asChild variant="outline" className="h-14 flex-auto flex-col rounded-3xl gap-1 px-1.5 text-xs">
            <Link href={href}>
              <Icon />
              {t.home[name]}
            </Link>
          </Button>
        ))}
      </nav>

      {places.isPending ? (
        <p className="text-muted-foreground">{t.common.loading}</p>
      ) : places.data === undefined && places.unreachable ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-2 text-center">
          <p className="text-4xl">📵</p>
          <p className="font-medium">{t.offline.noData}</p>
        </div>
      ) : places.isError || places.data === undefined ? (
        <div className="flex flex-col items-start gap-2">
          <p>{t.home.listFailed}</p>
          <Button variant="outline" onClick={() => places.refetch()}>
            {t.common.retry}
          </Button>
        </div>
      ) : places.data.length === 0 && filtered ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-3 text-center">
          <p className="text-4xl">🤷</p>
          <p className="font-medium">{t.home.noMatch}</p>
          <Button variant="outline" onClick={() => setFilters(emptyFilters)}>
            {t.filters.clear}
          </Button>
        </div>
      ) : places.data.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-2 text-center">
          <p className="text-4xl">{kindOptions[kind].emoji}</p>
          <p className="font-medium">{t.home.empty}</p>
          <p className="text-sm text-muted-foreground">{t.home.emptyHint}</p>
        </div>
      ) : (
        <ul aria-label={t.home.list} className="flex flex-col gap-3">
          {places.data.map((place) => (
            <li key={place.id}>
              <PlaceCard place={place} />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
