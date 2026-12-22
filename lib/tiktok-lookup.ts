import { api } from "@/lib/api";
import type { LinkMatch } from "@/lib/maps-lookup";
import { limits, type PlaceInput } from "@/lib/places";
import { fold, shorten } from "@/lib/text";

export type TikTokReason = "not_tiktok" | "not_a_post" | "unreachable" | "no_caption" | "nothing_found";

export type TikTokLookup = {
  link: string | null;
  caption: string | null;
  name: string | null;
  dishes: string | null;
  area: string | null;
  areasFound: string[];
  tags: string[];
  matches: LinkMatch[];
  reason: TikTokReason | null;
};

export type LinkField = "mapsUrl" | "note";
export type TikTokFilled = { name?: string; dishes?: string; area?: string; note?: string; tags: string[] };

const tiktokLink = /https:\/\/((www|m|vt|vm)\.)?tiktok\.com\/[^\s<>"']+/i;
const trailingPunctuation = /[.,;:!?)\]}]+$/;

export function findTikTokLink(text: string): string | null {
  return tiktokLink.exec(text)?.[0].replace(trailingPunctuation, "") ?? null;
}

function withoutLink(note: string) {
  return note.replace(tiktokLink, "").trim();
}

export function lookupTikTokLink(text: string, placeId?: string): Promise<TikTokLookup> {
  return api<TikTokLookup>("/api/tiktok/lookup", { method: "POST", body: { text, ...(placeId ? { placeId } : {}) } });
}

export function applyTikTok(
  values: PlaceInput,
  filled: TikTokFilled,
  result: TikTokLookup,
  field: LinkField,
  pasted: string,
): { values: PlaceInput; filled: TikTokFilled; shortened: boolean } {
  const next = { ...values };
  const nextFilled: TikTokFilled = { tags: [] };
  const link = result.link ?? pasted;

  for (const key of ["name", "dishes", "area"] as const) {
    if (values[key].trim() !== "" && values[key] !== filled[key]) continue;
    next[key] = result[key] ?? "";
    if (result[key]) nextFilled[key] = result[key];
  }

  const kept = values.tags.filter((t) => !filled.tags.includes(t));
  const added = result.tags.filter((t) => !kept.some((k) => fold(k) === fold(t)));
  next.tags = [...kept, ...added];
  nextFilled.tags = added;

  if (field === "mapsUrl") next.mapsUrl = link;
  let shortened = false;
  const words = withoutLink(values.note);
  const noteIsOurs = words === "" || (filled.note !== undefined && words === withoutLink(filled.note));
  if (noteIsOurs && result.caption) {
    const caption = shorten(result.caption, limits.note - link.length - 1);
    shortened = caption !== result.caption;
    next.note = `${caption}\n${link}`;
    nextFilled.note = next.note;
  } else if (noteIsOurs && filled.note !== undefined) {
    next.note = field === "note" ? link : "";
  } else {
    const replaced = values.note.replace(pasted, () => link);
    if (replaced.length <= limits.note) next.note = replaced;
  }
  return { values: next, filled: nextFilled, shortened };
}
