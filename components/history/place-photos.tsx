"use client";

import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { PhotoDialog, photoLabel, PhotoThumbnail } from "@/components/history/photo-view";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";
import { useOnline } from "@/lib/connectivity";
import { shortDate } from "@/lib/history";
import { useT } from "@/lib/i18n";
import { photoUrl, type MealPhoto } from "@/lib/photos";
import { queryKeys } from "@/lib/query-keys";

const firstPhotos = 12;

export function PlacePhotos({ placeId, placeName }: { placeId: string; placeName: string }) {
  const t = useT();
  const online = useOnline();
  const [all, setAll] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  const photos = useQuery({
    queryKey: queryKeys.placePhotos(placeId),
    queryFn: () => api<{ items: MealPhoto[] }>(`/api/places/${placeId}/photos`),
    enabled: online,
    select: (data) => data.items,
  });
  const items = photos.data ?? [];
  if (items.length === 0) return null;

  return (
    <section className="space-y-2">
      <h2 className="text-sm text-muted-foreground">{t.photos.ofPlace}</h2>
      <ul className="flex flex-wrap gap-2">
        {(all ? items : items.slice(0, firstPhotos)).map((photo) => {
          const label = photoLabel(t, photo, placeName);
          return (
            <li key={photo.id} className="space-y-1 text-center text-xs text-muted-foreground">
              <PhotoThumbnail src={photoUrl(photo.id)} label={label} onOpen={() => setOpenId(photo.id)} />
              {shortDate(photo.day)}
              <PhotoDialog
                src={photoUrl(photo.id)}
                title={shortDate(photo.day)}
                description={t.photos.addedBy(photo.by.displayName)}
                label={label}
                open={openId === photo.id}
                onOpenChange={(open) => setOpenId(open ? photo.id : null)}
              />
            </li>
          );
        })}
      </ul>
      {!all && items.length > firstPhotos && (
        <Button variant="outline" size="sm" onClick={() => setAll(true)}>
          {t.photos.showAll(items.length)}
        </Button>
      )}
    </section>
  );
}
