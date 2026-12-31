import { api } from "@/lib/api";
import { looksLikeMapsLink, type LinkMatch } from "@/lib/maps-lookup";
import type { Place } from "@/lib/places";
import { findTikTokLink } from "@/lib/tiktok-lookup";

export type QuickAddReason = "no_link" | "not_one_place" | "unreachable";

export type DraftPlace = {
  name: string;
  area: string | null;
  dishes: string | null;
  tags: string[];
};

/** What a link gives. Nothing is saved yet; `place` goes back as it came, with what the partner changed. */
export type LinkDraft = {
  place: DraftPlace | null;
  guessedName: boolean;
  cover: string;
  suggestions: string[];
  matches: LinkMatch[];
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

export function saveDraft(place: DraftPlace, cover: string, keepTags: boolean): Promise<Place> {
  return api<Place>("/api/quick-add/save", { method: "POST", body: { place, cover, keepTags }, timeoutMs });
}

export async function readClipboard(): Promise<string> {
  try {
    return await navigator.clipboard.readText();
  } catch {
    return "";
  }
}
