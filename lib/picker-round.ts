import type { Partner } from "@/lib/api";
import type { Craving } from "@/lib/cravings";
import { emptyFilters, filtersFromParams, filtersToParams, type PlaceFilters } from "@/lib/filters";

const storageKey = "wuw.picker.round";
const filtersStorageKey = "wuw.picker.filters";

export type Skip = { placeId: string; placeName: string; skippedBy: Partner };

export type Round = {
  day: string;
  filtersKey: string;
  history: Skip[];
  currentId: string | null;
};

export function localDay(now = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

export function newRound(filtersKey: string): Round {
  return { day: localDay(), filtersKey, history: [], currentId: null };
}

export function loadRound(filtersKey: string): Round {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(storageKey) ?? "null");
    if (isRound(saved) && saved.day === localDay() && saved.filtersKey === filtersKey) {
      return saved;
    }
  } catch {}
  return newRound(filtersKey);
}

export function saveRound(round: Round) {
  localStorage.setItem(storageKey, JSON.stringify(round));
}

export function loadPickerFilters(): PlaceFilters {
  const saved = localStorage.getItem(filtersStorageKey);
  return saved === null ? emptyFilters : pickerFilters(filtersFromParams(new URLSearchParams(saved)));
}

export function savePickerFilters(filters: PlaceFilters) {
  localStorage.setItem(filtersStorageKey, filtersKeyOf(filters));
}

export function pickerFilters(filters: PlaceFilters): PlaceFilters {
  return { ...filters, q: "", includeBlacklisted: false };
}

export function filtersKeyOf(filters: PlaceFilters): string {
  return filtersToParams(pickerFilters(filters)).toString();
}

export function roundKeyOf(filters: PlaceFilters, craving: Craving | null): string {
  return craving ? `${craving}?${filtersKeyOf(filters)}` : filtersKeyOf(filters);
}

export function showPlace(round: Round, placeId: string): Round {
  return { ...round, currentId: placeId };
}

export function skipCurrent(round: Round, placeName: string, skippedBy: Partner): Round {
  if (!round.currentId) {
    return round;
  }
  return {
    ...round,
    history: [...round.history, { placeId: round.currentId, placeName, skippedBy }],
    currentId: null,
  };
}

export function undoSkip(round: Round): Round {
  const last = round.history.at(-1);
  if (!last) {
    return round;
  }
  return { ...round, history: round.history.slice(0, -1), currentId: last.placeId };
}

export function excludedIds(round: Round): string[] {
  const ids = round.history.map((s) => s.placeId);
  return round.currentId ? [...ids, round.currentId] : ids;
}

function isRound(value: unknown): value is Round {
  if (typeof value !== "object" || value === null) {
    return false;
  }
  const r = value as Record<string, unknown>;
  return (
    typeof r.day === "string" &&
    typeof r.filtersKey === "string" &&
    (r.currentId === null || typeof r.currentId === "string") &&
    Array.isArray(r.history) &&
    r.history.every(isSkip)
  );
}

function isSkip(value: unknown): value is Skip {
  if (typeof value !== "object" || value === null) {
    return false;
  }
  const s = value as Record<string, unknown>;
  const by = s.skippedBy as Record<string, unknown> | null;
  return (
    typeof s.placeId === "string" &&
    typeof s.placeName === "string" &&
    typeof by === "object" &&
    by !== null &&
    typeof by.id === "number" &&
    typeof by.displayName === "string"
  );
}

export function clearPickerState() {
  localStorage.removeItem(storageKey);
  localStorage.removeItem(filtersStorageKey);
}
