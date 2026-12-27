import { filtersToParams, type PlaceFilters } from "@/lib/filters";

export const cravingEmoji = {
  soup: "🍜",
  rice: "🍚",
  light: "🥟",
  hearty: "🍖",
  grill: "🔥",
  seafood: "🦐",
  japanese: "🍣",
  korean: "🍲",
  spicy: "🌶️",
  vegetarian: "🥬",
  sweet: "🍨",
  coffee: "☕",
} as const;
export type Craving = keyof typeof cravingEmoji;
export const cravings = Object.keys(cravingEmoji) as Craving[];

export function cravingFromParams(params: URLSearchParams): Craving | null {
  return cravings.find((c) => c === params.get("craving")) ?? null;
}

export function cravingHref(craving: Craving, filters?: PlaceFilters) {
  const params = filters ? filtersToParams(filters) : new URLSearchParams();
  params.set("craving", craving);
  return `/pick?${params}`;
}
