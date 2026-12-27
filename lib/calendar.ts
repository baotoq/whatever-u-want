import { locales, messagesFor, type Locale } from "@/lib/messages";
import type { Meal } from "@/lib/places";
import { currentDay, upcomingDays, weekdayIndex } from "@/lib/today";

const weekdays = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
const utcTimes: Record<Meal, { start: string; end: string }> = {
  lunch: { start: "043000Z", end: "063000Z" },
  dinner: { start: "113000Z", end: "133000Z" },
};
const weekly = "FREQ=WEEKLY";

const fileName = (weekday: string, meal: string, locale: Locale) =>
  `${weekday}-${meal}${locale === "vi" ? "" : `-${locale}`}.ics`;

export const calendarFiles = weekdays.flatMap((weekday) =>
  Object.keys(utcTimes).flatMap((meal) => locales.map((locale) => fileName(weekday, meal, locale))),
);

function span(day: string, meal: Meal) {
  const date = day.replaceAll("-", "");
  return { start: `${date}T${utcTimes[meal].start}`, end: `${date}T${utcTimes[meal].end}` };
}

export function appleCalendarLink(day: string, meal: Meal, host: string, locale: Locale) {
  return `webcal://${host}/calendar/${fileName(weekdays[weekdayIndex(day)], meal, locale)}`;
}

export function googleCalendarLink(day: string, meal: Meal, appUrl: string, locale: Locale) {
  const t = messagesFor(locale).calendar;
  const { start, end } = span(day, meal);
  const query = new URLSearchParams({
    action: "TEMPLATE",
    text: t.title,
    dates: `${start}/${end}`,
    ctz: "Asia/Ho_Chi_Minh",
    recur: `RRULE:${weekly}`,
    details: `${t.details}: ${appUrl}`,
  });
  return `https://calendar.google.com/calendar/render?${query.toString().replaceAll("+", "%20")}`;
}

export function calendarFile(file: string, appUrl?: string) {
  const [weekday, meal, locale = "vi"] = file.replace(".ics", "").split("-") as [string, Meal, Locale?];
  const t = messagesFor(locale).calendar;
  const first = upcomingDays(currentDay()).find((day) => weekdays[weekdayIndex(day)] === weekday) ?? currentDay();
  const { start, end } = span(first, meal);
  const now = new Date().toISOString().replace(/[-:]|\.\d+/g, "");
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    `PRODID:-//whatever-u-want//calendar//${locale.toUpperCase()}`,
    `X-WR-CALNAME:${t.name}`,
    "BEGIN:VEVENT",
    `UID:${weekday}-${meal}@whatever-u-want`,
    `DTSTAMP:${now}`,
    `DTSTART:${start}`,
    `DTEND:${end}`,
    `RRULE:${weekly}`,
    `SUMMARY:${t.title}`,
    `DESCRIPTION:${t.details}`,
    ...(appUrl ? [`URL:${appUrl}`] : []),
    "BEGIN:VALARM",
    "ACTION:DISPLAY",
    "TRIGGER:-PT3H",
    `DESCRIPTION:${t.alarm}`,
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ].join("\r\n");
}
