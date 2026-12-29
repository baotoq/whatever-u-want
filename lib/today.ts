import type { Partner } from "@/lib/api";
import { formatDate, type Messages } from "@/lib/messages";
import type { MealPhoto } from "@/lib/photos";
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
  photo?: MealPhoto | null;
  canRate: boolean;
  ratings: Rating[];
};

export type Today = {
  day: string;
  pick: Pick | null;
  pickPhoto?: MealPhoto | null;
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
export const meals = ["lunch", "dinner"] as const satisfies readonly Meal[];

const midnight = (day: string) => Date.parse(`${day}T00:00:00Z`);
const shift = (day: string, days: number) => new Date(midnight(day) + days * dayMs).toISOString().slice(0, 10);

export function timeInVietnam(t: Messages, moment: string) {
  return formatDate(t, moment, { timeStyle: "short", timeZone: "Asia/Ho_Chi_Minh" });
}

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

export function shortDayName(t: Messages, day: string, today: string) {
  return [t.days.today, t.days.tomorrow][daysBetween(today, day)] ?? `${capitalize(t.days.weekdays[weekdayIndex(day)])} ${dayAndMonth(day)}`;
}

export function whenName(t: Messages, day: string, meal: Meal, today: string) {
  const name = t.days.meals[meal];
  const ahead = daysBetween(today, day);
  if (ahead === 0) return t.days.mealToday(name);
  if (ahead === 1) return t.days.mealTomorrow(name);
  return t.days.mealOn(name, t.days.weekdays[weekdayIndex(day)]);
}

export function whenInText(t: Messages, day: string, meal: Meal, today: string) {
  const name = whenName(t, day, meal, today);
  return name.charAt(0).toLowerCase() + name.slice(1);
}

export function whenLabel(t: Messages, day: string, meal: Meal, today: string) {
  const name = whenName(t, day, meal, today);
  return daysBetween(today, day) < 2 ? name : `${name}, ${dayAndMonth(day)}`;
}

export function pastDayName(t: Messages, day: string, today: string) {
  const ago = daysBetween(day, today);
  if (ago <= 1) return t.days.yesterday;
  const weekday = capitalize(t.days.weekdays[weekdayIndex(day)]);
  return ago >= 7 ? t.days.lastWeek(weekday) : weekday;
}

export function isNextWeek(day: string, today: string) {
  const daysLeft = (7 - weekdayIndex(today)) % 7;
  return daysBetween(today, day) > daysLeft;
}

export function lockedWhen(t: Messages, moment: string, today: string) {
  const ago = daysBetween(dayOf(moment), today);
  if (ago <= 0) return t.days.atTime(timeInVietnam(t, moment));
  return ago === 1 ? t.days.sinceYesterday : t.days.since(t.days.weekdays[weekdayIndex(dayOf(moment))]);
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
