import { api } from "@/lib/api";
import { looksLikeMapsLink, type LinkMatch } from "@/lib/maps-lookup";
import type { Place } from "@/lib/places";
import { findTikTokLink } from "@/lib/tiktok-lookup";

export type QuickAddReason = "no_link" | "not_one_place" | "unreachable";

export type QuickAddResult = {
  place: Place | null;
  guessedName: boolean;
  matches: LinkMatch[];
  reason: QuickAddReason | null;
};

const timeoutMs = 15_000;
const maxText = 4000;

export function hasUsableLink(text: string) {
  return looksLikeMapsLink(text) || findTikTokLink(text) !== null;
}

export function quickAdd(text: string, force = false): Promise<QuickAddResult> {
  return api<QuickAddResult>("/api/quick-add", {
    method: "POST",
    body: { text: text.slice(0, maxText), ...(force ? { force } : {}) },
    timeoutMs,
  });
}

export async function readClipboard(): Promise<string> {
  try {
    return await navigator.clipboard.readText();
  } catch {
    return "";
  }
}
