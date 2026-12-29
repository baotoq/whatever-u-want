import { api } from "@/lib/api";
import { spotsOf } from "@/lib/branches";
import { distanceLimits, filtersToParams, type DistanceLimit, type PlaceFilters } from "@/lib/filters";
import type { Messages } from "@/lib/messages";
import { locate } from "@/lib/location";
import type { Place, Point } from "@/lib/places";

const earthRadius = 6_371_000;

export function distanceBetween(a: Point, b: Point) {
  const rad = Math.PI / 180;
  const h =
    Math.sin(((b.lat - a.lat) * rad) / 2) ** 2 +
    Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(((b.lng - a.lng) * rad) / 2) ** 2;
  return 2 * earthRadius * Math.asin(Math.sqrt(h));
}

export function distanceLabel(t: Messages, metres: number, exact: boolean) {
  const rounded = Math.round(metres / 50) * 50;
  const kilometres = new Intl.NumberFormat(t.intl, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const text = rounded < 1000 ? `${rounded} m` : `${kilometres.format(metres / 1000)} km`;
  return exact ? text : t.nearby.about(text);
}

/** `area` and `exact` are those of the closest branch. */
export type NearPlace = { place: Place; metres: number; area: string; exact: boolean };

export function sortByDistance(places: Place[], from: Point): { near: NearPlace[]; unknown: Place[] } {
  const near: NearPlace[] = [];
  const unknown: Place[] = [];
  for (const place of places) {
    const [closest] = spotsOf(place)
      .flatMap(({ area, position }) =>
        position ? [{ place, area, exact: position.exact, metres: distanceBetween(from, position) }] : [],
      )
      .sort((a, b) => a.metres - b.metres);
    if (closest) near.push(closest);
    else unknown.push(place);
  }
  near.sort((a, b) => a.metres - b.metres || a.place.name.localeCompare(b.place.name, "vi"));
  return { near, unknown };
}

export type Reach = { ids: string[]; unknown: number };

export async function placesWithin(filters: PlaceFilters, km: DistanceLimit): Promise<Reach> {
  const query = filtersToParams({ ...filters, withinKm: null, includeBlacklisted: false }).toString();
  const [here, { items }] = await Promise.all([
    locate(),
    api<{ items: Place[] }>(`/api/places${query ? `?${query}` : ""}`),
  ]);
  const { near, unknown } = sortByDistance(items, here);
  return { ids: near.filter((n) => n.metres <= km * 1000).map((n) => n.place.id), unknown: unknown.length };
}

export function nextLimit(km: DistanceLimit): DistanceLimit | null {
  return distanceLimits.find((limit) => limit > km) ?? null;
}
