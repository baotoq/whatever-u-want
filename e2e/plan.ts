import { expect, type Page } from "@playwright/test";
import { shiftBack } from "./shifttime";

export type Today = {
  pick: { id: string; place: { id: string; name: string } } | null;
  suggestion: { id: string; name: string } | null;
  plan: { day: string | null; meal: string; lockedBy: { displayName: string } | null };
  exhausted: boolean;
};

type Meals = { items: { id: string; day: string }[]; next: string | null; today: string };

const vietnamDay = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh" });
const weekdays = ["Chủ nhật", "thứ Hai", "thứ Ba", "thứ Tư", "thứ Năm", "thứ Sáu", "thứ Bảy"];

export function day(offset: number) {
  return vietnamDay.format(new Date(Date.now() + offset * 86_400_000));
}

export function weekday(offset: number) {
  return weekdays[new Date(`${day(offset)}T00:00:00Z`).getUTCDay()];
}

export function dayAndMonth(offset: number) {
  const [, month, date] = day(offset).split("-").map(Number);
  return `${date}/${month}`;
}

export function dayName(offset: number) {
  const name = weekday(offset);
  return `${name.charAt(0).toUpperCase()}${name.slice(1)} ${dayAndMonth(offset)}`;
}

export const card = (page: Page) => page.getByRole("region", { name: "Kèo tuần này" });

async function send(page: Page, method: "GET" | "POST" | "PUT" | "DELETE", path: string, data?: object) {
  const res = await page.request.fetch(path, { method, data });
  expect(res.ok(), `${method} ${path}: ${res.status()}`).toBeTruthy();
  return (await res.json()) as Today;
}

export const readToday = (page: Page) => send(page, "GET", "/api/today");

export const moveDate = (page: Page, offset: number, meal = "dinner") =>
  send(page, "PUT", "/api/today/day", { day: day(offset), meal });

export const turnDown = (page: Page, placeId: string) => send(page, "POST", "/api/today/change", { placeId });

export async function forgetMeals(page: Page, only: "today" | "all") {
  for (;;) {
    const { items, today } = (await (await page.request.get("/api/picks")).json()) as Meals;
    const doomed = items.filter((p) => only === "all" || p.day === today);
    for (const pick of doomed) await page.request.delete(`/api/picks/${pick.id}`);
    if (only === "today" || items.length === 0) return;
  }
}

export async function startPlan(page: Page) {
  await send(page, "DELETE", "/api/today/lock");
  shiftBack("plan", "1", 30);
  return readToday(page);
}

export async function suggest(page: Page, placeId: string) {
  let today = await readToday(page);
  while (today.suggestion?.id !== placeId) {
    today = today.suggestion ? await turnDown(page, today.suggestion.id) : await send(page, "POST", "/api/today/restart");
  }
}
