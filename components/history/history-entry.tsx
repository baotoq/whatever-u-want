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
import { queryKeys } from "@/lib/query-keys";
import { placeHref } from "@/lib/places";
import { dayAndMonth, dayOf, mealNames } from "@/lib/today";

const timeFormat = new Intl.DateTimeFormat("vi-VN", { timeStyle: "short", timeZone: "Asia/Ho_Chi_Minh" });

export function HistoryEntry({ entry, isLastPick }: { entry: Entry; isLastPick: boolean }) {
  const { place } = entry;
  const href = !place.removed ? placeHref(place.id) : place.restorable ? "/removed" : null;

  return (
    <li className="flex items-start gap-3 rounded-3xl bg-card shadow-md ring-1 ring-foreground/5 p-4">
      <p className="w-12 shrink-0 pt-0.5 text-sm tabular-nums text-muted-foreground">
        {entry.agreedAt ? mealNames[entry.meal ?? "dinner"] : timeFormat.format(new Date(entry.at))}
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
            {entry.by.displayName} chốt{entry.agreedAt && ` từ ${dayAndMonth(dayOf(entry.agreedAt))}`}
          </span>
          {isLastPick && <Badge>Chốt cuối</Badge>}
          {place.status === "blacklisted" && <Badge variant="destructive">Đã chê</Badge>}
          {place.removed && <Badge variant="outline">Đã xóa</Badge>}
        </div>
        <MealPhoto entry={entry} />
      </div>
      <DeletePick entry={entry} />
    </li>
  );
}

function DeletePick({ entry }: { entry: Entry }) {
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
      toast.success(`Đã xoá lần chốt ${entry.place.name}`);
      return refresh();
    },
    onError: (e) => {
      setOpen(false);
      toast.error(
        e instanceof ApiError && e.status === 404 ? "Lần chốt này đã bị xoá rồi" : "Không xoá được, thử lại sau.",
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
        aria-label="Xóa lần chốt này"
        onClick={() => setOpen(true)}
      >
        <Trash2 />
      </Button>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Xóa lần chốt này?</DialogTitle>
          <DialogDescription>
            Lần chốt {entry.place.name} sẽ biến khỏi lịch sử và thống kê của cả hai.{" "}
            {entry.photo && "Ảnh của lần này cũng bị xoá. "}
            Xoá rồi không lấy lại được.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline" className="h-11">
              Thôi
            </Button>
          </DialogClose>
          <Button variant="destructive" className="h-11" disabled={remove.isPending} onClick={() => remove.mutate()}>
            Xóa lần chốt
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
