import Link from "next/link";
import { Button } from "@/components/ui/button";
import { cravingEmoji, cravingHref, cravings, type Craving } from "@/lib/cravings";
import { useT } from "@/lib/i18n";

export function CravingButtons({ except }: { except?: Craving }) {
  const t = useT();
  return (
    <section aria-label={t.cravings.title} className="w-full space-y-2">
      <h2 className="text-sm font-medium">{t.cravings.title}</h2>
      <div className="grid grid-cols-4 gap-1.5">
        {cravings
          .filter((c) => c !== except)
          .map((c) => (
            <Button key={c} asChild variant="outline" className="h-14 flex-col gap-1 rounded-3xl px-1 text-xs">
              <Link href={cravingHref(c)}>
                <span aria-hidden className="text-lg leading-none">
                  {cravingEmoji[c]}
                </span>
                {t.cravings.names[c]}
              </Link>
            </Button>
          ))}
      </div>
    </section>
  );
}
