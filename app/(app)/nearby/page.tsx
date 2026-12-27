"use client";

import { ArrowLeft, LocateFixed } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { FindOldPlaces } from "@/components/nearby/find-old-places";
import { Filters } from "@/components/places/filters";
import { PlaceCard } from "@/components/places/place-card";
import { Button } from "@/components/ui/button";
import { emptyFilters, type PlaceFilters } from "@/lib/filters";
import { useT } from "@/lib/i18n";
import { locate, locationMessage, type Location } from "@/lib/location";
import { formatDate } from "@/lib/messages";
import { distanceLabel, sortByDistance } from "@/lib/nearby";
import { usePlaces } from "@/lib/offline-data";

type Here = { kind: "loading" } | { kind: "ready"; location: Location } | { kind: "failed"; error: unknown };

const roughLimit = 500;

function find(fresh: boolean): Promise<Here> {
  return locate(fresh).then(
    (location): Here => ({ kind: "ready", location }),
    (e): Here => ({ kind: "failed", error: e }),
  );
}

export default function NearbyPage() {
  const t = useT();
  const [here, setHere] = useState<Here>({ kind: "loading" });
  const [filters, setFilters] = useState<PlaceFilters>(emptyFilters);
  const places = usePlaces(filters);

  useEffect(() => {
    let current = true;
    void find(false).then((next) => {
      if (current) setHere(next);
    });
    return () => {
      current = false;
    };
  }, []);

  async function refresh() {
    setHere({ kind: "loading" });
    setHere(await find(true));
  }

  const sorted = here.kind === "ready" && places.data ? sortByDistance(places.data, here.location) : null;

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <Button variant="ghost" size="icon" asChild>
          <Link href="/" aria-label={t.common.back}>
            <ArrowLeft />
          </Link>
        </Button>
        <h1 className="text-xl font-semibold">{t.nearby.title}</h1>
      </div>

      {here.kind === "failed" ? (
        <div className="flex flex-col items-center gap-3 py-8 text-center">
          <p role="alert">{locationMessage(t, here.error)}</p>
          <div className="flex gap-2">
            <Button variant="outline" asChild>
              <Link href="/">{t.nearby.toList}</Link>
            </Button>
            <Button onClick={() => void refresh()}>{t.common.retry}</Button>
          </div>
        </div>
      ) : here.kind === "loading" ? (
        <p role="status" className="text-muted-foreground">
          {t.nearby.locating}
        </p>
      ) : (
        <>
          <Filters value={filters} onChange={setFilters} />
          <div className="flex items-center justify-between gap-2 text-sm text-muted-foreground">
            <p>
              {t.nearby.positionAt(formatDate(t, here.location.at, { timeStyle: "short" }))}
              {here.location.accuracy > roughLimit && t.nearby.onlyAccurateTo(Math.round(here.location.accuracy))}
            </p>
            <Button variant="outline" size="sm" className="h-9" onClick={() => void refresh()}>
              <LocateFixed />
              {t.nearby.refresh}
            </Button>
          </div>

          {!sorted ? (
            <p className="text-muted-foreground">{places.isPending ? t.common.loading : t.common.loadFailed}</p>
          ) : sorted.near.length + sorted.unknown.length === 0 ? (
            <p className="py-8 text-center text-muted-foreground">{t.home.noMatch}</p>
          ) : (
            <>
              <ul aria-label={t.nearby.list} className="space-y-3">
                {sorted.near.map(({ place, metres }) => (
                  <li key={place.id}>
                    <PlaceCard place={place} distance={distanceLabel(t, metres, place.position?.exact ?? false)} />
                  </li>
                ))}
              </ul>
              <FindOldPlaces places={sorted.unknown} />
              {sorted.unknown.length > 0 && (
                <section className="space-y-3 pt-2">
                  <h2 className="font-medium">{t.nearby.noPosition}</h2>
                  <p className="text-sm text-muted-foreground">
                    {t.nearby.noPositionHint}
                  </p>
                  <ul aria-label={t.nearby.noPositionList} className="space-y-3">
                    {sorted.unknown.map((place) => (
                      <li key={place.id}>
                        <PlaceCard place={place} />
                      </li>
                    ))}
                  </ul>
                </section>
              )}
            </>
          )}
        </>
      )}
    </div>
  );
}
