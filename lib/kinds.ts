export const kinds = ["food", "shopping"] as const;
export type Kind = (typeof kinds)[number];

type KindOptions = {
  /** The page with the list of these places. */
  list: string;
  /** Whether they go there for a meal: dishes, locking in, ratings and suggestions are about meals only. */
  meals: boolean;
  emoji: string;
};

export const kindOptions: Record<Kind, KindOptions> = {
  food: { list: "/", meals: true, emoji: "🍽️" },
  shopping: { list: "/shopping", meals: false, emoji: "🛍️" },
};

/** Places stored on the phone before there were kinds have none. */
export function kindOf(place: { kind?: Kind }): Kind {
  return place.kind ?? "food";
}

export function kindFromParams(params: { get(name: string): string | null }): Kind {
  return kinds.find((k) => k === params.get("kind")) ?? "food";
}

export function withKind(path: string, kind: Kind) {
  return kind === "food" ? path : `${path}?kind=${kind}`;
}
