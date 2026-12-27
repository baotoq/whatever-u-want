import { useSyncExternalStore } from "react";
import { locales, messagesFor, type Locale } from "@/lib/messages";

const defaultLocale: Locale = "vi";
const storageKey = "wuw.locale";

let current: Locale | undefined;
const listeners = new Set<() => void>();

function readLocale(): Locale {
  if (current === undefined) {
    let saved: string | null = null;
    try {
      saved = localStorage.getItem(storageKey);
    } catch {}
    current = locales.find((l) => l === saved) ?? defaultLocale;
  }
  return current;
}

export function setLocale(next: Locale) {
  current = next;
  try {
    localStorage.setItem(storageKey, next);
  } catch {}
  for (const fn of listeners) fn();
}

function subscribe(fn: () => void) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

// The pages are built once and cached for offline use, so they are always rendered in the default language first.
export function useLocale() {
  return useSyncExternalStore(subscribe, readLocale, () => defaultLocale);
}

export function useT() {
  return messagesFor(useLocale());
}
