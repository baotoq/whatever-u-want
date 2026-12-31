import { api } from "@/lib/api";
import type { Cinema, CinemaInput, Trait } from "@/lib/cinemas";
import type { Kind } from "@/lib/kinds";
import { looksLikeMapsLink, type LinkMatch } from "@/lib/maps-lookup";
import type { Place } from "@/lib/places";
import { findTikTokLink } from "@/lib/tiktok-lookup";

export type QuickAddReason = "no_link" | "not_one_place" | "unreachable";

export type DraftPlace = {
  name: string;
  area: string | null;
  dishes: string | null;
  mapsUrl?: string | null;
  note?: string | null;
  tags: string[];
};

/** What a link can be saved as. */
export const targets = ["food", "shopping", "cinema"] as const;
export type Target = (typeof targets)[number];

/** What a link gives. Nothing is saved yet; `place` goes back as it came, with what the partner changed. */
export type LinkDraft = {
  place: DraftPlace | null;
  guessedName: boolean;
  cover: string;
  suggestions: string[];
  shopSuggestions: string[];
  matches: LinkMatch[];
  cinemas: Pick<Cinema, "id" | "name">[];
  reason: QuickAddReason | null;
};

const timeoutMs = 15_000;
const maxText = 4000;

export function hasUsableLink(text: string) {
  return looksLikeMapsLink(text) || findTikTokLink(text) !== null;
}

export function readLink(text: string): Promise<LinkDraft> {
  return api<LinkDraft>("/api/quick-add/read", { method: "POST", body: { text: text.slice(0, maxText) }, timeoutMs });
}

export function saveDraft(place: DraftPlace & { kind: Kind }, cover: string, keepTags: boolean): Promise<Place> {
  return api<Place>("/api/quick-add/save", { method: "POST", body: { place, cover, keepTags }, timeoutMs });
}

export function saveCinema({ name, area, mapsUrl, note }: DraftPlace, traits: Trait[]): Promise<Cinema> {
  const body: CinemaInput = { name, area: area ?? "", mapsUrl: mapsUrl ?? "", traits, note: note ?? "" };
  return api<Cinema>("/api/cinemas", { method: "POST", body, timeoutMs });
}

export async function readClipboard(): Promise<string> {
  try {
    return await navigator.clipboard.readText();
  } catch {
    return "";
  }
}
