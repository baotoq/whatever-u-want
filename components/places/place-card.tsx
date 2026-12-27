import Link from "next/link";
import { PlacePicture } from "@/components/places/place-picture";
import { Badge } from "@/components/ui/badge";
import { lovedByBoth, placeHref, priceBandLabels, statusLabels, type Place } from "@/lib/places";

export function PlaceCard({ place, distance }: { place: Place; distance?: string }) {
  const meta = [distance, place.area, place.priceBand && priceBandLabels[place.priceBand]].filter(Boolean).join(" · ");

  const regular = place.regular && place.status !== "blacklisted";

  return (
    <Link
      href={placeHref(place.id)}
      className="flex gap-3 rounded-xl bg-card p-4 transition-colors hover:bg-accent/60 active:bg-accent"
    >
      <PlacePicture key={place.picture} picture={place.picture} />
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate font-medium">{place.name}</p>
            {meta && <p className="text-sm text-muted-foreground">{meta}</p>}
          </div>
          <Badge variant={place.status === "blacklisted" ? "destructive" : place.status === "been_there" ? "secondary" : "outline"}>{statusLabels[place.status]}</Badge>
        </div>
        {(place.tags.length > 0 || regular || lovedByBoth(place)) && (
          <div className="mt-2 flex flex-wrap gap-1">
            {regular && <Badge variant="tertiary">⭐ Quán quen</Badge>}
            {lovedByBoth(place) && <Badge variant="tertiary">😋 Cả hai mê</Badge>}
            {place.tags.map((t) => (
              <Badge key={t.id} variant="secondary">
                {t.name}
              </Badge>
            ))}
          </div>
        )}
        <p className="mt-2 text-xs text-muted-foreground">{place.createdBy.displayName} thêm</p>
      </div>
    </Link>
  );
}
