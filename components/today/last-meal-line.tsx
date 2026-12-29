"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { MealPhoto } from "@/components/history/meal-photo";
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
import { useT } from "@/lib/i18n";
import { refreshSnapshot } from "@/lib/snapshot";
import { pastDayName, type LastMeal, type NotGoneUndo } from "@/lib/today";

export function LastMealLine({ meal, today, disabled }: { meal: LastMeal; today: string; disabled: boolean }) {
  const t = useT();
  const [asking, setAsking] = useState(false);
  const queryClient = useQueryClient();

  const refresh = async () => {
    await Promise.all(["places", "place", "picks"].map((key) => queryClient.invalidateQueries({ queryKey: [key] })));
    void refreshSnapshot(true);
  };

  const undo = async (body: NotGoneUndo) => {
    try {
      await api<void>("/api/picks/undo-not-gone", { method: "POST", body });
      toast.success(t.today.mealBack);
    } catch {
      toast.error(t.today.mealBackFailed);
    }
    await refresh();
  };

  const notGone = useMutation({
    mutationFn: () => api<NotGoneUndo>(`/api/picks/${meal.pickId}/not-gone`, { method: "POST" }),
    onSuccess: (body) => {
      toast.success(t.today.notGoneDone, {
        duration: 8000,
        action: { label: t.common.undo, onClick: () => void undo(body) },
      });
      return refresh();
    },
    onError: (e) => {
      if (!(e instanceof ApiError && e.status === 404)) toast.error(t.today.notGoneFailed);
      return refresh();
    },
    onSettled: () => setAsking(false),
  });

  return (
    <section aria-label={t.today.lastMeal} className="space-y-1 text-sm text-muted-foreground">
      <div className="flex items-center gap-2">
        <p className="min-w-0 wrap-break-word">
          {t.today.eatingAt(pastDayName(t, meal.day, today), meal.placeName)}
        </p>
        <Button
          variant="ghost"
          size="sm"
          className="ml-auto h-9 shrink-0"
          disabled={disabled || notGone.isPending}
          onClick={() => (meal.hasPhoto ? setAsking(true) : notGone.mutate())}
        >
          {t.today.notGone}
        </Button>
      </div>
      {meal.canRate && (
        <RatingFaces placeId={meal.placeId} pickId={meal.pickId} given={meal.ratings} disabled={disabled} />
      )}
      <MealPhoto pickId={meal.pickId} placeName={meal.placeName} photo={meal.photo ?? null} />
      <Dialog open={asking} onOpenChange={setAsking}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t.today.notGoneTitle}</DialogTitle>
            <DialogDescription>{t.today.notGoneHint}</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="outline" className="h-11">
                {t.common.cancel}
              </Button>
            </DialogClose>
            <Button variant="destructive" className="h-11" disabled={notGone.isPending} onClick={() => notGone.mutate()}>
              {t.today.notGoneConfirm}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
}
