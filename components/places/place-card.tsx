import Link from "next/link";
import { PlacePicture } from "@/components/places/place-picture";
import { Badge } from "@/components/ui/badge";
import { useT } from "@/lib/i18n";
import { lovedByBoth, placeHref, type Place } from "@/lib/places";

export function PlaceCard({ place, distance }: { place: Place; distance?: string }) {
  const t = useT();
  const meta = [distance, place.area, place.priceBand && t.price[place.priceBand]].filter(Boolean).join(" · ");

  const regular = place.regular && place.status !== "blacklisted";

  return (
    <Link
      href={placeHref(place.id)}
      className="flex gap-3 rounded-4xl bg-card shadow-md ring-1 ring-foreground/5 p-4 transition-colors hover:bg-muted/50 active:bg-muted"
    >
      <PlacePicture key={place.picture} picture={place.picture} />
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate font-medium">{place.name}</p>
            {meta && <p className="text-sm text-muted-foreground">{meta}</p>}
          </div>
          <Badge variant={place.status === "blacklisted" ? "destructive" : place.status === "been_there" ? "secondary" : "outline"}>{t.status[place.status]}</Badge>
        </div>
        {(place.tags.length > 0 || regular || lovedByBoth(place)) && (
          <div className="mt-2 flex flex-wrap gap-1">
            {regular && <Badge>⭐ {t.place.regular}</Badge>}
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
