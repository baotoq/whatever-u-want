"use client";

import { Play, Pencil, RotateCcw, Star, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { toast } from "sonner";
import { BackButton } from "@/components/back-button";
import { PlacePhotos } from "@/components/history/place-photos";
import { RatingFaces } from "@/components/ratings/faces";
import { PositionControls } from "@/components/nearby/position-controls";
import { BlacklistDialog, usePlaceAction } from "@/components/places/place-actions";
import { BranchList, MapsLink } from "@/components/places/maps-link";
import { AutoFilledLine, TurnedDownNote } from "@/components/places/self-tidy";
import { StatusBadge } from "@/components/places/status-badge";
import { PictureGallery } from "@/components/places/picture-gallery";
import { PlacePicture } from "@/components/places/place-picture";
import { LockPlace } from "@/components/today/lock-place";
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
import { hasMapsLink, spotsOf } from "@/lib/branches";
import { useCanWrite } from "@/lib/connectivity";
import { shortDate } from "@/lib/history";
import { useT } from "@/lib/i18n";
import { kindOf, kindOptions } from "@/lib/kinds";
import { formatDate } from "@/lib/messages";
import { usePlace } from "@/lib/offline-data";
import { levelOf, levels, type Place } from "@/lib/places";
import { findTikTokLink } from "@/lib/tiktok-lookup";
import { dayOf } from "@/lib/today";
import { cn } from "@/lib/utils";

const dateAndTime = { dateStyle: "medium", timeStyle: "short" } as const;

export default function PlaceDetailPage() {
  const t = useT();
  return (
    <Suspense fallback={<p className="text-muted-foreground">{t.common.loading}</p>}>
      <PlaceDetailView />
    </Suspense>
  );
}

function PlaceDetailView() {
  const t = useT();
  const id = useSearchParams().get("id") ?? "";
  const place = usePlace(id);

  return (
    <div className="space-y-4">
      <BackButton href={place.data ? kindOptions[kindOf(place.data)].list : "/"} />
      {place.data ? (
        <PlaceDetail place={place.data} />
      ) : place.missingOffline ? (
        <p>{t.place.notStored}</p>
      ) : place.error ? (
        <p>
          {place.error instanceof ApiError && place.error.status === 404
            ? t.place.notListed
            : place.error instanceof ApiError && place.error.status === 0
              ? t.offline.noData
              : t.common.loadFailed}
        </p>
      ) : (
        <p className="text-muted-foreground">{t.common.loading}</p>
      )}
    </div>
  );
}

function PlaceDetail({ place }: { place: Place }) {
  const kind = kindOf(place);
  const { meals } = kindOptions[kind];
  const t = useT(kind);
  const action = usePlaceAction(place);
  const write = useCanWrite();
  const path = `/api/places/${place.id}`;
  const level = levelOf(place);
  const video = findTikTokLink(place.note) ?? findTikTokLink(place.mapsUrl);
  const manyBranches = spotsOf(place).length > 1;
  const own = place.ownPictures ?? [];
  const cover = place.picture?.startsWith("/api/pictures/") ? place.picture : null;
  const rows: [string, string][] = [
    [t.place.dishes, place.dishes],
    [t.place.area, manyBranches ? "" : place.area],
    [t.place.price, place.priceBand ? t.price[place.priceBand] : ""],
    [t.place.note, place.note],
  ];

  return (
    <article className="space-y-4">
      {own.length > 0 ? (
        <PictureGallery pictures={own} placeName={place.name} size="size-40 rounded-3xl" className="overflow-x-auto" />
      ) : (
        <PlacePicture key={cover} picture={cover} className="h-56 w-32 rounded-3xl" />
      )}
      <div className="space-y-2">
        <div className="flex items-start justify-between gap-3">
          <h1 className="text-2xl font-semibold">{place.name}</h1>
          <StatusBadge place={place} />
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

      {meals && !place.removedAt && !place.blacklist && <LockPlace place={place} />}

      {place.removedAt ? (
        <div className="space-y-3 rounded-3xl bg-amber-50 p-4 text-sm text-amber-900">
          <p>{t.place.removedAt(formatDate(t, place.removedAt, dateAndTime))}</p>
          <Button
            variant="outline"
            className="h-10"
            disabled={action.isPending || write.disabled}
            onClick={() =>
              action.mutate(() => api<Place>(`${path}/restore`, { method: "POST" }), {
                onSuccess: () => toast.success(t.place.restored),
              })
            }
          >
            <RotateCcw />
            {t.common.restore}
          </Button>
        </div>
      ) : place.blacklist ? (
        <div className="space-y-3 rounded-3xl bg-destructive/5 p-4 text-sm">
          <p>
            {t.place.blacklistedAt(
              <span className="font-medium">{place.blacklist.by.displayName}</span>,
              formatDate(t, place.blacklist.at, dateAndTime),
            )}
          </p>
          {place.blacklist.reason && <p className="whitespace-pre-wrap">&ldquo;{place.blacklist.reason}&rdquo;</p>}
          <Button
            variant="outline"
            className="h-10"
            disabled={action.isPending || write.disabled}
            onClick={() =>
              action.mutate(() => api<Place>(`${path}/blacklist`, { method: "DELETE" }), {
                onSuccess: (p) => toast.success(t.place.unblacklisted(p ? t.status[levelOf(p)] : "")),
              })
            }
          >
            <RotateCcw />
            {t.place.unblacklist}
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-3 gap-1 rounded-full bg-muted p-1" role="group" aria-label={t.filters.status}>
          {levels.map((s) => (
            <button
              key={s}
              type="button"
              aria-pressed={level === s}
              disabled={action.isPending || write.disabled}
              className={cn(
                "flex h-10 items-center justify-center gap-1.5 rounded-full text-sm font-medium transition-colors disabled:opacity-60",
                level === s ? "bg-background shadow-sm" : "text-foreground/70 enabled:hover:text-foreground",
              )}
              onClick={() => {
                if (level === s) return;
                action.mutate(() =>
                  s === "regular"
                    ? api<Place>(`${path}/regular`, { method: "PUT" })
                    : level === "regular" && s === "been_there"
                      ? api<Place>(`${path}/regular`, { method: "DELETE" })
                      : api<Place>(`${path}/status`, { method: "PUT", body: { status: s } }),
                );
              }}
            >
              {s === "regular" && <Star aria-hidden className={cn("size-4", level === s && "fill-current")} />}
              {t.status[s]}
            </button>
          ))}
        </div>
      )}

      {meals && !place.removedAt && !place.blacklist && <RatingFaces placeId={place.id} given={place.ratings ?? []} />}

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

      {meals && !place.removedAt && !place.blacklist && <TurnedDownNote place={place} />}

      {meals && <PlacePhotos placeId={place.id} placeName={place.name} />}

      {video && (
        <Button variant="outline" className="h-11 w-full" asChild>
          <a href={video} target="_blank" rel="noopener noreferrer">
            <Play />
            {t.place.watchTikTok}
          </a>
        </Button>
      )}

      {manyBranches ? (
        <section className="space-y-2">
          <h2 className="text-sm text-muted-foreground">{t.branches.title(spotsOf(place).length)}</h2>
          <BranchList place={place} />
        </section>
      ) : (
        hasMapsLink(place) &&
        place.mapsUrl !== video && <MapsLink place={place} variant="outline" className="h-11 w-full" />
      )}

      {!place.removedAt && <PositionControls place={place} />}

      {write.reason && <p className="text-sm text-muted-foreground">{write.reason}</p>}

      {!place.removedAt && (
        <div className="grid grid-cols-3 gap-2">
          {write.disabled ? (
            <Button variant="outline" className="h-11" disabled>
              <Pencil />
              {t.common.edit}
            </Button>
          ) : (
            <Button variant="outline" className="h-11" asChild>
              <Link href={`/places/${place.id}/edit`}>
                <Pencil />
                {t.common.edit}
              </Link>
            </Button>
          )}
          {place.status !== "blacklisted" ? <BlacklistDialog place={place} /> : <span />}
          <RemoveDialog place={place} />
        </div>
      )}

      <div className="space-y-1 border-t pt-3 text-xs text-muted-foreground">
        <p>
          {t.place.addedAt(place.createdBy.displayName, formatDate(t, place.createdAt, dateAndTime))}
        </p>
        {place.lastPick && (
          <p>
            {t.place.lastPick(shortDate(dayOf(place.lastPick.at)), place.lastPick.by.displayName)}
          </p>
        )}
        {place.updatedAt !== place.createdAt && (
          <p>
            {t.place.updatedAt(place.updatedBy.displayName, formatDate(t, place.updatedAt, dateAndTime))}
          </p>
        )}
      </div>
    </article>
  );
}

function RemoveDialog({ place }: { place: Place }) {
  const t = useT(kindOf(place));
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const action = usePlaceAction(place);
  const write = useCanWrite();

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <Button variant="outline" className="h-11" disabled={write.disabled} onClick={() => setOpen(true)}>
        <Trash2 />
        {t.common.remove}
      </Button>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t.place.removeTitle(place.name)}</DialogTitle>
          <DialogDescription>{t.place.removeHint}</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline" className="h-11">
              {t.common.cancel}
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
                    toast.success(t.place.removed(place.name));
                    router.replace(kindOptions[kindOf(place)].list);
                  },
                },
              )
            }
          >
            {t.common.remove}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
