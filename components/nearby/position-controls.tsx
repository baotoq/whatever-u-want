"use client";

import { LocateFixed } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { usePlaceAction } from "@/components/places/place-actions";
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
import { api } from "@/lib/api";
import { useCanWrite } from "@/lib/connectivity";
import { useT } from "@/lib/i18n";
import { kindOf } from "@/lib/kinds";
import { locate, locationMessage, type Location } from "@/lib/location";
import type { Messages } from "@/lib/messages";
import { distanceBetween, distanceLabel } from "@/lib/nearby";
import type { Place } from "@/lib/places";

const roughLimit = 200;
const farLimit = 5_000;

function sourceLabel(t: Messages, place: Place) {
  if (!place.position) return t.position.none;
  if (place.position.by) return t.position.setBy(place.position.by.displayName);
  return place.position.exact ? t.position.fromMaps : t.position.roughFromMaps;
}

export function PositionControls({ place }: { place: Place }) {
  const t = useT(kindOf(place));
  const [open, setOpen] = useState(false);
  const [locating, setLocating] = useState(false);
  const [far, setFar] = useState<{ here: Location; metres: number } | null>(null);
  const action = usePlaceAction(place);
  const write = useCanWrite();
  const path = `/api/places/${place.id}/position`;
  // "I am here" is about the first address; the others have the position of their links.
  const branch = (place.branches ?? []).length > 0 ? place.area || t.branches.numbered(1) : "";

  function show(next: boolean) {
    setOpen(next);
    setFar(null);
  }

  function save(here: Location) {
    action.mutate(() => api<Place>(path, { method: "PUT", body: { lat: here.lat, lng: here.lng } }), {
      onSuccess: () => toast.success(t.position.saved),
      onSettled: () => show(false),
    });
  }

  async function confirm() {
    if (far) {
      save(far.here);
      return;
    }
    setLocating(true);
    try {
      const here = await locate(true);
      if (here.accuracy > roughLimit) {
        toast.error(t.position.tooRough(Math.round(here.accuracy)));
        return;
      }
      const metres = place.position?.exact ? distanceBetween(here, place.position) : 0;
      if (metres > farLimit) setFar({ here, metres });
      else save(here);
    } catch (e) {
      toast.error(locationMessage(t, e));
    } finally {
      setLocating(false);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
      <span>
        {branch && `${branch}: `}
        {sourceLabel(t, place)}
      </span>
      {place.position && (
        <Button
          variant="ghost"
          size="sm"
          disabled={action.isPending || write.disabled}
          onClick={() =>
            action.mutate(() => api<Place>(path, { method: "DELETE" }), {
              onSuccess: () => toast.success(t.position.dropped),
            })
          }
        >
          {t.position.wrong}
        </Button>
      )}
      <Button variant="outline" size="sm" className="ml-auto h-9" disabled={write.disabled} onClick={() => show(true)}>
        <LocateFixed />
        {t.position.here}
      </Button>
      <Dialog open={open} onOpenChange={show}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{far ? t.position.farTitle : t.position.hereTitle}</DialogTitle>
            <DialogDescription>
              {far
                ? t.position.farHint(distanceLabel(t, far.metres, true))
                : t.position.hereHint([place.name, branch].filter(Boolean).join(", "))}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="outline" className="h-11">
                {t.common.cancel}
              </Button>
            </DialogClose>
            <Button className="h-11" disabled={locating || action.isPending} onClick={() => void confirm()}>
              {locating ? t.position.locating : far ? t.position.changeAnyway : t.position.save}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
