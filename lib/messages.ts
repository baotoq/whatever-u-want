import { en } from "@/messages/en";
import { vi, type Messages } from "@/messages/vi";

export type { Messages };

export const locales = ["vi", "en"] as const;
export type Locale = (typeof locales)[number];

const messages: Record<Locale, Messages> = { vi, en };

export function messagesFor(locale: Locale) {
  return messages[locale];
}

export function formatDate(t: Messages, moment: Date | string | number, options: Intl.DateTimeFormatOptions) {
  return new Intl.DateTimeFormat(t.intl, options).format(new Date(moment));
}
