import { api, ApiError, type Partner } from "@/lib/api";
import type { Kind } from "@/lib/kinds";
import { formatDate, type Messages } from "@/lib/messages";
import type { Place, PlaceStatus, Point } from "@/lib/places";
import { findTikTokLink } from "@/lib/tiktok-lookup";

export type LinkMatch = {
  id: string;
  kind?: Kind;
  name: string;
  status: PlaceStatus;
  removedAt: string | null;
  blacklist?: { by: Partner; reason: string };
};

export type LookupReason = "not_maps" | "not_a_place" | "unreachable" | "outside_area";

export type MapsLookup = {
  link: string | null;
  name: string | null;
  area: string | null;
  mapsPlaceId: string | null;
  position: Point | null;
  matches: LinkMatch[];
  reason: LookupReason | null;
};

const mapsLink = /https:\/\/(maps\.app\.goo\.gl\/|goo\.gl\/maps|maps\.google\.com[/?]|(www\.)?google\.com(\.vn)?\/maps)/i;

export function looksLikeMapsLink(text: string): boolean {
  return mapsLink.test(text);
}

export function mapsHref({ mapsUrl, name, area }: Pick<Place, "mapsUrl" | "name" | "area">): string {
  if (mapsUrl && !findTikTokLink(mapsUrl)) return mapsUrl;
  const query = new URLSearchParams({ api: "1", query: [name, area].filter(Boolean).join(", ") });
  return `https://www.google.com/maps/search/?${query}`;
}

export function lookupMapsLink(text: string, placeId?: string): Promise<MapsLookup> {
  return api<MapsLookup>("/api/maps/lookup", { method: "POST", body: { text, ...(placeId ? { placeId } : {}) } });
}

type Fillable = { name: string; area: string };
export type Filled = Partial<Fillable>;

export function applyLookup(values: Fillable, filled: Filled, result: MapsLookup): { values: Fillable; filled: Filled } {
  const nextValues = { ...values };
  const nextFilled: Filled = {};
  for (const field of ["name", "area"] as const) {
    const current = values[field].trim();
    const untouched = current === "" || current === filled[field];
    const incoming = result[field];
    if (!untouched) continue;
    if (incoming) {
      nextValues[field] = incoming;
      nextFilled[field] = incoming;
    } else if (filled[field] !== undefined) {
      nextValues[field] = "";
    }
  }
  return { values: nextValues, filled: nextFilled };
}

export function lookupFailure(t: Messages, e: unknown): string {
  if (e instanceof ApiError && e.status === 429) {
    const retryAt = (e.body as { retryAt?: string } | undefined)?.retryAt;
    const time = retryAt ? formatDate(t, retryAt, { hour: "2-digit", minute: "2-digit" }) : "";
    return t.link.tooMany(time);
  }
  return t.link.failed;
}
