import type { Kind } from "@/lib/kinds";

export const queryKeys = {
  me: ["auth", "me"] as const,
  places: (filters: Record<string, unknown>, kind: Kind) => ["places", kind, filters] as const,
  checkName: (name: string, kind: Kind) => ["places", "check-name", kind, name] as const,
  place: (id: string) => ["place", id] as const,
  placePhotos: (id: string) => ["picks", "photos", id] as const,
  removedPlaces: ["places", "removed"] as const,
  missedPlaces: ["places", "missed"] as const,
  tags: ["tags"] as const,
  tagsOf: (kind: Kind) => ["tags", "of", kind] as const,
  tagTaste: ["tags", "taste"] as const,
  shareKey: ["share-key"] as const,
  reviewers: ["reviewers"] as const,
  cinemas: ["cinemas"] as const,
  cinema: (id: string) => ["cinemas", id] as const,
  areas: (q: string) => ["areas", q] as const,
  today: ["places", "today"] as const,
  todayPick: ["places", "today-pick"] as const,
  history: ["picks", "history"] as const,
  summary: (month: string) => ["picks", "summary", month] as const,
};
