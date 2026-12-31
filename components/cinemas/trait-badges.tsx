import { Badge } from "@/components/ui/badge";
import type { Trait } from "@/lib/cinemas";
import { useT } from "@/lib/i18n";

export function TraitBadges({ traits }: { traits: Trait[] }) {
  const t = useT();
  if (traits.length === 0) return null;
  return (
    <div className="flex flex-wrap gap-1">
      {traits.map((trait) => (
        <Badge key={trait} variant="secondary">
          {t.cinemas.traits[trait]}
        </Badge>
      ))}
    </div>
  );
}
