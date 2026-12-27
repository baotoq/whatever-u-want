"use client";

import { FindOldPlaces } from "@/components/nearby/find-old-places";
import { PlaceCard } from "@/components/places/place-card";
import { useT } from "@/lib/i18n";
import type { Place } from "@/lib/places";

export function PlacesWithoutPosition({ places, title }: { places: Place[]; title: string }) {
  const t = useT();
  return (
    <>
      <FindOldPlaces places={places} />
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
