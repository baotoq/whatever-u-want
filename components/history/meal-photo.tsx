"use client";

import { Camera } from "lucide-react";
import { useState } from "react";
import { PhotoDialog, photoLabel, PhotoThumbnail } from "@/components/history/photo-view";
import { ConfirmPhotoRemoval, PhotoInput, UnsentPhoto, usePhotoUpload } from "@/components/photos/photo-upload";
import { Button } from "@/components/ui/button";
import { useCanWrite } from "@/lib/connectivity";
import { useT } from "@/lib/i18n";
import type { MealPhoto as Photo } from "@/lib/photos";

type MealPhotoProps = { pickId: string; placeName: string; photo: Photo | null };

export function MealPhoto({ pickId, placeName, photo }: MealPhotoProps) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const write = useCanWrite();
  const { input, unsent, busy, preparing, choose, pick, retry, forget, remove } = usePhotoUpload({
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
      <PhotoInput inputRef={input} label={t.photos.choose(placeName)} onChoose={choose} />
      {unsent ? (
        <UnsentPhoto photo={unsent} busy={busy} onRetry={retry} onDiscard={forget} />
      ) : photo ? (
        <>
          <PhotoThumbnail key={photo.id} photo={photo} label={label} onOpen={() => show(true)} />
          <PhotoDialog photo={photo} label={label} open={open} onOpenChange={show}>
            {confirming ? (
              <ConfirmPhotoRemoval busy={busy} onCancel={() => setConfirming(false)} onConfirm={remove} />
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <Button variant="outline" className="h-11" disabled={write.disabled} onClick={pick}>
                  {t.photos.replace}
                </Button>
                <Button variant="outline" className="h-11" disabled={write.disabled} onClick={() => setConfirming(true)}>
                  {t.photos.remove}
                </Button>
              </div>
            )}
          </PhotoDialog>
        </>
      ) : (
        <Button size="sm" variant="outline" className="h-9" disabled={write.disabled || preparing} onClick={pick}>
          <Camera />
          {preparing ? t.photos.preparing : t.photos.add}
        </Button>
      )}
    </div>
  );
}
