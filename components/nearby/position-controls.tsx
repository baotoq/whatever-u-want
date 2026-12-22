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
import { locate, locationMessage, type Location } from "@/lib/location";
import { distanceBetween, distanceLabel } from "@/lib/nearby";
import type { Place } from "@/lib/places";

const roughLimit = 200;
const farLimit = 5_000;

function sourceLabel(place: Place) {
  if (!place.position) return "Chưa có vị trí";
  if (place.position.by) return `Vị trí do ${place.position.by.displayName} đặt`;
  return place.position.exact ? "Vị trí từ link Maps" : "Vị trí gần đúng từ link Maps";
}

export function PositionControls({ place }: { place: Place }) {
  const [open, setOpen] = useState(false);
  const [locating, setLocating] = useState(false);
  const [far, setFar] = useState<{ here: Location; metres: number } | null>(null);
  const action = usePlaceAction(place);
  const write = useCanWrite();
  const path = `/api/places/${place.id}/position`;

  function show(next: boolean) {
    setOpen(next);
    setFar(null);
  }

  function save(here: Location) {
    action.mutate(() => api<Place>(path, { method: "PUT", body: { lat: here.lat, lng: here.lng } }), {
      onSuccess: () => toast.success("Đã lưu vị trí"),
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
        toast.error(`Vị trí chỉ chính xác khoảng ${Math.round(here.accuracy)} m, ra chỗ thoáng rồi thử lại nhé.`);
        return;
      }
      const metres = place.position?.exact ? distanceBetween(here, place.position) : 0;
      if (metres > farLimit) setFar({ here, metres });
      else save(here);
    } catch (e) {
      toast.error(locationMessage(e));
    } finally {
      setLocating(false);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
      <span>{sourceLabel(place)}</span>
      {place.position && (
        <Button
          variant="ghost"
          size="sm"
          disabled={action.isPending || write.disabled}
          onClick={() =>
            action.mutate(() => api<Place>(path, { method: "DELETE" }), {
              onSuccess: () => toast.success("Đã bỏ vị trí"),
            })
          }
        >
          Sai vị trí
        </Button>
      )}
      <Button variant="outline" size="sm" className="ml-auto h-9" disabled={write.disabled} onClick={() => show(true)}>
        <LocateFixed />
        Đang ở quán này
      </Button>
      <Dialog open={open} onOpenChange={show}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{far ? "Xa vị trí cũ quá" : "Đang ở quán này?"}</DialogTitle>
            <DialogDescription>
              {far
                ? `Chỗ bạn đứng cách vị trí đang lưu ${distanceLabel(far.metres, true)}. Vẫn đổi chứ?`
                : `Lưu chỗ bạn đang đứng làm vị trí của ${place.name}? Cả hai sẽ thấy.`}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="outline" className="h-11">
                Thôi
              </Button>
            </DialogClose>
            <Button className="h-11" disabled={locating || action.isPending} onClick={() => void confirm()}>
              {locating ? "Đang tìm bạn…" : far ? "Vẫn đổi" : "Lưu vị trí"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
