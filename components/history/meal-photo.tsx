"use client";

import { useState } from "react";
import { PhotoDialog, photoLabel, PhotoThumbnail } from "@/components/history/photo-view";
import { PhotoButtons } from "@/components/photos/photo-buttons";
import { ConfirmPhotoRemoval, UnsentPhoto, usePhotoUpload } from "@/components/photos/photo-upload";
import { Button } from "@/components/ui/button";
import { useCanWrite } from "@/lib/connectivity";
import { shortDate } from "@/lib/history";
import { useT } from "@/lib/i18n";
import { photoUrl, type MealPhoto as Photo } from "@/lib/photos";

type MealPhotoProps = { pickId: string; placeName: string; photo: Photo | null };

export function MealPhoto({ pickId, placeName, photo }: MealPhotoProps) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const write = useCanWrite();
  const { unsent, busy, preparing, choose, retry, forget, remove } = usePhotoUpload({
    path: `/api/picks/${pickId}/photo`,
    gone: t.history.alreadyRemoved,
    onChoose: () => show(false),
    onRemoveSettled: () => show(false),
  });

  function show(next: boolean) {
    setOpen(next);
    setConfirming(false);
  }

  const label = photo ? photoLabel(t, photo, placeName) : "";

  return (
    <div className="pt-1">
      {unsent ? (
        <UnsentPhoto photo={unsent} busy={busy} onRetry={retry} onDiscard={forget} />
      ) : photo ? (
        <>
          <PhotoThumbnail key={photo.id} src={photoUrl(photo.id)} label={label} onOpen={() => show(true)} />
          <PhotoDialog
            src={photoUrl(photo.id)}
            title={shortDate(photo.day)}
            description={t.photos.addedBy(photo.by.displayName)}
            label={label}
            open={open}
            onOpenChange={show}
          >
            {confirming ? (
              <ConfirmPhotoRemoval busy={busy} onCancel={() => setConfirming(false)} onConfirm={remove} />
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <PhotoButtons
                  placeName={placeName}
                  chooseText={t.photos.replace}
                  disabled={write.disabled}
                  className="h-11"
                  onFiles={([file]) => void choose(file)}
                />
                <Button variant="outline" className="h-11 pointer-coarse:col-span-2" disabled={write.disabled} onClick={() => setConfirming(true)}>
                  {t.photos.remove}
                </Button>
              </div>
            )}
          </PhotoDialog>
        </>
      ) : (
        <div className="flex flex-wrap gap-2">
          <PhotoButtons
            placeName={placeName}
            chooseText={preparing ? t.photos.preparing : undefined}
            disabled={write.disabled || preparing}
            size="sm"
            className="h-9"
            onFiles={([file]) => void choose(file)}
          />
        </div>
      )}
    </div>
  );
}
