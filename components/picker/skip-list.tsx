import { useT } from "@/lib/i18n";
import type { Skip } from "@/lib/picker-round";

export function SkipList({ skips }: { skips: Skip[] }) {
  const t = useT();
  if (skips.length === 0) {
    return null;
  }
  return (
    <section className="space-y-2">
      <h2 className="text-sm text-muted-foreground">{t.picker.skipped(skips.length)}</h2>
      <ul className="divide-y overflow-hidden rounded-3xl bg-card shadow-md ring-1 ring-foreground/5 text-sm">
        {skips.map((s) => (
          <li key={s.placeId} className="flex items-center justify-between gap-3 px-3 py-2">
            <span className="min-w-0 wrap-break-word">{s.placeName}</span>
            <span className="shrink-0 text-muted-foreground">{t.picker.skippedBy(s.skippedBy.displayName)}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
