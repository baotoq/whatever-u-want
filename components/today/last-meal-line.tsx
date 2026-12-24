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
import { refreshSnapshot } from "@/lib/snapshot";
import { pastDayName, type LastMeal, type NotGoneUndo } from "@/lib/today";

export function LastMealLine({ meal, today, disabled }: { meal: LastMeal; today: string; disabled: boolean }) {
  const [asking, setAsking] = useState(false);
  const queryClient = useQueryClient();

  const refresh = async () => {
    await Promise.all(["places", "place", "picks"].map((key) => queryClient.invalidateQueries({ queryKey: [key] })));
    void refreshSnapshot(true);
  };

  const undo = async (body: NotGoneUndo) => {
    try {
      await api<void>("/api/picks/undo-not-gone", { method: "POST", body });
      toast.success("Đã lấy lại bữa đó");
    } catch {
      toast.error("Không lấy lại được.");
    }
    await refresh();
  };

  const notGone = useMutation({
    mutationFn: () => api<NotGoneUndo>(`/api/picks/${meal.pickId}/not-gone`, { method: "POST" }),
    onSuccess: (body) => {
      toast.success("Đã bỏ bữa đó", {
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
    <section aria-label="Bữa gần nhất" className="space-y-1 text-sm text-muted-foreground">
      <div className="flex items-center gap-2">
        <p className="min-w-0 truncate">
          {pastDayName(meal.day, today)} ăn {meal.placeName}
        </p>
        <Button
          variant="ghost"
          size="sm"
          className="ml-auto h-9 shrink-0"
          disabled={disabled || notGone.isPending}
          onClick={() => (meal.hasPhoto ? setAsking(true) : notGone.mutate())}
        >
          Không đi
        </Button>
      </div>
      {meal.canRate && (
        <RatingFaces placeId={meal.placeId} pickId={meal.pickId} given={meal.ratings} disabled={disabled} />
      )}
      <Dialog open={asking} onOpenChange={setAsking}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Bỏ bữa này?</DialogTitle>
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
