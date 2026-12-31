import type { Partner } from "@/lib/api";
import type { Kind } from "@/lib/kinds";

export const priceBands = ["under_100k", "from_100k_to_200k", "from_200k_to_500k", "from_500k_to_1m", "from_1m_to_2m", "over_2m"] as const;
export const bandsOver500k: readonly PriceBand[] = ["from_500k_to_1m", "from_1m_to_2m", "over_2m"];
// over_500k is only on places saved before the bands above it existed; it can no longer be picked.
export type PriceBand = (typeof priceBands)[number] | "over_500k";

export type PlaceStatus = "want_to_try" | "been_there" | "blacklisted";

export type Tag = { id: string; name: string };
export type TagWithCount = Tag & { placeCount: number };

export type LongUnpicked = { days: number; neverPicked: boolean };

export type Place = {
  id: string;
  kind?: Kind;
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
  branches?: Branch[];
  ratings: Rating[];
  picture: string | null;
  ownPicture?: string | null;
  autoFilled?: ("tags" | "area")[];
  turnedDownOften?: number | null;
  regular?: boolean;
};

export const levels = ["want_to_try", "been_there", "regular"] as const;
export type Level = (typeof levels)[number];

export function levelOf(place: { status: PlaceStatus; regular?: boolean }): Level | "blacklisted" {
  return place.regular && place.status !== "blacklisted" ? "regular" : place.status;
}

export type Point = { lat: number; lng: number };

export type Position = Point & { exact: boolean; by: Partner | null };

export const ratings = ["good", "ok", "bad"] as const;
export type RatingValue = (typeof ratings)[number];
export type Rating = { by: Partner; value: RatingValue };

export const ratingFaces: Record<RatingValue, string> = { good: "😋", ok: "😐", bad: "😖" };

export function lovedByBoth(place: Place) {
  return (place.ratings ?? []).filter((r) => r.value === "good").length === 2;
}

export type PickRef = { by: Partner; at: string };

export type Meal = "lunch" | "dinner";

export type Pick = PickRef & { id: string; place: Place; agreedAt: string | null; meal: Meal | null };

export type SuggestResult = { place: Place | null; poolSize: number; remaining: number };

/** An address of the place besides its first one, which is on the place itself. */
export type Branch = { id: string; area: string; mapsUrl: string; position: Position | null };

/** `key` tells the rows of a form apart and is not sent. */
export type BranchInput = {
  key: string;
  id?: string;
  area: string;
  mapsUrl: string;
  mapsPlaceId?: string;
  position?: Point | null;
};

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
  branches: BranchInput[];
};

export type Duplicate = { id: string; name: string; status: PlaceStatus; removedAt: string | null };

export const limits = {
  name: 120,
  dishes: 300,
  area: 60,
  mapsUrl: 2000,
  note: 1000,
  tag: 30,
  branches: 20,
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
