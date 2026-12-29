import { mergeBranches, sameBranches } from "@/lib/branches";
import type { PlaceInput, Point } from "@/lib/places";

/** What was typed in a place form but not saved, and what the form held before that. */
export type Draft = {
  base: PlaceInput;
  values: PlaceInput;
  mapsPlaceId?: string;
  position: Point | null;
  keepPosition: boolean;
};

const keyPrefix = "wuw.draft.";
const keyFor = (placeId: string | undefined) => keyPrefix + (placeId ?? "new");

export function sameInput(a: PlaceInput, b: PlaceInput) {
  return (Object.keys(a) as (keyof PlaceInput)[]).every((field) =>
    field === "tags"
      ? a.tags.join("\n") === b.tags.join("\n")
      : field === "branches"
        ? sameBranches(a.branches, b.branches)
        : a[field] === b[field],
  );
}

export function readDraft(placeId: string | undefined): Draft | null {
  try {
    const draft = JSON.parse(localStorage.getItem(keyFor(placeId)) ?? "null") as Draft | null;
    return draft && Array.isArray(draft.base?.tags) && Array.isArray(draft.values?.tags) ? draft : null;
  } catch {
    return null;
  }
}

export function saveDraft(placeId: string | undefined, draft: Draft) {
  try {
    localStorage.setItem(keyFor(placeId), JSON.stringify(draft));
  } catch {}
}

export function dropDraft(placeId: string | undefined) {
  try {
    localStorage.removeItem(keyFor(placeId));
  } catch {}
}

export function dropAllDrafts() {
  try {
    for (const key of Object.keys(localStorage)) if (key.startsWith(keyPrefix)) localStorage.removeItem(key);
  } catch {}
}

/** Puts only what was changed on top of the place as it is now, so that the other partner's newer changes stay. */
export function applyDraft({ base, values }: Draft, now: PlaceInput): PlaceInput {
  const next = { ...now };
  for (const field of ["name", "dishes", "area", "mapsUrl", "note"] as const) {
    if (values[field] !== base[field]) next[field] = values[field];
  }
  if (values.priceBand !== base.priceBand) next.priceBand = values.priceBand;
  const kept = now.tags.filter((tag) => !base.tags.includes(tag) || values.tags.includes(tag));
  next.tags = [...kept, ...values.tags.filter((tag) => !base.tags.includes(tag) && !kept.includes(tag))];
  next.branches = mergeBranches(base.branches ?? [], values.branches ?? [], now.branches);
  return next;
}
