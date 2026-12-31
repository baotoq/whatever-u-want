import { bandsOver500k, priceBands, type PlaceStatus, type PriceBand } from "@/lib/places";

export const statusFilters = ["want_to_try", "been_there"] as const satisfies readonly PlaceStatus[];

export const distanceLimits = [1, 3, 5] as const;
export type DistanceLimit = (typeof distanceLimits)[number];

export type PlaceFilters = {
  q: string;
  status: PlaceStatus[];
  tag: string[];
  area: string;
  price: PriceBand[];
  regular: boolean;
  includeBlacklisted: boolean;
  withinKm: DistanceLimit | null;
};

export const emptyFilters: PlaceFilters = {
  q: "",
  status: [],
  tag: [],
  area: "",
  price: [],
  regular: false,
  includeBlacklisted: false,
  withinKm: null,
};

export function filtersFromParams(params: URLSearchParams): PlaceFilters {
  const prices = params.getAll("price");
  return {
    q: params.get("q") ?? "",
    status: params.getAll("status").filter((s): s is PlaceStatus => (statusFilters as readonly string[]).includes(s)),
    tag: params.getAll("tag"),
    area: params.get("area") ?? "",
    price: priceBands.filter((band) => prices.includes(band) || (prices.includes("over_500k") && bandsOver500k.includes(band))),
    regular: params.get("regular") === "true",
    includeBlacklisted: params.get("includeBlacklisted") === "true",
    withinKm: distanceLimits.find((km) => String(km) === params.get("withinKm")) ?? null,
  };
}

export function filtersToParams(f: PlaceFilters): URLSearchParams {
  const params = new URLSearchParams();
  if (f.q.trim()) params.set("q", f.q.trim());
  f.status.forEach((s) => params.append("status", s));
  f.tag.forEach((t) => params.append("tag", t));
  if (f.area.trim()) params.set("area", f.area.trim());
  f.price.forEach((p) => params.append("price", p));
  if (f.regular) params.set("regular", "true");
  if (f.withinKm) params.set("withinKm", String(f.withinKm));
  if (f.includeBlacklisted) params.set("includeBlacklisted", "true");
  return params;
}

export function sheetFilterCount(f: PlaceFilters): number {
  return f.status.length + f.tag.length + f.price.length + (f.area.trim() ? 1 : 0) + (f.withinKm ? 1 : 0) + (f.regular ? 1 : 0);
}

export function hasAnyFilter(f: PlaceFilters): boolean {
  return f.q.trim() !== "" || sheetFilterCount(f) > 0;
}

export function toggle<T>(list: T[], item: T): T[] {
  return list.includes(item) ? list.filter((x) => x !== item) : [...list, item];
}
