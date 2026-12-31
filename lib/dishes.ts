import listed from "@/internal/tiktoklink/dishes.json";
import type { Place } from "@/lib/places";
import { collapseSpaces, fold } from "@/lib/text";

type Dish = { name: string; tags: string[] };

/** Other spellings the TikTok reader must know, but nobody needs to pick from. */
const respelled = new Set(["tteokbokki", "dim sum", "hamburger", "beefsteak", "spaghetti"]);

export const dishes: Dish[] = listed.filter((d) => !respelled.has(d.name));

/** Offered first while nothing is known about the place. */
const popular = [
  "phở bò",
  "bún bò huế",
  "cơm tấm",
  "bún chả",
  "bún đậu mắm tôm",
  "bánh mì",
  "hủ tiếu",
  "mì quảng",
  "bánh xèo",
  "bún riêu",
  "lẩu thái",
  "gà rán",
  "ốc",
  "bò né",
  "pizza",
  "sushi",
  "trà sữa",
  "cà phê muối",
];

const sameName = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();
export const hasDish = (names: string[], name: string) => names.some((n) => sameName(n, name));

export function splitDishes(value: string): string[] {
  const names: string[] = [];
  for (const part of value.split(/[,\n]/)) {
    const name = collapseSpaces(part);
    if (name !== "" && !hasDish(names, name)) names.push(name);
  }
  return names;
}

export const joinDishes = (names: string[]) => names.join(", ");

/** The known dish that was meant, also when it was typed without accents; otherwise the text as it is. */
export function knownDish(text: string, known: string[]): string {
  const clean = collapseSpaces(text);
  const exact = known.find((name) => sameName(name, clean));
  if (exact) return exact;
  const key = fold(clean);
  return (clean.toLowerCase() === key && known.find((name) => fold(name) === key)) || clean;
}

/** How many saved places have each dish. */
export function countDishes(places: Pick<Place, "dishes">[]): Map<string, number> {
  const counts = new Map<string, number>();
  const spelling = new Map<string, string>();
  for (const { dishes } of places) {
    for (const name of splitDishes(dishes)) {
      const key = name.toLowerCase();
      if (!spelling.has(key)) spelling.set(key, dishByName.get(key) ?? name);
      const shown = spelling.get(key)!;
      counts.set(shown, (counts.get(shown) ?? 0) + 1);
    }
  }
  return counts;
}

const dishByName = new Map(dishes.map((d) => [d.name.toLowerCase(), d.name]));
const tagsByName = new Map(dishes.map((d) => [d.name, d.tags.map(fold)]));

/** How much of the dish, from its first word, is in the name of the place. The whole dish beats any part. */
function inPlaceName(dish: string, placeName: string): number {
  const lower = collapseSpaces(placeName.toLowerCase());
  const accents = lower !== fold(placeName);
  const name = ` ${lower.replace(/[^\p{L}\p{M}\p{N}]+/gu, " ")} `;
  const words = (accents ? dish.toLowerCase() : fold(dish)).split(" ");
  for (let n = words.length; n > 0; n--) {
    if (name.includes(` ${words.slice(0, n).join(" ")} `)) return n === words.length ? 100 + n : n;
  }
  return 0;
}

/** Every known dish, the likeliest for this place first: by its name, its tags, what is saved often, what is popular. */
export function rankDishes(place: { name: string; tags: string[] }, counts: Map<string, number>): string[] {
  const tags = new Set(place.tags.map(fold));
  const names = [...new Set([...popular, ...dishes.map((d) => d.name), ...counts.keys()])];
  return names
    .map((name) => ({
      name,
      score: [
        inPlaceName(name, place.name),
        (tagsByName.get(name) ?? []).filter((tag) => tags.has(tag)).length,
        counts.get(name) ?? 0,
      ],
    }))
    .sort((a, b) => b.score[0] - a.score[0] || b.score[1] - a.score[1] || b.score[2] - a.score[2])
    .map((d) => d.name);
}

export const dishKinds = [
  "own",
  "noodles",
  "rice",
  "cakes",
  "hotpot",
  "grill",
  "snacks",
  "japanese",
  "korean",
  "western",
  "asian",
  "sweet",
  "drinks",
  "other",
] as const;
export type DishKind = (typeof dishKinds)[number];

const kindByTag: [string, DishKind][] = [
  ["đồ ngọt", "sweet"],
  ["cà phê", "drinks"],
  ["nhật", "japanese"],
  ["hàn", "korean"],
  ["món âu", "western"],
  ["thái", "asian"],
  ["trung hoa", "asian"],
  ["lẩu", "hotpot"],
];
const kindByFirstWord: Record<string, DishKind> = {
  phở: "noodles",
  bún: "noodles",
  mì: "noodles",
  miến: "noodles",
  hủ: "noodles",
  cao: "noodles",
  cơm: "rice",
  xôi: "rice",
  cháo: "rice",
  bánh: "cakes",
  trà: "drinks",
  sinh: "drinks",
  sữa: "drinks",
  matcha: "drinks",
};

function kindOf({ name, tags }: Dish): DishKind {
  const byTag = kindByTag.find(([tag]) => tags.includes(tag))?.[1];
  if (byTag) return byTag;
  const byWord = kindByFirstWord[name.split(" ")[0]];
  if (byWord) return byWord;
  if (tags.includes("nướng") || tags.includes("hải sản")) return "grill";
  return tags.includes("ăn vặt") ? "snacks" : "other";
}

/** Everything to pick from, by kind. "own" holds the dishes the partners wrote themselves. */
export function groupDishes(own: string[]): { kind: DishKind; names: string[] }[] {
  const groups = new Map<DishKind, string[]>(dishKinds.map((kind) => [kind, []]));
  for (const name of own) {
    if (!dishByName.has(name.toLowerCase()) && !hasDish(groups.get("own")!, name)) groups.get("own")!.push(name);
  }
  for (const dish of dishes) groups.get(kindOf(dish))!.push(dish.name);
  return [...groups].map(([kind, names]) => ({ kind, names })).filter((g) => g.names.length > 0);
}
