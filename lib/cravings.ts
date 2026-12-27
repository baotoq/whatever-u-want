import { filtersToParams, type PlaceFilters } from "@/lib/filters";

export const cravings = ["soup", "rice", "light", "hearty", "spicy", "sweet"] as const;
export type Craving = (typeof cravings)[number];

export function cravingFromParams(params: URLSearchParams): Craving | null {
  return cravings.find((c) => c === params.get("craving")) ?? null;
}

export function cravingHref(craving: Craving, filters?: PlaceFilters) {
  const params = filters ? filtersToParams(filters) : new URLSearchParams();
  params.set("craving", craving);
  return `/pick?${params}`;
}
