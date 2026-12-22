import type { Partner } from "@/lib/api";
import type { Pick, Place } from "@/lib/places";

export type Today = {
  day: string;
  pick: Pick | null;
  suggestion: Place | null;
  turnedDown: { name: string; by: Partner } | null;
  exhausted: boolean;
  yesterday: { pickId: string; placeName: string; hasPhoto: boolean } | null;
};

export type NotGoneUndo = { placeId: string; at: string; by: number; marked: boolean };

const vietnamDay = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh" });

export function currentDay() {
  return vietnamDay.format(new Date());
}
