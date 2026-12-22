import type { Partner } from "@/lib/api";
import type { Pick, Place, Rating, RatingValue } from "@/lib/places";

export type Today = {
  day: string;
  pick: Pick | null;
  suggestion: Place | null;
  turnedDown: { name: string; by: Partner } | null;
  exhausted: boolean;
  yesterday: {
    pickId: string;
    placeId: string;
    placeName: string;
    hasPhoto: boolean;
    canRate: boolean;
    ratings: Rating[];
  } | null;
};

export type NotGoneUndo = { placeId: string; at: string; by: number; marked: boolean; ratings: { by: number; value: RatingValue; replaced: RatingValue | null }[] };

const vietnamDay = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh" });

export function currentDay() {
  return vietnamDay.format(new Date());
}
