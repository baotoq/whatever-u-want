import type { Branch, BranchInput, Place, PlaceInput } from "@/lib/places";

export type Spot = Omit<Branch, "id"> & { id: string | null };

type Placed = Pick<Place, "area" | "mapsUrl" | "position" | "branches">;

/** Every address of a place, its first one first. */
export function spotsOf({ area, mapsUrl, position, branches = [] }: Placed): Spot[] {
  return [{ id: null, area, mapsUrl, position }, ...branches].filter(
    (s) => branches.length === 0 || s.area || s.mapsUrl || s.position,
  );
}

export function hasMapsLink(place: Placed) {
  return spotsOf(place).some((s) => s.mapsUrl);
}

const areasShown = 2;

export function areaLabel(place: Placed): string {
  const areas = [...new Set(spotsOf(place).map((s) => s.area).filter(Boolean))];
  const more = areas.length - areasShown;
  return areas.slice(0, areasShown).join(", ") + (more > 0 ? ` +${more}` : "");
}

export function toBranchInputs(place: Place): BranchInput[] {
  return (place.branches ?? []).map(({ id, area, mapsUrl }) => ({ key: id, id, area, mapsUrl }));
}

export function toPlaceBody(input: PlaceInput) {
  return {
    ...input,
    branches: input.branches.map(({ id, area, mapsUrl, mapsPlaceId, position }) => ({ id, area, mapsUrl, mapsPlaceId, position })),
  };
}

export function sameBranch(a: BranchInput | undefined, b: BranchInput | undefined) {
  return a?.id === b?.id && a?.area === b?.area && a?.mapsUrl === b?.mapsUrl;
}

export function sameBranches(a: BranchInput[], b: BranchInput[]) {
  return a.length === b.length && a.every((branch, i) => sameBranch(branch, b[i]));
}

/** Puts the changes made between `base` and `values` on top of the branches as they are now. */
export function mergeBranches(base: BranchInput[], values: BranchInput[], now: BranchInput[]): BranchInput[] {
  const find = (list: BranchInput[], id?: string) => list.find((b) => b.id === id);
  const kept = now.flatMap((branch) => {
    const before = find(base, branch.id);
    const after = find(values, branch.id);
    if (before && !after) return [];
    return after && !sameBranch(before, after) ? [after] : [branch];
  });
  return [...kept, ...values.filter((b) => b.id === undefined)];
}
