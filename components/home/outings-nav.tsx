"use client";

import { Clapperboard, ShoppingBag } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { useT } from "@/lib/i18n";

const outings = [
  { href: "/shopping", name: "shopping", icon: ShoppingBag },
  { href: "/cinemas", name: "cinemas", icon: Clapperboard },
] as const;

export function OutingsNav() {
  const t = useT();
  return (
    <nav aria-label={t.outings.title} className="flex gap-2">
      {outings.map(({ href, name, icon: Icon }) => (
        <Button key={href} asChild size="lg" variant="outline" className="h-12 flex-1 text-base">
          <Link href={href}>
            <Icon />
            {t.outings[name]}
          </Link>
        </Button>
      ))}
    </nav>
  );
}
