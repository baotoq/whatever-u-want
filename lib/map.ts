import { spotsOf } from "@/lib/branches";
import type { Place, Point, Position } from "@/lib/places";

/** A place at one of its branches: one pin each. */
export type PlacedPlace = Place & { pinId: string; position: Position };
export type Pixel = { x: number; y: number };
export type Group = { places: PlacedPlace[]; center: Point; at: Pixel };

const pinSize = 32;
const labelHeight = 20;

export function splitByPosition(places: Place[]) {
  return {
    placed: places.flatMap((place): PlacedPlace[] =>
      spotsOf(place).flatMap(({ id, area, position }) =>
        position ? [{ ...place, pinId: `${place.id}/${id ?? ""}`, area, position }] : [],
      ),
    ),
    unknown: places.filter((p) => spotsOf(p).every((s) => s.position === null)),
  };
}

export function boundsOf(points: Point[]): [number, number, number, number] {
  const lngs = points.map((p) => p.lng);
  const lats = points.map((p) => p.lat);
  return [Math.min(...lngs), Math.min(...lats), Math.max(...lngs), Math.max(...lats)];
}

// Pins that would cover each other become one, so every place can be reached with a finger.
export function groupPins(places: PlacedPlace[], project: (p: Point) => Pixel): Group[] {
  const groups: Group[] = [];
  for (const place of places) {
    const at = project(place.position);
    const group = groups.find((g) => Math.hypot(g.at.x - at.x, g.at.y - at.y) < pinSize);
    if (group) group.places.push(place);
    else groups.push({ places: [place], center: place.position, at });
  }
  return groups;
}

export type Labelled = { at: Pixel; width: number };

// A name is shown only where it covers no pin and no earlier name; zooming in makes room for the rest.
export function roomForLabels(pins: Labelled[]): boolean[] {
  type Box = { left: number; right: number; top: number; bottom: number };
  const taken: Box[] = pins.map(({ at }) => ({
    left: at.x - pinSize / 2,
    right: at.x + pinSize / 2,
    top: at.y - pinSize / 2,
    bottom: at.y + pinSize / 2,
  }));
  return pins.map(({ at, width }) => {
    const top = at.y + pinSize / 2;
    const box = { left: at.x - width / 2, right: at.x + width / 2, top, bottom: top + labelHeight };
    const free = taken.every(
      (b) => box.right <= b.left || box.left >= b.right || box.bottom <= b.top || box.top >= b.bottom,
    );
    if (free) taken.push(box);
    return free;
  });
}
