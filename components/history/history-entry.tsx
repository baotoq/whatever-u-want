"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Trash2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import { MealPhoto } from "@/components/history/meal-photo";
import { Badge } from "@/components/ui/badge";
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
import type { HistoryEntry as Entry } from "@/lib/history";
import { useT } from "@/lib/i18n";
import { queryKeys } from "@/lib/query-keys";
import { placeHref } from "@/lib/places";
import { dayAndMonth, dayOf, timeInVietnam } from "@/lib/today";

export function HistoryEntry({ entry, isLastPick }: { entry: Entry; isLastPick: boolean }) {
  const t = useT();
  const { place } = entry;
  const href = !place.removed ? placeHref(place.id) : place.restorable ? "/removed" : null;

  return (
    <li className="flex items-start gap-3 rounded-3xl bg-card shadow-md ring-1 ring-foreground/5 p-4">
      <p className="w-12 shrink-0 pt-0.5 text-sm tabular-nums text-muted-foreground">
        {entry.agreedAt ? t.days.meals[entry.meal ?? "dinner"] : timeInVietnam(t, entry.at)}
      </p>
      <div className="min-w-0 flex-1 space-y-1">
        <p className="font-medium">
          {href ? (
            <Link href={href} className="underline-offset-4 hover:underline">
              {place.name}
            </Link>
          ) : (
            place.name
          )}
        </p>
        <div className="flex flex-wrap items-center gap-1 text-sm text-muted-foreground">
          {place.area && <span>{place.area} ·</span>}
          <span>
            {t.history.lockedBy(entry.by.displayName, entry.agreedAt && dayAndMonth(dayOf(entry.agreedAt)))}
          </span>
          {isLastPick && <Badge>{t.history.lastPick}</Badge>}
          {place.status === "blacklisted" && <Badge variant="destructive">{t.status.blacklisted}</Badge>}
          {place.removed && <Badge variant="outline">{t.history.placeRemoved}</Badge>}
        </div>
        <MealPhoto pickId={entry.id} placeName={place.name} photo={entry.photo} />
      </div>
      <DeletePick entry={entry} />
    </li>
  );
}

function DeletePick({ entry }: { entry: Entry }) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const queryClient = useQueryClient();
  const refresh = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: ["picks"] }),
      queryClient.invalidateQueries({ queryKey: ["places"] }),
      queryClient.invalidateQueries({ queryKey: queryKeys.place(entry.place.id) }),
    ]);
  const remove = useMutation({
    mutationFn: () => api<void>(`/api/picks/${entry.id}`, { method: "DELETE" }),
    onSuccess: () => {
      setOpen(false);
      toast.success(t.history.removed(entry.place.name));
      return refresh();
    },
    onError: (e) => {
      setOpen(false);
      toast.error(
        e instanceof ApiError && e.status === 404 ? t.history.alreadyRemoved : t.common.removeFailed,
      );
      return refresh();
    },
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <Button
        variant="ghost"
        size="icon"
        className="size-11 shrink-0 text-muted-foreground"
        aria-label={t.history.remove}
        onClick={() => setOpen(true)}
      >
        <Trash2 />
      </Button>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t.history.removeTitle}</DialogTitle>
          <DialogDescription>
            {t.history.removeHint(entry.place.name, entry.photo !== null)}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline" className="h-11">
              {t.common.cancel}
            </Button>
          </DialogClose>
          <Button variant="destructive" className="h-11" disabled={remove.isPending} onClick={() => remove.mutate()}>
            {t.history.removeConfirm}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
