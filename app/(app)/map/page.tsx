"use client";

import { X } from "lucide-react";
import dynamic from "next/dynamic";
import { useSearchParams } from "next/navigation";
import { Suspense, useMemo, useState } from "react";
import { BackButton } from "@/components/back-button";
import { PlacesWithoutPosition } from "@/components/nearby/places-without-position";
import { Filters } from "@/components/places/filters";
import { PlaceCard } from "@/components/places/place-card";
import { RequiresConnection } from "@/components/requires-connection";
import { Button } from "@/components/ui/button";
import { emptyFilters, type PlaceFilters } from "@/lib/filters";
import { useLocale, useT } from "@/lib/i18n";
import { kindFromParams, kindOptions, type Kind } from "@/lib/kinds";
import { splitByPosition, type PlacedPlace } from "@/lib/map";
import { usePlaces } from "@/lib/offline-data";

const PlacesMap = dynamic(() => import("@/components/map/places-map"), { ssr: false });

export default function MapPage() {
  const t = useT();
  return (
    <Suspense fallback={<p className="text-muted-foreground">{t.common.loading}</p>}>
      <MapOfKind />
    </Suspense>
  );
}

function MapOfKind() {
  const kind = kindFromParams(useSearchParams());
  const t = useT(kind);
  return (
    <RequiresConnection title={t.map.title}>
      <SavedPlaces key={kind} kind={kind} />
    </RequiresConnection>
  );
}

function SavedPlaces({ kind }: { kind: Kind }) {
  const t = useT(kind);
  const [filters, setFilters] = useState<PlaceFilters>(emptyFilters);
  const places = usePlaces(filters, kind);
  const split = useMemo(() => (places.data ? splitByPosition(places.data) : null), [places.data]);

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <BackButton href={kindOptions[kind].list} />
        <h1 className="text-xl font-semibold">{t.map.title}</h1>
      </div>
      <Filters kind={kind} value={filters} onChange={setFilters} />
      {!split ? (
        <p className="text-muted-foreground">{places.isPending ? t.common.loading : t.common.loadFailed}</p>
      ) : split.placed.length + split.unknown.length === 0 ? (
        <p className="py-8 text-center text-muted-foreground">{t.home.noMatch}</p>
      ) : (
        <>
          {split.placed.length > 0 ? (
            <MapPanel kind={kind} places={split.placed} />
          ) : (
            <p className="py-8 text-center text-muted-foreground">{t.map.nothingPlaced}</p>
          )}
          <PlacesWithoutPosition kind={kind} places={split.unknown} title={t.map.missing(split.unknown.length)} />
        </>
      )}
    </div>
  );
}

function MapPanel({ kind, places }: { kind: Kind; places: PlacedPlace[] }) {
  const t = useT(kind);
  const locale = useLocale();
  const [selected, setSelected] = useState<string[]>([]);
  const [failed, setFailed] = useState(false);
  const shown = places.filter((p) => selected.includes(p.pinId));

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
        <PlacesMap key={locale} kind={kind} places={places} selected={selected} onSelect={setSelected} onFail={() => setFailed(true)} />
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
                <li key={place.pinId}>
                  <PlaceCard place={place} area={place.area} distance={place.position.exact ? undefined : t.map.rough} />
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
