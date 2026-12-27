import type { Partner } from "@/lib/api";

export const priceBands = ["under_100k", "from_100k_to_200k", "from_200k_to_500k", "over_500k"] as const;
export type PriceBand = (typeof priceBands)[number];

export const priceBandLabels: Record<PriceBand, string> = {
  under_100k: "Dưới 100k",
  from_100k_to_200k: "100k – 200k",
  from_200k_to_500k: "200k – 500k",
  over_500k: "Trên 500k",
};

export type PlaceStatus = "want_to_try" | "been_there" | "blacklisted";

export const statusLabels: Record<PlaceStatus, string> = {
  want_to_try: "Muốn thử",
  been_there: "Đã đi",
  blacklisted: "Đã chê",
};

export type Tag = { id: string; name: string };
export type TagWithCount = Tag & { placeCount: number };

export type LongUnpicked = { days: number; neverPicked: boolean };

export type Place = {
  id: string;
  name: string;
  dishes: string;
  area: string;
  priceBand: PriceBand | null;
  mapsUrl: string;
  note: string;
  status: PlaceStatus;
  tags: Tag[];
  blacklist: { by: Partner; at: string; reason: string; previousStatus: PlaceStatus } | null;
  createdBy: Partner;
  createdAt: string;
  updatedBy: Partner;
  updatedAt: string;
  removedAt: string | null;
  lastPick: PickRef | null;
  longUnpicked: LongUnpicked | null;
  position: Position | null;
  ratings: Rating[];
  picture: string | null;
  autoFilled?: ("tags" | "area")[];
  turnedDownOften?: number | null;
  regular?: boolean;
};

export type Point = { lat: number; lng: number };

export type Position = Point & { exact: boolean; by: Partner | null };

export const ratings = ["good", "ok", "bad"] as const;
export type RatingValue = (typeof ratings)[number];
export type Rating = { by: Partner; value: RatingValue };

export const ratingFaces: Record<RatingValue, { face: string; label: string }> = {
  good: { face: "😋", label: "Ngon" },
  ok: { face: "😐", label: "Tạm" },
  bad: { face: "😖", label: "Dở" },
};

export function lovedByBoth(place: Place) {
  return (place.ratings ?? []).filter((r) => r.value === "good").length === 2;
}

export type PickRef = { by: Partner; at: string };

export type Meal = "lunch" | "dinner";

export type Pick = PickRef & { id: string; place: Place; agreedAt: string | null; meal: Meal | null };

export type SuggestResult = { place: Place | null; poolSize: number; remaining: number };

export type PlaceInput = {
  name: string;
  dishes: string;
  area: string;
  priceBand: PriceBand | "";
  mapsUrl: string;
  mapsPlaceId?: string;
  position?: Point | null;
  dropPosition?: boolean;
  note: string;
  tags: string[];
};

export type Duplicate = { id: string; name: string; status: PlaceStatus; removedAt: string | null };

export const limits = {
  name: 120,
  dishes: 300,
  area: 60,
  mapsUrl: 2000,
  note: 1000,
  tag: 30,
} as const;

export function isWebUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return (url.protocol === "http:" || url.protocol === "https:") && url.host !== "";
  } catch {
    return false;
  }
}

export function placeHref(id: string) {
  return `/place?id=${encodeURIComponent(id)}`;
}
