import Link from "next/link";
import { longUnpickedLabel } from "@/components/places/long-unpicked";
import { MapsLink } from "@/components/places/maps-link";
import { StatusBadge } from "@/components/places/status-badge";
import { Badge } from "@/components/ui/badge";
import { areaLabel, hasMapsLink } from "@/lib/branches";
import { useT } from "@/lib/i18n";
import { placeHref, type Place } from "@/lib/places";

export function SuggestionCard({ place }: { place: Place }) {
  const t = useT();
  const meta = [areaLabel(place), place.priceBand && t.price[place.priceBand]].filter(Boolean).join(" · ");

  return (
    <div className="space-y-4 rounded-4xl bg-card shadow-md ring-1 ring-foreground/5 p-6">
      <div className="space-y-1">
        <div className="flex flex-wrap gap-1">
          <StatusBadge place={place} />
          {place.longUnpicked && <Badge>{longUnpickedLabel(t, place.longUnpicked)}</Badge>}
        </div>
        <h2 className="text-2xl font-semibold">
          <Link href={placeHref(place.id)} className="underline-offset-4 hover:underline">
            {place.name}
          </Link>
        </h2>
        {meta && <p className="text-muted-foreground">{meta}</p>}
      </div>
      {place.dishes && <p className="whitespace-pre-wrap">{place.dishes}</p>}
      {place.tags.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {place.tags.map((t) => (
            <Badge key={t.id} variant="secondary">
              {t.name}
            </Badge>
          ))}
        </div>
      )}
      {hasMapsLink(place) && <MapsLink place={place} variant="outline" className="h-11 w-full" />}
    </div>
  );
}
