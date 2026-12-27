import { MapPin } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { mapsHref } from "@/lib/maps-lookup";
import { distanceLabel } from "@/lib/nearby";
import { placeHref } from "@/lib/places";
import type { CloseBy } from "@/lib/today";

type BackupsProps = { backups: CloseBy[]; disabled: boolean; onChoose: (placeId: string) => void };

export function Backups({ backups, disabled, onChoose }: BackupsProps) {
  if (backups.length === 0) return null;
  return (
    <CloseByList title="Lỡ đóng cửa hay hết chỗ, gần đó có:" label="Quán dự phòng">
      {backups.map((b) => (
        <CloseByPlace key={b.placeId} place={b}>
          <Button
            variant="outline"
            className="h-10 shrink-0"
            aria-label={`Qua ${b.name}`}
            disabled={disabled}
            onClick={() => onChoose(b.placeId)}
          >
            Qua đây
          </Button>
        </CloseByPlace>
      ))}
    </CloseByList>
  );
}

export function Stop({ stop }: { stop: CloseBy }) {
  return (
    <CloseByList title="Ăn xong ghé:" label="Ăn xong ghé">
      <CloseByPlace place={stop}>
        <Button variant="outline" className="h-10 shrink-0" asChild>
          <a href={mapsHref(stop)} target="_blank" rel="noopener noreferrer" aria-label={`Chỉ đường tới ${stop.name}`}>
            <MapPin />
            Chỉ đường
          </a>
        </Button>
      </CloseByPlace>
    </CloseByList>
  );
}

function CloseByList({ title, label, children }: { title: string; label: string; children: ReactNode }) {
  return (
    <div className="space-y-2 border-t border-on-primary-container/20 pt-3">
      <p className="text-sm text-muted-foreground">{title}</p>
      <ul aria-label={label} className="space-y-2">
        {children}
      </ul>
    </div>
  );
}

function CloseByPlace({ place, children }: { place: CloseBy; children: ReactNode }) {
  return (
    <li className="flex items-center gap-3">
      <div className="min-w-0 flex-1">
        <p className="truncate font-medium">
          <Link href={placeHref(place.placeId)} className="underline-offset-4 hover:underline">
            {place.name}
          </Link>
        </p>
        <p className="text-xs text-muted-foreground">
          {place.metres === null ? `cùng ${place.area}` : `cách ${distanceLabel(place.metres, place.exact)}`}
        </p>
      </div>
      {children}
    </li>
  );
}
