import { kinds, type Kind } from "@/lib/kinds";
import { en, enKinds } from "@/messages/en";
import { vi, viKinds, type KindTexts, type Messages } from "@/messages/vi";

export type { Messages };

export const locales = ["vi", "en"] as const;
export type Locale = (typeof locales)[number];

function forKinds(texts: Messages, ofKinds: KindTexts): Record<Kind, Messages> {
  const over = (kind: Kind) => {
    if (kind === "food") return texts;
    const sections = Object.entries(ofKinds[kind]).map(([name, section]) => [
      name,
      { ...(texts[name as keyof Messages] as object), ...(section as object) },
    ]);
    return { ...texts, ...Object.fromEntries(sections) } as Messages;
  };
  return Object.fromEntries(kinds.map((kind) => [kind, over(kind)])) as Record<Kind, Messages>;
}

const messages: Record<Locale, Record<Kind, Messages>> = { vi: forKinds(vi, viKinds), en: forKinds(en, enKinds) };

export function messagesFor(locale: Locale, kind: Kind = "food") {
  return messages[locale][kind];
}

export function formatDate(t: Messages, moment: Date | string | number, options: Intl.DateTimeFormatOptions) {
  return new Intl.DateTimeFormat(t.intl, options).format(new Date(moment));
}
