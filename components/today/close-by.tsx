import { MapPin } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { useT } from "@/lib/i18n";
import { mapsHref } from "@/lib/maps-lookup";
import { distanceLabel } from "@/lib/nearby";
import { placeHref } from "@/lib/places";
import type { CloseBy } from "@/lib/today";

type BackupsProps = { backups: CloseBy[]; disabled: boolean; onChoose: (placeId: string) => void };

export function Backups({ backups, disabled, onChoose }: BackupsProps) {
  const t = useT();
  if (backups.length === 0) return null;
  return (
    <CloseByList title={t.today.backupsTitle} label={t.today.backups}>
      {backups.map((b) => (
        <CloseByPlace key={b.placeId} place={b}>
          <Button
            variant="outline"
            className="h-10 shrink-0"
            aria-label={t.today.goTo(b.name)}
            disabled={disabled}
            onClick={() => onChoose(b.placeId)}
          >
            {t.today.goHere}
          </Button>
        </CloseByPlace>
      ))}
    </CloseByList>
  );
}

export function Stop({ stop }: { stop: CloseBy }) {
  const t = useT();
  return (
    <CloseByList title={t.today.stopTitle} label={t.today.stop}>
      <CloseByPlace place={stop}>
        <Button variant="outline" className="h-10 shrink-0" asChild>
          <a href={mapsHref(stop)} target="_blank" rel="noopener noreferrer" aria-label={t.today.directionsTo(stop.name)}>
            <MapPin />
            {t.today.directions}
          </a>
        </Button>
      </CloseByPlace>
    </CloseByList>
  );
}

function CloseByList({ title, label, children }: { title: string; label: string; children: ReactNode }) {
  return (
    <div className="space-y-2 border-t pt-3">
      <p className="text-sm text-muted-foreground">{title}</p>
      <ul aria-label={label} className="space-y-2">
        {children}
      </ul>
    </div>
  );
}

function CloseByPlace({ place, children }: { place: CloseBy; children: ReactNode }) {
  const t = useT();
  return (
    <li className="flex items-center gap-3">
      <div className="min-w-0 flex-1">
        <p className="font-medium wrap-break-word">
          <Link href={placeHref(place.placeId)} className="underline-offset-4 hover:underline">
            {place.name}
          </Link>
        </p>
        <p className="text-xs text-muted-foreground">
          {place.metres === null ? t.today.sameArea(place.area) : t.today.away(distanceLabel(t, place.metres, place.exact))}
        </p>
      </div>
      {children}
    </li>
  );
}
