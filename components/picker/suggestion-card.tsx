import { MapPin } from "lucide-react";
import Link from "next/link";
import { longUnpickedLabel } from "@/components/places/long-unpicked";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useT } from "@/lib/i18n";
import { placeHref, type Place } from "@/lib/places";

export function SuggestionCard({ place }: { place: Place }) {
  const t = useT();
  const meta = [place.area, place.priceBand && t.price[place.priceBand]].filter(Boolean).join(" · ");

  return (
    <div className="space-y-4 rounded-4xl bg-card shadow-md ring-1 ring-foreground/5 p-6">
      <div className="space-y-1">
        <div className="flex flex-wrap gap-1">
          <Badge variant={place.status === "been_there" ? "secondary" : "outline"}>{t.status[place.status]}</Badge>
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
      {place.mapsUrl && (
        <Button variant="outline" className="h-11 w-full" asChild>
          <a href={place.mapsUrl} target="_blank" rel="noopener noreferrer">
            <MapPin />
            {t.common.openMaps}
          </a>
        </Button>
      )}
    </div>
  );
}
