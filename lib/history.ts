import type { Partner } from "@/lib/api";
import { formatDate, type Messages } from "@/lib/messages";
import type { MealPhoto } from "@/lib/photos";
import type { Meal, PlaceStatus } from "@/lib/places";

export type HistoryEntry = {
  id: string;
  at: string;
  by: Partner;
  agreedAt: string | null;
  meal: Meal | null;
  day: string;
  place: {
    id: string;
    name: string;
    area: string;
    status: PlaceStatus;
    removed: boolean;
    restorable: boolean;
  };
  photo: MealPhoto | null;
};

export type HistoryPage = { items: HistoryEntry[]; next: string | null; today: string };

export type Ranked = { id?: string; name: string; count: number };

export type MonthSummary = {
  month: string;
  firstMonth: string | null;
  currentMonth: string;
  total: number;
  places: number;
  topPlaces: Ranked[];
  topAreas: Ranked[];
  topTags: Ranked[];
  partners: (Partner & { count: number })[];
};

export type HistoryDay = { day: string; label: string; entries: HistoryEntry[]; lastPickId: string | null };

function previousDay(day: string) {
  const d = new Date(`${day}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().slice(0, 10);
}

export function shortDate(day: string) {
  const [year, month, date] = day.split("-").map(Number);
  return `${date}/${month}/${year}`;
}

function dayLabel(t: Messages, day: string, today: string) {
  if (day === today) return t.days.today;
  if (day === previousDay(today)) return t.days.yesterday;
  const label = formatDate(t, `${day}T00:00:00Z`, {
    weekday: "long",
    day: "numeric",
    month: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
  return label.charAt(0).toUpperCase() + label.slice(1);
}

export function groupByDay(t: Messages, entries: HistoryEntry[], today: string): HistoryDay[] {
  const days: HistoryDay[] = [];
  for (const entry of entries) {
    let group = days.at(-1);
    if (group?.day !== entry.day) {
      group = { day: entry.day, label: dayLabel(t, entry.day, today), entries: [], lastPickId: null };
      days.push(group);
    }
    group.entries.push(entry);
    if (group.lastPickId === null && !entry.place.removed) {
      group.lastPickId = entry.id;
    }
  }
  return days;
}

export function shiftMonth(month: string, by: number) {
  const [year, m] = month.split("-").map(Number);
  const d = new Date(Date.UTC(year, m - 1 + by, 1));
  return d.toISOString().slice(0, 7);
}

export function monthLabel(t: Messages, month: string) {
  const [year, m] = month.split("-").map(Number);
  return t.days.month(m, year);
}
