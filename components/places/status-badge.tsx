import { Badge } from "@/components/ui/badge";
import { useT } from "@/lib/i18n";
import { kindOf } from "@/lib/kinds";
import { levelOf, type Place } from "@/lib/places";

const variants = { want_to_try: "outline", been_there: "secondary", regular: "default", blacklisted: "destructive" } as const;

export function StatusBadge({ place }: { place: Pick<Place, "kind" | "status" | "regular"> }) {
  const t = useT(kindOf(place));
  const level = levelOf(place);
  return (
    <Badge variant={variants[level]}>
      {level === "regular" && "⭐ "}
      {t.status[level]}
    </Badge>
  );
}
