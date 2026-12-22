export const queryKeys = {
  me: ["auth", "me"] as const,
  places: (filters: Record<string, unknown> = {}) => ["places", filters] as const,
  checkName: (name: string) => ["places", "check-name", name] as const,
  place: (id: string) => ["place", id] as const,
  placePhotos: (id: string) => ["picks", "photos", id] as const,
  removedPlaces: ["places", "removed"] as const,
  missedPlaces: ["places", "missed"] as const,
  tags: ["tags"] as const,
  areas: (q: string) => ["areas", q] as const,
  todayPick: ["places", "today-pick"] as const,
  history: ["picks", "history"] as const,
  summary: (month: string) => ["picks", "summary", month] as const,
};
