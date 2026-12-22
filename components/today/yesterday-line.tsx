"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { RatingFaces } from "@/components/ratings/faces";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { api, ApiError } from "@/lib/api";
import { useCanWrite } from "@/lib/connectivity";
import { refreshSnapshot } from "@/lib/snapshot";
import type { NotGoneUndo, Today } from "@/lib/today";

export function YesterdayLine({ yesterday }: { yesterday: NonNullable<Today["yesterday"]> }) {
  const [asking, setAsking] = useState(false);
  const queryClient = useQueryClient();
  const write = useCanWrite();

  const refresh = async () => {
    await Promise.all(["places", "place", "picks"].map((key) => queryClient.invalidateQueries({ queryKey: [key] })));
    void refreshSnapshot(true);
  };

  const undo = async (body: NotGoneUndo) => {
    try {
      await api<void>("/api/picks/undo-not-gone", { method: "POST", body });
      toast.success("Đã lấy lại lần chốt hôm qua");
    } catch {
      toast.error("Không lấy lại được.");
    }
    await refresh();
  };

  const notGone = useMutation({
    mutationFn: () => api<NotGoneUndo>(`/api/picks/${yesterday.pickId}/not-gone`, { method: "POST" }),
    onSuccess: (body) => {
      toast.success("Đã bỏ lần chốt hôm qua", {
        duration: 8000,
        action: { label: "Hoàn tác", onClick: () => void undo(body) },
      });
      return refresh();
    },
    onError: (e) => {
      if (!(e instanceof ApiError && e.status === 404)) toast.error("Không bỏ được, thử lại sau.");
      return refresh();
    },
    onSettled: () => setAsking(false),
  });

  return (
    <section aria-label="Hôm qua" className="space-y-1 text-sm text-muted-foreground">
      <div className="flex items-center gap-2">
        <p className="min-w-0 truncate">Hôm qua ăn {yesterday.placeName}</p>
        <Button
          variant="ghost"
          size="sm"
          className="ml-auto h-9 shrink-0"
          disabled={write.disabled || notGone.isPending}
          onClick={() => (yesterday.hasPhoto ? setAsking(true) : notGone.mutate())}
        >
          Không đi
        </Button>
      </div>
      {yesterday.canRate && (
        <RatingFaces placeId={yesterday.placeId} pickId={yesterday.pickId} given={yesterday.ratings} />
      )}
      <Dialog open={asking} onOpenChange={setAsking}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Bỏ lần chốt hôm qua?</DialogTitle>
            <DialogDescription>Ảnh của lần này cũng bị xoá, không lấy lại được.</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="outline" className="h-11">
                Thôi
              </Button>
            </DialogClose>
            <Button variant="destructive" className="h-11" disabled={notGone.isPending} onClick={() => notGone.mutate()}>
              Bỏ luôn
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
}
