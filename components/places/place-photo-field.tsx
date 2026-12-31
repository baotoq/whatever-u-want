"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import Image from "next/image";
import { useState } from "react";
import { toast } from "sonner";
import { PhotoButtons } from "@/components/photos/photo-buttons";
import { ConfirmPhotoRemoval } from "@/components/photos/photo-upload";
import { PictureGallery } from "@/components/places/picture-gallery";
import { PlacePicture } from "@/components/places/place-picture";
import { Button } from "@/components/ui/button";
import { api, ApiError } from "@/lib/api";
import { useCanWrite } from "@/lib/connectivity";
import { useT } from "@/lib/i18n";
import { kindOf } from "@/lib/kinds";
import {
  addPictures,
  dropUnsentPictures,
  maxPictures,
  refreshPlaces,
  sendUnsentPictures,
  useUploads,
  type UploadProblem,
} from "@/lib/place-pictures";
import type { Place } from "@/lib/places";

export function PlacePhotoField({ place }: { place: Place }) {
  const t = useT(kindOf(place));
  const write = useCanWrite();
  const queryClient = useQueryClient();
  const { unsent, preparing, sending, failed } = useUploads(place.id);
  const own = place.ownPictures ?? [];
  const room = maxPictures - own.length - unsent.length - preparing;
  const hint =
    own.length > 0
      ? t.photos.placeOwn
      : place.picture?.startsWith("/api/photos/")
        ? t.photos.placeFromMeal
        : place.picture
          ? t.photos.placeFromTikTok
          : t.photos.placeNone;

  const report = (problem: UploadProblem) => {
    const messages: Record<UploadProblem, string> = {
      gone: t.form.removed,
      tooMany: t.photos.tooMany(maxPictures),
      tooBig: t.photos.tooBig,
      unreadable: t.photos.unreadable,
      full: t.photos.full,
    };
    toast.error(messages[problem]);
  };

  function choose(files: File[]) {
    if (files.length > room) report("tooMany");
    void addPictures(place.id, files.slice(0, Math.max(0, room)), queryClient, report);
  }

  return (
    <section aria-labelledby="place-photo-title" className="space-y-3">
      <div className="space-y-2">
        <h2 id="place-photo-title" className="text-sm leading-none font-medium">
          {t.photos.placeTitle}
        </h2>
        <p className="text-sm text-muted-foreground">{hint}</p>
      </div>
      {own.length === 0 && unsent.length === 0 && (
        <PlacePicture key={place.picture} picture={place.picture} className="size-24" />
      )}
      {own.length + unsent.length > 0 && (
        <PictureGallery
          pictures={own}
          placeName={place.name}
          className="flex-wrap"
          actions={(picture, close) => (
            <PictureActions placeId={place.id} picture={picture} isCover={picture === own[0]} onDone={close} />
          )}
        >
          {unsent.map((photo) => (
            <li key={photo.key} className="shrink-0">
              <Image
                unoptimized
                src={photo.preview}
                alt={t.photos.chosen}
                width={96}
                height={96}
                className="size-24 rounded-2xl object-cover opacity-60"
              />
            </li>
          ))}
        </PictureGallery>
      )}
      {failed ? (
        <div className="space-y-2">
          <p role="alert" className="text-sm text-destructive">
            {t.photos.picturesFailed(unsent.length)}
          </p>
          <div className="flex gap-2">
            <Button
              size="sm"
              variant="outline"
              disabled={write.disabled}
              onClick={() => void sendUnsentPictures(place.id, queryClient, report)}
            >
              {t.common.retry}
            </Button>
            <Button size="sm" variant="ghost" onClick={() => dropUnsentPictures(place.id)}>
              {t.photos.discard}
            </Button>
          </div>
        </div>
      ) : (
        (sending || preparing > 0) && (
          <p role="status" className="text-sm text-muted-foreground">
            {t.photos.picturesSending(Math.max(1, unsent.length + preparing))}
          </p>
        )
      )}
      <div className="flex flex-wrap gap-2">
        <PhotoButtons placeName={place.name} multiple disabled={write.disabled || room <= 0} className="h-11" onFiles={choose} />
      </div>
      {room <= 0 && <p className="text-sm text-muted-foreground">{t.photos.tooMany(maxPictures)}</p>}
    </section>
  );
}

type PictureActionsProps = { placeId: string; picture: string; isCover: boolean; onDone: () => void };

function PictureActions({ placeId, picture, isCover, onDone }: PictureActionsProps) {
  const t = useT();
  const [confirming, setConfirming] = useState(false);
  const write = useCanWrite();
  const queryClient = useQueryClient();
  const path = `/api/places/${placeId}/pictures/${picture.split("/").pop()}`;

  const change = useMutation({
    mutationFn: (what: "cover" | "remove") =>
      what === "cover" ? api<void>(`${path}/cover`, { method: "PUT" }) : api<void>(path, { method: "DELETE" }),
    onSuccess: (_, what) => {
      toast.success(what === "cover" ? t.photos.coverSet : t.photos.removed);
    },
    onError: (e, what) => {
      if (e instanceof ApiError && e.status === 404) toast.error(t.photos.pictureGone);
      else toast.error(what === "cover" ? t.common.somethingWrong : t.common.removeFailed);
    },
    onSettled: () => {
      onDone();
      return refreshPlaces(queryClient);
    },
  });

  if (confirming) {
    return (
      <ConfirmPhotoRemoval busy={change.isPending} onCancel={() => setConfirming(false)} onConfirm={() => change.mutate("remove")} />
    );
  }
  return (
    <div className="grid grid-cols-2 gap-2">
      <Button
        variant="outline"
        className="h-11"
        disabled={isCover || change.isPending || write.disabled}
        onClick={() => change.mutate("cover")}
      >
        {isCover ? t.photos.isCover : t.photos.makeCover}
      </Button>
      <Button variant="outline" className="h-11" disabled={change.isPending || write.disabled} onClick={() => setConfirming(true)}>
        {t.photos.remove}
      </Button>
    </div>
  );
}
