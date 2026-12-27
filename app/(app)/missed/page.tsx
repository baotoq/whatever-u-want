"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, MapPin } from "lucide-react";
import Link from "next/link";
import { toast } from "sonner";
import { longUnpickedLabel } from "@/components/places/long-unpicked";
import { RequiresConnection } from "@/components/requires-connection";
import { LockButtons } from "@/components/today/lock-buttons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { api, ApiError } from "@/lib/api";
import { placeHref, priceBandLabels, type Pick, type Place } from "@/lib/places";
import { queryKeys } from "@/lib/query-keys";

export default function MissedPlacesPage() {
  return (
    <RequiresConnection title="Nhớ quán cũ">
      <MissedPlacesPageOnline />
    </RequiresConnection>
  );
}

function MissedPlacesPageOnline() {
  const queryClient = useQueryClient();
  const missed = useQuery({
    queryKey: queryKeys.missedPlaces,
    queryFn: () => api<{ items: Place[] }>("/api/places/missed"),
    select: (data) => data.items,
  });
  const lock = useMutation({
    mutationFn: (placeId: string) => api<Pick>("/api/picks", { method: "POST", body: { placeId } }),
    onSuccess: (pick) => {
      queryClient.setQueryData(queryKeys.todayPick, { pick });
      void queryClient.invalidateQueries({ queryKey: queryKeys.today });
      queryClient.setQueryData(queryKeys.place(pick.place.id), pick.place);
      toast.success(`Đã chốt ${pick.place.name} cho hôm nay`);
      return queryClient.invalidateQueries({ queryKey: queryKeys.missedPlaces });
    },
    onError: (e) => {
      toast.error(
        e instanceof ApiError && (e.status === 404 || e.status === 409)
          ? "Quán này vừa bị xoá hoặc bị chê"
          : "Không chốt được, thử lại sau.",
      );
      return queryClient.invalidateQueries({ queryKey: queryKeys.missedPlaces });
    },
  });

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <Button variant="ghost" size="icon" asChild>
          <Link href="/" aria-label="Quay lại">
            <ArrowLeft />
          </Link>
        </Button>
        <h1 className="text-xl font-semibold">Nhớ quán cũ</h1>
      </div>
      <p className="text-sm text-muted-foreground">Quán đã ăn mà hơn 60 ngày chưa chốt lại.</p>
      {missed.isPending ? (
        <p className="text-muted-foreground">Đang tải...</p>
      ) : missed.isError ? (
        <p>Không tải được, thử lại sau.</p>
      ) : missed.data.length === 0 ? (
        <p className="py-8 text-center text-muted-foreground">Chưa có quán nào để nhớ.</p>
      ) : (
        <ul className="space-y-3">
          {missed.data.map((place) => (
            <MissedPlace
              key={place.id}
              place={place}
              locking={lock.isPending}
              onLock={() => lock.mutate(place.id)}
            />
          ))}
        </ul>
      )}
    </div>
  );
}

function MissedPlace({ place, locking, onLock }: { place: Place; locking: boolean; onLock: () => void }) {
  const meta = [place.area, place.priceBand && priceBandLabels[place.priceBand]].filter(Boolean).join(" · ");

  return (
    <li className="space-y-3 rounded-4xl bg-card shadow-md ring-1 ring-foreground/5 p-5">
      <div className="space-y-1">
        {place.longUnpicked && <Badge variant="secondary">{longUnpickedLabel(place.longUnpicked)}</Badge>}
        <p className="font-medium">
          <Link href={placeHref(place.id)} className="underline-offset-4 hover:underline">
            {place.name}
          </Link>
        </p>
        {meta && <p className="text-sm text-muted-foreground">{meta}</p>}
        {place.dishes && <p className="line-clamp-2 text-sm">{place.dishes}</p>}
      </div>
      <LockButtons place={place} disabled={locking} onLockToday={onLock}>
        {place.mapsUrl && (
          <Button variant="outline" className="h-11" asChild>
            <a href={place.mapsUrl} target="_blank" rel="noopener noreferrer" aria-label="Mở Google Maps">
              <MapPin />
              Maps
            </a>
          </Button>
        )}
      </LockButtons>
    </li>
  );
}
