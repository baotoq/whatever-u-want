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
import type { HistoryEntry } from "@/lib/history";
import {
  dropUnsentPhoto,
  keepUnsentPhoto,
  sendPhoto,
  shrinkPhoto,
  unsentPhoto,
  type ShrunkPhoto,
} from "@/lib/photos";

const finalFailures: Record<number, string> = {
  404: "Lần chốt này đã bị xoá rồi",
  413: "Ảnh này nặng quá, chọn ảnh khác nhé",
  422: "Máy này không đọc được ảnh đó, chọn ảnh khác nhé",
  507: "Hết chỗ chứa ảnh rồi, xoá bớt ảnh cũ nhé",
};

export function MealPhoto({ entry }: { entry: HistoryEntry }) {
  const { id: pickId, photo, place } = entry;
  const input = useRef<HTMLInputElement>(null);
  const [unsent, setUnsent] = useState<ShrunkPhoto | undefined>(() => unsentPhoto(pickId));
  const [preparing, setPreparing] = useState(false);
  const [open, setOpen] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const write = useCanWrite();
  const queryClient = useQueryClient();
  const mutationKey = ["photo", pickId];
  const busy = useIsMutating({ mutationKey }) > 0;
  const refresh = () => queryClient.invalidateQueries({ queryKey: ["picks"] });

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
      const message = e instanceof ApiError ? finalFailures[e.status] : undefined;
      if (!message) return;
      toast.error(message);
      forget();
      if ((e as ApiError).status === 404) void refresh();
    },
  });

  const remove = useMutation({
    mutationKey,
    mutationFn: () => api<void>(`/api/picks/${pickId}/photo`, { method: "DELETE" }),
    onSuccess: () => toast.success("Đã xoá ảnh"),
    onError: (e) => {
      if (!(e instanceof ApiError && e.status === 404)) toast.error("Không xoá được, thử lại sau.");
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
      toast.error(finalFailures[422]);
    } finally {
      setPreparing(false);
    }
  }

  const label = photo ? photoLabel(photo, place.name) : "";

  return (
    <div className="pt-1">
      <input
        ref={input}
        type="file"
        accept="image/*"
        className="hidden"
        aria-label={`Chọn ảnh cho ${place.name}`}
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          void choose(file);
        }}
      />
      {unsent ? (
        <div className="flex items-center gap-3">
          <Image unoptimized src={unsent.preview} alt="Ảnh vừa chọn" width={96} height={96} className="size-24 rounded-2xl object-cover opacity-60" />
          {busy ? (
            <p role="status" className="text-sm text-muted-foreground">
              Đang gửi ảnh…
            </p>
          ) : (
            <div className="space-y-2">
              <p role="alert" className="text-sm text-destructive">
                Gửi không được.
              </p>
              <div className="flex gap-2">
                <Button size="sm" variant="outline" disabled={write.disabled} onClick={() => send.mutate(unsent)}>
                  Thử lại
                </Button>
                <Button size="sm" variant="ghost" onClick={forget}>
                  Bỏ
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
                <p>Xoá ảnh này? Xoá rồi không lấy lại được.</p>
                <div className="grid grid-cols-2 gap-2">
                  <Button variant="outline" className="h-11" onClick={() => setConfirming(false)}>
                    Thôi
                  </Button>
                  <Button variant="destructive" className="h-11" disabled={busy || write.disabled} onClick={() => remove.mutate()}>
                    Xoá luôn
                  </Button>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <Button variant="outline" className="h-11" disabled={write.disabled} onClick={() => input.current?.click()}>
                  Đổi ảnh
                </Button>
                <Button variant="outline" className="h-11" disabled={write.disabled} onClick={() => setConfirming(true)}>
                  Xoá ảnh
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
          {preparing ? "Đang chuẩn bị ảnh…" : "Thêm ảnh"}
        </Button>
      )}
    </div>
  );
}
