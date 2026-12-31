import Link from "next/link";
import { PlacePicture } from "@/components/places/place-picture";
import { StatusBadge } from "@/components/places/status-badge";
import { Badge } from "@/components/ui/badge";
import { areaLabel } from "@/lib/branches";
import { useT } from "@/lib/i18n";
import { kindOf } from "@/lib/kinds";
import { lovedByBoth, placeHref, type Place } from "@/lib/places";

type PlaceCardProps = { place: Place; distance?: string; area?: string };

export function PlaceCard({ place, distance, area = areaLabel(place) }: PlaceCardProps) {
  const t = useT(kindOf(place));
  const meta = [distance, area, place.priceBand && t.price[place.priceBand]].filter(Boolean).join(" · ");

  return (
    <Link
      href={placeHref(place.id)}
      className="flex gap-3 rounded-4xl bg-card shadow-md ring-1 ring-foreground/5 p-4 transition-colors hover:bg-muted/50 active:bg-muted"
    >
      <PlacePicture key={place.picture} picture={place.picture} />
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="font-medium wrap-break-word">{place.name}</p>
            {meta && <p className="text-sm text-muted-foreground">{meta}</p>}
          </div>
          <StatusBadge place={place} />
        </div>
        {(place.tags.length > 0 || lovedByBoth(place)) && (
          <div className="mt-2 flex flex-wrap gap-1">
            {lovedByBoth(place) && <Badge>😋 {t.place.lovedByBoth}</Badge>}
            {place.tags.map((t) => (
              <Badge key={t.id} variant="secondary">
                {t.name}
              </Badge>
            ))}
          </div>
        )}
        <p className="mt-2 text-xs text-muted-foreground">{t.common.addedBy(place.createdBy.displayName)}</p>
      </div>
    </Link>
  );
}
