import type { Partner } from "@/lib/api";
import type { Meal, Pick, Place, Rating, RatingValue } from "@/lib/places";

export type Plan = { day: string | null; meal: Meal; lockedBy: Partner | null; lockedAt: string | null };

export type CloseBy = {
  placeId: string;
  name: string;
  area: string;
  mapsUrl: string;
  metres: number | null;
  exact: boolean;
};

export type LastMeal = {
  pickId: string;
  day: string;
  placeId: string;
  placeName: string;
  hasPhoto: boolean;
  canRate: boolean;
  ratings: Rating[];
};

export type Today = {
  day: string;
  pick: Pick | null;
  backups?: CloseBy[];
  stop?: CloseBy | null;
  suggestion: Place | null;
  plan: Plan;
  turnedDown: { name: string; by: Partner } | null;
  exhausted: boolean;
  lastMeal: LastMeal | null;
};

export type NotGoneUndo = {
  placeId: string;
  at: string;
  by: number;
  agreedAt: string | null;
  meal: Meal | null;
  marked: boolean;
  ratings: { by: number; value: RatingValue; replaced: RatingValue | null }[];
};

export const daysAhead = 7;

const dayMs = 86_400_000;
const vietnamDay = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh" });
const vietnamTime = new Intl.DateTimeFormat("vi-VN", { timeStyle: "short", timeZone: "Asia/Ho_Chi_Minh" });
const weekdays = ["Chủ nhật", "thứ Hai", "thứ Ba", "thứ Tư", "thứ Năm", "thứ Sáu", "thứ Bảy"];
export const mealNames: Record<Meal, string> = { lunch: "Trưa", dinner: "Tối" };

const midnight = (day: string) => Date.parse(`${day}T00:00:00Z`);
const shift = (day: string, days: number) => new Date(midnight(day) + days * dayMs).toISOString().slice(0, 10);

export function dayOf(moment: Date | string) {
  return vietnamDay.format(new Date(moment));
}

export function currentDay() {
  return dayOf(new Date());
}

export function weekdayIndex(day: string) {
  return new Date(midnight(day)).getUTCDay();
}

export function upcomingDays(today: string) {
  return Array.from({ length: daysAhead }, (_, i) => shift(today, i));
}

function daysBetween(from: string, to: string) {
  return Math.round((midnight(to) - midnight(from)) / dayMs);
}

export function dayAndMonth(day: string) {
  const [, month, date] = day.split("-").map(Number);
  return `${date}/${month}`;
}

function capitalize(text: string) {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export function shortDayName(day: string, today: string) {
  return ["Hôm nay", "Mai"][daysBetween(today, day)] ?? `${capitalize(weekdays[weekdayIndex(day)])} ${dayAndMonth(day)}`;
}

export function whenName(day: string, meal: Meal, today: string) {
  return `${mealNames[meal]} ${["nay", "mai"][daysBetween(today, day)] ?? weekdays[weekdayIndex(day)]}`;
}

export function whenInText(day: string, meal: Meal, today: string) {
  const name = whenName(day, meal, today);
  return name.charAt(0).toLowerCase() + name.slice(1);
}

export function whenLabel(day: string, meal: Meal, today: string) {
  const name = whenName(day, meal, today);
  return daysBetween(today, day) < 2 ? name : `${name}, ${dayAndMonth(day)}`;
}

export function pastDayName(day: string, today: string) {
  const ago = daysBetween(day, today);
  if (ago <= 1) return "Hôm qua";
  return capitalize(weekdays[weekdayIndex(day)]) + (ago >= 7 ? " tuần trước" : "");
}

export function isNextWeek(day: string, today: string) {
  const daysLeft = (7 - weekdayIndex(today)) % 7;
  return daysBetween(today, day) > daysLeft;
}

export function lockedWhen(moment: string, today: string) {
  const ago = daysBetween(dayOf(moment), today);
  if (ago <= 0) return `lúc ${vietnamTime.format(new Date(moment))}`;
  return ago === 1 ? "từ hôm qua" : `từ ${weekdays[weekdayIndex(dayOf(moment))]}`;
}

export function current(states: (Today | undefined)[], today: string): Today | undefined {
  const known = states.filter((s): s is Today => s?.plan !== undefined);
  const fresh = known.find((s) => s.day === today);
  if (fresh) return fresh;
  const ahead = known.find(
    (s) => s.suggestion !== null && (s.plan.day ? s.plan.day >= today : !isNextWeek(today, s.day)),
  );
  return ahead && { ...ahead, day: today, pick: null };
}
