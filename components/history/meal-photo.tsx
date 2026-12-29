"use client";

import { useIsMutating, useMutation, useQueryClient } from "@tanstack/react-query";
import { Camera } from "lucide-react";
import Image from "next/image";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { PhotoDialog, photoLabel, PhotoThumbnail } from "@/components/history/photo-view";
import { Button } from "@/components/ui/button";
import { api, ApiError } from "@/lib/api";
import { useCanWrite } from "@/lib/connectivity";
import { useT } from "@/lib/i18n";
import type { Messages } from "@/lib/messages";
import {
  dropUnsentPhoto,
  keepUnsentPhoto,
  sendPhoto,
  shrinkPhoto,
  unsentPhoto,
  type MealPhoto as Photo,
  type ShrunkPhoto,
} from "@/lib/photos";
import { refreshSnapshot } from "@/lib/snapshot";

const finalFailures = (t: Messages): Record<number, string> => ({
  404: t.history.alreadyRemoved,
  413: t.photos.tooBig,
  422: t.photos.unreadable,
  507: t.photos.full,
});

type MealPhotoProps = { pickId: string; placeName: string; photo: Photo | null };

export function MealPhoto({ pickId, placeName, photo }: MealPhotoProps) {
  const t = useT();
  const input = useRef<HTMLInputElement>(null);
  const [unsent, setUnsent] = useState<ShrunkPhoto | undefined>(() => unsentPhoto(pickId));
  const [preparing, setPreparing] = useState(false);
  const [open, setOpen] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const write = useCanWrite();
  const queryClient = useQueryClient();
  const mutationKey = ["photo", pickId];
  const busy = useIsMutating({ mutationKey }) > 0;
  const refresh = async () => {
    await Promise.all(["picks", "places", "place"].map((key) => queryClient.invalidateQueries({ queryKey: [key] })));
    void refreshSnapshot(true);
  };

  function forget() {
    dropUnsentPhoto(pickId);
    setUnsent(undefined);
  }

  const send = useMutation({
    mutationKey,
    mutationFn: (chosen: ShrunkPhoto) => sendPhoto(pickId, chosen),
    onSuccess: async () => {
      await refresh();
      forget();
    },
    onError: (e) => {
      const message = e instanceof ApiError ? finalFailures(t)[e.status] : undefined;
      if (!message) return;
      toast.error(message);
      forget();
      if ((e as ApiError).status === 404) void refresh();
    },
  });

  const remove = useMutation({
    mutationKey,
    mutationFn: () => api<void>(`/api/picks/${pickId}/photo`, { method: "DELETE" }),
    onSuccess: () => toast.success(t.photos.removed),
    onError: (e) => {
      if (!(e instanceof ApiError && e.status === 404)) toast.error(t.common.removeFailed);
    },
    onSettled: () => {
      show(false);
      return refresh();
    },
  });

  function show(next: boolean) {
    setOpen(next);
    setConfirming(false);
  }

  async function choose(file: File | undefined) {
    if (!file) return;
    show(false);
    setPreparing(true);
    try {
      const chosen = await shrinkPhoto(file);
      keepUnsentPhoto(pickId, chosen);
      setUnsent(chosen);
      send.mutate(chosen);
    } catch {
      toast.error(t.photos.unreadable);
    } finally {
      setPreparing(false);
    }
  }

  const label = photo ? photoLabel(t, photo, placeName) : "";

  return (
    <div className="pt-1">
      <input
        ref={input}
        type="file"
        accept="image/*"
        className="hidden"
        aria-label={t.photos.choose(placeName)}
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          void choose(file);
        }}
      />
      {unsent ? (
        <div className="flex items-center gap-3">
          <Image unoptimized src={unsent.preview} alt={t.photos.chosen} width={96} height={96} className="size-24 rounded-2xl object-cover opacity-60" />
          {busy ? (
            <p role="status" className="text-sm text-muted-foreground">
              {t.photos.sending}
            </p>
          ) : (
            <div className="space-y-2">
              <p role="alert" className="text-sm text-destructive">
                {t.photos.sendFailed}
              </p>
              <div className="flex gap-2">
                <Button size="sm" variant="outline" disabled={write.disabled} onClick={() => send.mutate(unsent)}>
                  {t.common.retry}
                </Button>
                <Button size="sm" variant="ghost" onClick={forget}>
                  {t.photos.discard}
                </Button>
              </div>
            </div>
          )}
        </div>
      ) : photo ? (
        <>
          <PhotoThumbnail key={photo.id} photo={photo} label={label} onOpen={() => show(true)} />
          <PhotoDialog photo={photo} label={label} open={open} onOpenChange={show}>
            {confirming ? (
              <div className="space-y-2">
                <p>{t.photos.removeTitle}</p>
                <div className="grid grid-cols-2 gap-2">
                  <Button variant="outline" className="h-11" onClick={() => setConfirming(false)}>
                    {t.common.cancel}
                  </Button>
                  <Button variant="destructive" className="h-11" disabled={busy || write.disabled} onClick={() => remove.mutate()}>
                    {t.photos.removeConfirm}
                  </Button>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <Button variant="outline" className="h-11" disabled={write.disabled} onClick={() => input.current?.click()}>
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
        <Button
          size="sm"
          variant="outline"
          className="h-9"
          disabled={write.disabled || preparing}
          onClick={() => input.current?.click()}
        >
          <Camera />
          {preparing ? t.photos.preparing : t.photos.add}
        </Button>
      )}
    </div>
  );
}
