"use client";

import { toast } from "sonner";
import { usePlaceAction } from "@/components/places/place-actions";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";
import { useCanWrite } from "@/lib/connectivity";
import type { Place } from "@/lib/places";

const fieldNames = { tags: "tag", area: "khu vực" } as const;

export function AutoFilledLine({ place }: { place: Place }) {
  const filled = place.autoFilled ?? [];
  if (filled.length === 0) return null;
  return (
    <p className="text-xs text-muted-foreground">
      App tự điền {filled.map((f) => fieldNames[f]).join(" và ")}. Sai thì bấm Sửa, app không điền lại nữa.
    </p>
  );
}

export function TurnedDownNote({ place }: { place: Place }) {
  const action = usePlaceAction(place);
  const write = useCanWrite();
  if (!place.turnedDownOften) return null;
  return (
    <div className="space-y-2 rounded-lg border bg-muted/50 p-3 text-sm">
      <p>Bị đổi {place.turnedDownOften} ngày gần đây nên ít được gợi ý hơn.</p>
      <Button
        variant="outline"
        className="h-10"
        disabled={action.isPending || write.disabled}
        onClick={() =>
          action.mutate(() => api<Place>(`/api/places/${place.id}/turn-downs`, { method: "DELETE" }), {
            onSuccess: () => toast.success("Từ giờ gợi ý lại như thường"),
          })
        }
      >
        Gợi ý lại như thường
      </Button>
    </div>
  );
}
