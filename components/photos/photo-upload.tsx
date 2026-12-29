"use client";

import { useIsMutating, useMutation, useQueryClient } from "@tanstack/react-query";
import Image from "next/image";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { api, ApiError } from "@/lib/api";
import { useCanWrite } from "@/lib/connectivity";
import { useT } from "@/lib/i18n";
import type { Messages } from "@/lib/messages";
import { dropUnsentPhoto, keepUnsentPhoto, sendPhoto, shrinkPhoto, unsentPhoto, type ShrunkPhoto } from "@/lib/photos";
import { refreshSnapshot } from "@/lib/snapshot";

const finalFailures = (t: Messages, gone: string): Record<number, string> => ({
  404: gone,
  413: t.photos.tooBig,
  422: t.photos.unreadable,
  507: t.photos.full,
});

type Options = { path: string; gone: string; onChoose?: () => void; onRemoveSettled?: () => void };

export function usePhotoUpload({ path, gone, onChoose, onRemoveSettled }: Options) {
  const t = useT();
  const input = useRef<HTMLInputElement>(null);
  const [unsent, setUnsent] = useState<ShrunkPhoto | undefined>(() => unsentPhoto(path));
  const [preparing, setPreparing] = useState(false);
  const queryClient = useQueryClient();
  const mutationKey = ["photo", path];
  const busy = useIsMutating({ mutationKey }) > 0;
  const refresh = async () => {
    await Promise.all(["picks", "places", "place"].map((key) => queryClient.invalidateQueries({ queryKey: [key] })));
    void refreshSnapshot(true);
  };

  function forget() {
    dropUnsentPhoto(path);
    setUnsent(undefined);
  }

  const send = useMutation({
    mutationKey,
    mutationFn: (chosen: ShrunkPhoto) => sendPhoto(path, chosen),
    onSuccess: async () => {
      await refresh();
      forget();
    },
    onError: (e) => {
      const message = e instanceof ApiError ? finalFailures(t, gone)[e.status] : undefined;
      if (!message) return;
      toast.error(message);
      forget();
      if ((e as ApiError).status === 404) void refresh();
    },
  });

  const remove = useMutation({
    mutationKey,
    mutationFn: () => api<void>(path, { method: "DELETE" }),
    onSuccess: () => toast.success(t.photos.removed),
    onError: (e) => {
      if (!(e instanceof ApiError && e.status === 404)) toast.error(t.common.removeFailed);
    },
    onSettled: () => {
      onRemoveSettled?.();
      return refresh();
    },
  });

  async function choose(file: File | undefined) {
    if (!file) return;
    onChoose?.();
    setPreparing(true);
    try {
      const chosen = await shrinkPhoto(file);
      keepUnsentPhoto(path, chosen);
      setUnsent(chosen);
      send.mutate(chosen);
    } catch {
      toast.error(t.photos.unreadable);
    } finally {
      setPreparing(false);
    }
  }

  return {
    input,
    unsent,
    preparing,
    busy,
    choose,
    forget,
    pick: () => input.current?.click(),
    retry: () => unsent && send.mutate(unsent),
    remove: () => remove.mutate(),
  };
}

export type PhotoUpload = ReturnType<typeof usePhotoUpload>;

type PhotoInputProps = { inputRef: PhotoUpload["input"]; label: string; onChoose: PhotoUpload["choose"] };

export function PhotoInput({ inputRef, label, onChoose }: PhotoInputProps) {
  return (
    <input
      ref={inputRef}
      type="file"
      accept="image/*"
      className="hidden"
      aria-label={label}
      onChange={(e) => {
        const file = e.target.files?.[0];
        e.target.value = "";
        void onChoose(file);
      }}
    />
  );
}

type UnsentPhotoProps = { photo: ShrunkPhoto; busy: boolean; onRetry: () => void; onDiscard: () => void };

export function UnsentPhoto({ photo, busy, onRetry, onDiscard }: UnsentPhotoProps) {
  const t = useT();
  const write = useCanWrite();
  return (
    <div className="flex items-center gap-3">
      <Image unoptimized src={photo.preview} alt={t.photos.chosen} width={96} height={96} className="size-24 rounded-2xl object-cover opacity-60" />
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
            <Button size="sm" variant="outline" disabled={write.disabled} onClick={onRetry}>
              {t.common.retry}
            </Button>
            <Button size="sm" variant="ghost" onClick={onDiscard}>
              {t.photos.discard}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

type ConfirmRemovalProps = { busy: boolean; onCancel: () => void; onConfirm: () => void };

export function ConfirmPhotoRemoval({ busy, onCancel, onConfirm }: ConfirmRemovalProps) {
  const t = useT();
  const write = useCanWrite();
  return (
    <div className="space-y-2">
      <p>{t.photos.removeTitle}</p>
      <div className="grid grid-cols-2 gap-2">
        <Button variant="outline" className="h-11" onClick={onCancel}>
          {t.common.cancel}
        </Button>
        <Button variant="destructive" className="h-11" disabled={busy || write.disabled} onClick={onConfirm}>
          {t.photos.removeConfirm}
        </Button>
      </div>
    </div>
  );
}
