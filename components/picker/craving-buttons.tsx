import Link from "next/link";
import { Button } from "@/components/ui/button";
import { cravingHref, cravings, type Craving } from "@/lib/cravings";
import { useT } from "@/lib/i18n";

export function CravingButtons({ except }: { except?: Craving }) {
  const t = useT();
  return (
    <section aria-label={t.cravings.title} className="w-full space-y-2">
      <h2 className="text-sm font-medium">{t.cravings.title}</h2>
      <div className="grid grid-cols-3 gap-2">
        {cravings
          .filter((c) => c !== except)
          .map((c) => (
            <Button key={c} asChild variant="outline" className="h-11 px-1">
              <Link href={cravingHref(c)}>{t.cravings.names[c]}</Link>
            </Button>
          ))}
      </div>
    </section>
  );
}
