"use client";

import { ArrowLeft, X } from "lucide-react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useMemo, useState } from "react";
import { PlacesWithoutPosition } from "@/components/nearby/places-without-position";
import { Filters } from "@/components/places/filters";
import { PlaceCard } from "@/components/places/place-card";
import { RequiresConnection } from "@/components/requires-connection";
import { Button } from "@/components/ui/button";
import { emptyFilters, type PlaceFilters } from "@/lib/filters";
import { useLocale, useT } from "@/lib/i18n";
import { splitByPosition, type PlacedPlace } from "@/lib/map";
import { usePlaces } from "@/lib/offline-data";

const PlacesMap = dynamic(() => import("@/components/map/places-map"), { ssr: false });

export default function MapPage() {
  const t = useT();
  return (
    <RequiresConnection title={t.map.title}>
      <SavedPlaces />
    </RequiresConnection>
  );
}

function SavedPlaces() {
  const t = useT();
  const [filters, setFilters] = useState<PlaceFilters>(emptyFilters);
  const places = usePlaces(filters);
  const split = useMemo(() => (places.data ? splitByPosition(places.data) : null), [places.data]);

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <Button variant="ghost" size="icon" asChild>
          <Link href="/" aria-label={t.common.back}>
            <ArrowLeft />
          </Link>
        </Button>
        <h1 className="text-xl font-semibold">{t.map.title}</h1>
      </div>
      <Filters value={filters} onChange={setFilters} />
      {!split ? (
        <p className="text-muted-foreground">{places.isPending ? t.common.loading : t.common.loadFailed}</p>
      ) : split.placed.length + split.unknown.length === 0 ? (
        <p className="py-8 text-center text-muted-foreground">{t.home.noMatch}</p>
      ) : (
        <>
          {split.placed.length > 0 ? (
            <MapPanel places={split.placed} />
          ) : (
            <p className="py-8 text-center text-muted-foreground">{t.map.nothingPlaced}</p>
          )}
          <PlacesWithoutPosition places={split.unknown} title={t.map.missing(split.unknown.length)} />
        </>
      )}
    </div>
  );
}

function MapPanel({ places }: { places: PlacedPlace[] }) {
  const t = useT();
  const locale = useLocale();
  const [selected, setSelected] = useState<string[]>([]);
  const [failed, setFailed] = useState(false);
  const shown = places.filter((p) => selected.includes(p.id));

  if (failed) {
    return (
      <div className="flex h-[60dvh] flex-col items-center justify-center gap-3 rounded-4xl bg-muted px-6 text-center">
        <p role="alert">{t.map.failed}</p>
        <Button variant="outline" onClick={() => setFailed(false)}>
          {t.common.retry}
        </Button>
      </div>
    );
  }
  return (
    <>
      <section
        aria-label={t.map.title}
        className="relative isolate h-[60dvh] min-h-80 overflow-hidden rounded-4xl bg-muted shadow-md ring-1 ring-foreground/5"
      >
        <PlacesMap key={locale} places={places} selected={selected} onSelect={setSelected} onFail={() => setFailed(true)} />
        {shown.length > 0 && (
          <div className="absolute inset-x-3 bottom-3 z-20">
            <Button
              variant="secondary"
              size="icon"
              className="absolute -top-11 right-0 shadow-md"
              aria-label={t.common.close}
              onClick={() => setSelected([])}
            >
              <X />
            </Button>
            <ul aria-label={t.map.selected} className="max-h-60 space-y-2 overflow-y-auto rounded-4xl">
              {shown.map((place) => (
                <li key={place.id}>
                  <PlaceCard place={place} distance={place.position.exact ? undefined : t.map.rough} />
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>
      {places.some((p) => !p.position.exact) && <p className="text-sm text-muted-foreground">{t.map.roughHint}</p>}
    </>
  );
}
