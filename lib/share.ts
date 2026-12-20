import { looksLikeMapsLink } from "@/lib/maps-lookup";
import { limits, type PlaceInput } from "@/lib/places";

export type SharedContent = { title: string; text: string; url: string };

export type ShareValues = {
  name: string;
  mapsUrl: string;
  note: string;
  truncated: boolean;
  noLink: boolean;
};

const shareKey = "wuw.share";
const draftKey = "wuw.place-draft";
const shareMaxAgeMs = 24 * 60 * 60 * 1000;
const linkPattern = /https?:\/\/[^\s<>"']+/g;
const trailingPunctuation = /[.,;:!?)\]}'"…]+$/;
const hasLetterOrDigit = /[\p{L}\p{N}]/u;

const size = (s: string) => s.length;

function cut(s: string, max: number) {
  if (size(s) <= max) return s;
  let out = "";
  for (const ch of s) {
    if (size(out) + size(ch) > max - 1) break;
    out += ch;
  }
  return `${out.trimEnd()}…`;
}

function findLinks(s: string) {
  return [...s.matchAll(linkPattern)].map((m) => m[0].replace(trailingPunctuation, ""));
}

function withoutLinks(s: string) {
  return s
    .split("\n")
    .map((line) => line.replace(linkPattern, "").trim())
    .filter((line) => line !== "");
}

export function parseShare({ title, text, url }: SharedContent): ShareValues {
  const combined = [text, url].filter(Boolean).join("\n");
  const links = [...new Set(findLinks([title, combined].filter(Boolean).join("\n")))];
  const mapsUrl = links.find(looksLikeMapsLink) ?? "";
  const otherLinks = links.filter((l) => l !== mapsUrl);
  const cleanTitle = title.trim() && findLinks(title).length === 0 ? title.trim() : "";

  const lines = withoutLinks(text);
  let name = "";
  let nameLine = -1;
  if (mapsUrl) {
    const before = withoutLinks(combined.slice(0, combined.indexOf(mapsUrl)));
    if (before.length > 0 && hasLetterOrDigit.test(before[0])) {
      name = before[0];
      nameLine = lines.indexOf(before[0]);
    } else if (hasLetterOrDigit.test(cleanTitle)) {
      name = cleanTitle;
    }
  }

  const noteLines = lines.filter((_, i) => i !== nameLine);
  if (!mapsUrl && cleanTitle && !noteLines.includes(cleanTitle)) noteLines.unshift(cleanTitle);

  let truncated = false;
  if (size(name) > limits.name) {
    name = cut(name, limits.name);
    truncated = true;
  }

  const keptLinks = [...otherLinks];
  while (keptLinks.length > 0 && size(keptLinks.join("\n")) > limits.note) {
    keptLinks.pop();
    truncated = true;
  }
  const linkBlock = keptLinks.join("\n");
  let textBlock = noteLines.join("\n");
  const room = limits.note - size(linkBlock) - (linkBlock && textBlock ? 1 : 0);
  if (size(textBlock) > room) {
    textBlock = room > 1 ? cut(textBlock, room) : "";
    truncated = true;
  }
  const note = [textBlock, linkBlock].filter(Boolean).join("\n");

  return { name, mapsUrl, note, truncated, noLink: links.length === 0 };
}

function local() {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null;
  }
}

function session() {
  try {
    return typeof window === "undefined" ? null : window.sessionStorage;
  } catch {
    return null;
  }
}

type StoredShare = SharedContent & { receivedAt: number };

function readShare(): StoredShare | null {
  try {
    const stored = JSON.parse(local()?.getItem(shareKey) ?? "null") as StoredShare | null;
    if (stored && Date.now() - stored.receivedAt < shareMaxAgeMs) return stored;
  } catch {}
  local()?.removeItem(shareKey);
  return null;
}

export function savePendingShare(share: StoredShare) {
  local()?.setItem(shareKey, JSON.stringify(share));
}

export function hasPendingShare() {
  return readShare() !== null;
}

export function peekPendingShare(): SharedContent | null {
  const share = readShare();
  return share && { title: share.title ?? "", text: share.text ?? "", url: share.url ?? "" };
}

export function clearPendingShare() {
  local()?.removeItem(shareKey);
}

export function saveDraft(values: PlaceInput) {
  session()?.setItem(draftKey, JSON.stringify(values));
}

export function clearDraft() {
  session()?.removeItem(draftKey);
}

export function readDraft(): PlaceInput | null {
  try {
    const draft = JSON.parse(session()?.getItem(draftKey) ?? "null") as PlaceInput | null;
    if (!draft) return null;
    const typed =
      [draft.name, draft.dishes, draft.area, draft.mapsUrl, draft.note].some((v) => v?.trim()) ||
      draft.tags.length > 0 ||
      Boolean(draft.priceBand);
    return typed ? draft : null;
  } catch {
    return null;
  }
}
