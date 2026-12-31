"use client";

import { Camera } from "lucide-react";
import { useState } from "react";
import { ConfirmPhotoRemoval, PhotoInput, UnsentPhoto, usePhotoUpload } from "@/components/photos/photo-upload";
import { PlacePicture } from "@/components/places/place-picture";
import { Button } from "@/components/ui/button";
import { useCanWrite } from "@/lib/connectivity";
import { useT } from "@/lib/i18n";
import { kindOf } from "@/lib/kinds";
import type { Place } from "@/lib/places";

export function PlacePhotoField({ place }: { place: Place }) {
  const t = useT(kindOf(place));
  const [confirming, setConfirming] = useState(false);
  const write = useCanWrite();
  const { input, unsent, busy, preparing, choose, pick, retry, forget, remove } = usePhotoUpload({
    path: `/api/places/${place.id}/picture`,
    gone: t.form.removed,
    onChoose: () => setConfirming(false),
    onRemoveSettled: () => setConfirming(false),
  });
  const own = place.ownPicture != null;
  const hint = own
    ? t.photos.placeOwn
    : place.picture?.startsWith("/api/photos/")
      ? t.photos.placeFromMeal
      : place.picture
        ? t.photos.placeFromTikTok
        : t.photos.placeNone;

  return (
    <section aria-labelledby="place-photo-title" className="space-y-2">
      <h2 id="place-photo-title" className="text-sm leading-none font-medium">
        {t.photos.placeTitle}
      </h2>
      <PhotoInput inputRef={input} label={t.photos.choose(place.name)} onChoose={choose} />
      {unsent ? (
        <UnsentPhoto photo={unsent} busy={busy} onRetry={retry} onDiscard={forget} />
      ) : confirming ? (
        <ConfirmPhotoRemoval busy={busy} onCancel={() => setConfirming(false)} onConfirm={remove} />
      ) : (
        <div className="flex items-center gap-3">
          <PlacePicture key={place.picture} picture={place.picture} className="size-24" />
          <div className="space-y-2">
            <p className="text-sm text-muted-foreground">{hint}</p>
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" className="h-11" disabled={write.disabled || preparing} onClick={pick}>
                <Camera />
                {preparing ? t.photos.preparing : own ? t.photos.replace : t.photos.add}
              </Button>
              {own && (
                <Button variant="outline" className="h-11" disabled={write.disabled} onClick={() => setConfirming(true)}>
                  {t.photos.remove}
                </Button>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
