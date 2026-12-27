"use client";

import { toast } from "sonner";
import { usePlaceAction } from "@/components/places/place-actions";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";
import { useCanWrite } from "@/lib/connectivity";
import { useT } from "@/lib/i18n";
import type { Place } from "@/lib/places";

export function AutoFilledLine({ place }: { place: Place }) {
  const t = useT();
  const filled = place.autoFilled ?? [];
  if (filled.length === 0) return null;
  return (
    <p className="text-xs text-muted-foreground">
      {t.place.autoFilled(filled)}
    </p>
  );
}

export function TurnedDownNote({ place }: { place: Place }) {
  const t = useT();
  const action = usePlaceAction(place);
  const write = useCanWrite();
  if (!place.turnedDownOften) return null;
  return (
    <div className="space-y-2 rounded-3xl bg-muted p-4 text-sm">
      <p>{t.place.turnedDown(place.turnedDownOften)}</p>
      <Button
        variant="outline"
        className="h-10"
        disabled={action.isPending || write.disabled}
        onClick={() =>
          action.mutate(() => api<Place>(`/api/places/${place.id}/turn-downs`, { method: "DELETE" }), {
            onSuccess: () => toast.success(t.place.suggestedAgain),
          })
        }
      >
        {t.place.suggestAgain}
      </Button>
    </div>
  );
}
