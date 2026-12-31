import { ShoppingBag } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { useT } from "@/lib/i18n";

const outings = [{ href: "/shopping", name: "shopping", icon: ShoppingBag }] as const;

export function OutingsNav() {
  const t = useT();
  return (
    <nav aria-label={t.outings.title} className="space-y-2">
      <h2 className="text-sm font-medium">{t.outings.title}</h2>
      <div className="flex gap-2">
        {outings.map(({ href, name, icon: Icon }) => (
          <Button key={href} asChild size="lg" variant="outline" className="h-12 flex-1 text-base">
            <Link href={href}>
              <Icon />
              {t.outings[name]}
            </Link>
          </Button>
        ))}
      </div>
    </nav>
  );
}
