"use client";

import { FindOldPlaces } from "@/components/nearby/find-old-places";
import { PlaceCard } from "@/components/places/place-card";
import { useT } from "@/lib/i18n";
import { type Kind } from "@/lib/kinds";
import type { Place } from "@/lib/places";

export function PlacesWithoutPosition({ places, title, kind }: { places: Place[]; title: string; kind?: Kind }) {
  const t = useT(kind);
  return (
    <>
      <FindOldPlaces places={places} kind={kind} />
      {places.length > 0 && (
        <section className="space-y-3 pt-2">
          <h2 className="font-medium">{title}</h2>
          <p className="text-sm text-muted-foreground">{t.nearby.noPositionHint}</p>
          <ul aria-label={t.nearby.noPositionList} className="space-y-3">
            {places.map((place) => (
              <li key={place.id}>
                <PlaceCard place={place} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
