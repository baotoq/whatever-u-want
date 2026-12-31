import { spotsOf } from "@/lib/branches";
import type { PlaceFilters } from "@/lib/filters";
import { kindOf, type Kind } from "@/lib/kinds";
import { bandsOver500k, type Place, type PriceBand } from "@/lib/places";

export function fold(s: string) {
  return s
    .normalize("NFD")
    .replace(/\p{Mn}/gu, "")
    .replace(/[đĐ]/g, "d")
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .join(" ");
}

function matchesPrice(band: PriceBand | null, wanted: PriceBand[]) {
  if (!band) return false;
  return wanted.includes(band) || (band === "over_500k" && wanted.some((w) => bandsOver500k.includes(w)));
}

export function filterSnapshot(places: Place[], f: PlaceFilters, kind: Kind): Place[] {
  const tagKeys = f.tag.map(fold);
  const areaKey = fold(f.area);
  const queryKey = fold(f.q);
  return places.filter((p) => {
    if (kindOf(p) !== kind) return false;
    const regular = f.regular && p.regular && p.status !== "blacklisted";
    if (f.status.length > 0 || f.regular) {
      if (!f.status.includes(p.status) && !regular) return false;
    } else if (!f.includeBlacklisted && p.status === "blacklisted") {
      return false;
    }
    const placeTags = p.tags.map((t) => fold(t.name));
    if (!tagKeys.every((k) => placeTags.includes(k))) return false;
    if (areaKey && !spotsOf(p).some((s) => fold(s.area) === areaKey)) return false;
    if (f.price.length > 0 && !matchesPrice(p.priceBand, f.price)) return false;
    if (queryKey && !fold(p.name).includes(queryKey) && !fold(p.dishes).includes(queryKey)) return false;
    return true;
  });
}
