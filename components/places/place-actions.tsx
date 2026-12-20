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
import type { Place } from "@/lib/places";
import { queryKeys } from "@/lib/query-keys";

const maxReasonLength = 500;

export function usePlaceAction(place: Place) {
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
          ? "Quán vừa được đổi ở chỗ khác, tải lại rồi thử nhé."
          : e instanceof ApiError && e.status === 404
            ? "Quán này không còn nữa."
            : "Có lỗi xảy ra, thử lại sau.";
      toast.error(message);
      return queryClient.invalidateQueries({ queryKey: queryKeys.place(place.id) });
    },
  });
}

export function BlacklistDialog({ place, onBlacklisted }: { place: Place; onBlacklisted?: (place: Place) => void }) {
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
        Chê
      </Button>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Chê {place.name}?</DialogTitle>
          <DialogDescription>Quán sẽ bị ẩn khỏi danh sách. Bỏ chê lúc nào cũng được.</DialogDescription>
        </DialogHeader>
        <div className="space-y-2">
          <Label htmlFor="blacklist-reason">Lý do (không bắt buộc)</Label>
          <Textarea
            id="blacklist-reason"
            rows={3}
            maxLength={maxReasonLength}
            className="text-base"
            placeholder="vd: nước dùng nhạt"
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
              Thôi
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
            Chê luôn
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
