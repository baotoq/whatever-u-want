"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Ban } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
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
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { api, ApiError } from "@/lib/api";
import { useCanWrite } from "@/lib/connectivity";
import { useT } from "@/lib/i18n";
import { kindOf } from "@/lib/kinds";
import type { Place } from "@/lib/places";
import { queryKeys } from "@/lib/query-keys";

const maxReasonLength = 500;

export function usePlaceAction(place: Place) {
  const t = useT(kindOf(place));
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (fn: () => Promise<Place | undefined>) => fn(),
    onSuccess: (updated) => {
      if (updated) {
        queryClient.setQueryData(queryKeys.place(place.id), updated);
      } else {
        void queryClient.invalidateQueries({ queryKey: queryKeys.place(place.id) });
      }
      return queryClient.invalidateQueries({ queryKey: ["places"] });
    },
    onError: (e) => {
      const message =
        e instanceof ApiError && e.status === 409
          ? t.place.changedElsewhere
          : e instanceof ApiError && e.status === 404
            ? t.place.gone
            : t.common.somethingWrong;
      toast.error(message);
      return queryClient.invalidateQueries({ queryKey: queryKeys.place(place.id) });
    },
  });
}

export function BlacklistDialog({ place, onBlacklisted }: { place: Place; onBlacklisted?: (place: Place) => void }) {
  const t = useT(kindOf(place));
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const action = usePlaceAction(place);
  const write = useCanWrite();

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (next) setReason("");
        setOpen(next);
      }}
    >
      <Button variant="destructive" className="h-11" disabled={write.disabled} onClick={() => setOpen(true)}>
        <Ban />
        {t.place.blacklist}
      </Button>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t.place.blacklistTitle(place.name)}</DialogTitle>
          <DialogDescription>{t.place.blacklistHint}</DialogDescription>
        </DialogHeader>
        <div className="space-y-2">
          <Label htmlFor="blacklist-reason">{t.place.blacklistReason}</Label>
          <Textarea
            id="blacklist-reason"
            rows={3}
            maxLength={maxReasonLength}
            className="text-base"
            placeholder={t.place.blacklistExample}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />
          <p className="text-right text-xs text-muted-foreground">
            {reason.length}/{maxReasonLength}
          </p>
        </div>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline" className="h-11">
              {t.common.cancel}
            </Button>
          </DialogClose>
          <Button
            variant="destructive"
            className="h-11"
            disabled={action.isPending}
            onClick={() =>
              action.mutate(
                () => api<Place>(`/api/places/${place.id}/blacklist`, { method: "POST", body: { reason } }),
                {
                  onSuccess: (updated) => {
                    setOpen(false);
                    if (updated) onBlacklisted?.(updated);
                  },
                },
              )
            }
          >
            {t.place.blacklistConfirm}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
