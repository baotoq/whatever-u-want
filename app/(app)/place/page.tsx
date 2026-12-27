"use client";

import { ArrowLeft, MapPin, Play, Pencil, RotateCcw, Star, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { toast } from "sonner";
import { PlacePhotos } from "@/components/history/place-photos";
import { RatingFaces } from "@/components/ratings/faces";
import { PositionControls } from "@/components/nearby/position-controls";
import { BlacklistDialog, usePlaceAction } from "@/components/places/place-actions";
import { AutoFilledLine, TurnedDownNote } from "@/components/places/self-tidy";
import { PlacePicture } from "@/components/places/place-picture";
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
import { useCanWrite } from "@/lib/connectivity";
import { shortDate } from "@/lib/history";
import { usePlace } from "@/lib/offline-data";
import { priceBandLabels, statusLabels, type Place } from "@/lib/places";
import { findTikTokLink } from "@/lib/tiktok-lookup";
import { dayOf } from "@/lib/today";
import { cn } from "@/lib/utils";

const dateFormat = new Intl.DateTimeFormat("vi-VN", { dateStyle: "medium", timeStyle: "short" });
export default function PlaceDetailPage() {
  return (
    <Suspense fallback={<p className="text-muted-foreground">Đang tải...</p>}>
      <PlaceDetailView />
    </Suspense>
  );
}

function PlaceDetailView() {
  const id = useSearchParams().get("id") ?? "";
  const place = usePlace(id);

  return (
    <div className="space-y-4">
      <Button variant="ghost" size="icon" asChild>
        <Link href="/" aria-label="Quay lại">
          <ArrowLeft />
        </Link>
      </Button>
      {place.data ? (
        <PlaceDetail place={place.data} />
      ) : place.missingOffline ? (
        <p>Quán này không có trong dữ liệu trên máy.</p>
      ) : place.error ? (
        <p>
          {place.error instanceof ApiError && place.error.status === 404
            ? "Quán này không còn trong danh sách."
            : place.error instanceof ApiError && place.error.status === 0
              ? "Chưa có dữ liệu trên máy này, mở lại khi có mạng nhé."
              : "Không tải được, thử lại sau."}
        </p>
      ) : (
        <p className="text-muted-foreground">Đang tải...</p>
      )}
    </div>
  );
}

function PlaceDetail({ place }: { place: Place }) {
  const action = usePlaceAction(place);
  const write = useCanWrite();
  const path = `/api/places/${place.id}`;
  const video = findTikTokLink(place.note) ?? findTikTokLink(place.mapsUrl);
  const cover = place.picture?.startsWith("/api/pictures/") ? place.picture : null;
  const rows: [string, string][] = [
    ["Món", place.dishes],
    ["Khu vực", place.area],
    ["Giá / người", place.priceBand ? priceBandLabels[place.priceBand] : ""],
    ["Ghi chú", place.note],
  ];

  return (
    <article className="space-y-4">
      <PlacePicture key={cover} picture={cover} className="h-56 w-32 rounded-xl" />
      <div className="space-y-2">
        <div className="flex items-start justify-between gap-3">
          <h1 className="text-2xl font-semibold">{place.name}</h1>
          <Badge variant={place.status === "blacklisted" ? "destructive" : place.status === "been_there" ? "secondary" : "outline"}>
            {statusLabels[place.status]}
          </Badge>
        </div>
        {place.tags.length > 0 && (
          <div className="flex flex-wrap gap-1">
            {place.tags.map((t) => (
              <Badge key={t.id} variant="secondary">
                {t.name}
              </Badge>
            ))}
          </div>
        )}
      </div>

      {place.removedAt ? (
        <div className="space-y-3 rounded-lg bg-tertiary-container p-3 text-sm text-on-tertiary-container">
          <p>Quán này đã bị xoá lúc {dateFormat.format(new Date(place.removedAt))}. Khôi phục được trong 30 ngày.</p>
          <Button
            variant="outline"
            className="h-10"
            disabled={action.isPending || write.disabled}
            onClick={() =>
              action.mutate(() => api<Place>(`${path}/restore`, { method: "POST" }), {
                onSuccess: () => toast.success("Đã khôi phục"),
              })
            }
          >
            <RotateCcw />
            Khôi phục
          </Button>
        </div>
      ) : place.blacklist ? (
        <div className="space-y-3 rounded-lg bg-error-container text-on-error-container p-3 text-sm">
          <p>
            <span className="font-medium">{place.blacklist.by.displayName}</span> chê lúc{" "}
            {dateFormat.format(new Date(place.blacklist.at))}
          </p>
          {place.blacklist.reason && <p className="whitespace-pre-wrap">&ldquo;{place.blacklist.reason}&rdquo;</p>}
          <Button
            variant="outline"
            className="h-10"
            disabled={action.isPending || write.disabled}
            onClick={() =>
              action.mutate(() => api<Place>(`${path}/blacklist`, { method: "DELETE" }), {
                onSuccess: (p) => toast.success(`Bỏ chê, về lại "${p ? statusLabels[p.status] : ""}"`),
              })
            }
          >
            <RotateCcw />
            Bỏ chê
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-2 divide-x divide-input overflow-hidden rounded-full border border-input" role="group" aria-label="Trạng thái">
          {(["want_to_try", "been_there"] as const).map((s) => (
            <button
              key={s}
              type="button"
              aria-pressed={place.status === s}
              disabled={action.isPending || write.disabled}
              className={cn(
                "h-11 text-sm font-medium transition-colors",
                place.status === s ? "bg-secondary text-secondary-foreground" : "hover:bg-foreground/8",
              )}
              onClick={() => {
                if (place.status !== s) {
                  action.mutate(() => api<Place>(`${path}/status`, { method: "PUT", body: { status: s } }));
                }
              }}
            >
              {statusLabels[s]}
            </button>
          ))}
        </div>
      )}

      {!place.removedAt && !place.blacklist && (
        <Button
          variant={place.regular ? "default" : "outline"}
          className="h-11 w-full"
          aria-pressed={!!place.regular}
          disabled={action.isPending || write.disabled}
          onClick={() => action.mutate(() => api<Place>(`${path}/regular`, { method: place.regular ? "DELETE" : "PUT" }))}
        >
          <Star className={cn(place.regular && "fill-current")} />
          {place.regular ? "Quán quen" : "Đánh dấu quán quen"}
        </Button>
      )}

      {!place.removedAt && !place.blacklist && <RatingFaces placeId={place.id} given={place.ratings ?? []} />}

      <dl className="space-y-3">
        {rows
          .filter(([, value]) => value !== "")
          .map(([label, value]) => (
            <div key={label}>
              <dt className="text-sm text-muted-foreground">{label}</dt>
              <dd className="whitespace-pre-wrap">{value}</dd>
            </div>
          ))}
      </dl>

      <AutoFilledLine place={place} />

      {!place.removedAt && !place.blacklist && <TurnedDownNote place={place} />}

      <PlacePhotos placeId={place.id} placeName={place.name} />

      {video && (
        <Button variant="outline" className="h-11 w-full" asChild>
          <a href={video} target="_blank" rel="noopener noreferrer">
            <Play />
            Xem TikTok
          </a>
        </Button>
      )}

      {place.mapsUrl && place.mapsUrl !== video && (
        <Button variant="outline" className="h-11 w-full" asChild>
          <a href={place.mapsUrl} target="_blank" rel="noopener noreferrer">
            <MapPin />
            Mở Google Maps
          </a>
        </Button>
      )}

      {!place.removedAt && <PositionControls place={place} />}

      {write.reason && <p className="text-sm text-muted-foreground">{write.reason}</p>}

      {!place.removedAt && (
        <div className="grid grid-cols-3 gap-2">
          {write.disabled ? (
            <Button variant="outline" className="h-11" disabled>
              <Pencil />
              Sửa
            </Button>
          ) : (
            <Button variant="outline" className="h-11" asChild>
              <Link href={`/places/${place.id}/edit`}>
                <Pencil />
                Sửa
              </Link>
            </Button>
          )}
          {place.status !== "blacklisted" ? <BlacklistDialog place={place} /> : <span />}
          <RemoveDialog place={place} />
        </div>
      )}

      <div className="space-y-1 border-t pt-3 text-xs text-muted-foreground">
        <p>
          {place.createdBy.displayName} thêm lúc {dateFormat.format(new Date(place.createdAt))}
        </p>
        {place.lastPick && (
          <p>
            Chốt đi ăn lần cuối ngày {shortDate(dayOf(place.lastPick.at))} bởi {place.lastPick.by.displayName}
          </p>
        )}
        {place.updatedAt !== place.createdAt && (
          <p>
            {place.updatedBy.displayName} cập nhật lúc {dateFormat.format(new Date(place.updatedAt))}
          </p>
        )}
      </div>
    </article>
  );
}

function RemoveDialog({ place }: { place: Place }) {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const action = usePlaceAction(place);
  const write = useCanWrite();

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <Button variant="outline" className="h-11" disabled={write.disabled} onClick={() => setOpen(true)}>
        <Trash2 />
        Xoá
      </Button>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Xoá {place.name}?</DialogTitle>
          <DialogDescription>Khôi phục được trong mục &ldquo;Mới xoá&rdquo; trong 30 ngày.</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline" className="h-11">
              Thôi
            </Button>
          </DialogClose>
          <Button
            variant="destructive"
            className="h-11"
            disabled={action.isPending || write.disabled}
            onClick={() =>
              action.mutate(
                async () => {
                  await api(`/api/places/${place.id}`, { method: "DELETE" });
                  return undefined;
                },
                {
                  onSuccess: () => {
                    toast.success(`Đã xoá ${place.name}`);
                    router.replace("/");
                  },
                },
              )
            }
          >
            Xoá
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
