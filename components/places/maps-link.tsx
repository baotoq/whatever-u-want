"use client";

import { MapPin } from "lucide-react";
import type { ComponentProps, ReactNode } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { spotsOf } from "@/lib/branches";
import { useT } from "@/lib/i18n";
import { mapsHref } from "@/lib/maps-lookup";
import type { Place } from "@/lib/places";

type MapsLinkProps = Pick<ComponentProps<typeof Button>, "variant" | "className" | "aria-label"> & {
  place: Place;
  children?: ReactNode;
};

/** Opens Google Maps; a place with branches asks first which one. */
export function MapsLink({ place, children, ...button }: MapsLinkProps) {
  const t = useT();
  const content = (
    <>
      <MapPin />
      {children ?? t.common.openMaps}
    </>
  );
  if (spotsOf(place).length < 2) {
    return (
      <Button {...button} asChild>
        <a href={mapsHref({ ...place, ...spotsOf(place)[0] })} target="_blank" rel="noopener noreferrer">
          {content}
        </a>
      </Button>
    );
  }
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button {...button}>{content}</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t.branches.which}</DialogTitle>
          <DialogDescription>{place.name}</DialogDescription>
        </DialogHeader>
        <BranchList place={place} />
      </DialogContent>
    </Dialog>
  );
}

export function BranchList({ place }: { place: Place }) {
  const t = useT();
  return (
    <ul aria-label={t.branches.list} className="max-h-[60dvh] space-y-2 overflow-y-auto">
      {spotsOf(place).map((spot, i) => {
        const name = spot.area || t.branches.numbered(i + 1);
        return (
          <li key={spot.id ?? "first"}>
            <Button variant="outline" className="h-auto min-h-11 w-full justify-start py-2 whitespace-normal" asChild>
              <a href={mapsHref({ ...spot, name: place.name })} target="_blank" rel="noopener noreferrer">
                <MapPin />
                <span className="min-w-0 flex-1 text-left wrap-break-word">{name}</span>
                {!spot.position && <span className="text-xs text-muted-foreground">{t.position.none}</span>}
              </a>
            </Button>
          </li>
        );
      })}
    </ul>
  );
}
