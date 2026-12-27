import { Badge } from "@/components/ui/badge";
import { useT } from "@/lib/i18n";
import { levelOf, type Place } from "@/lib/places";

const variants = { want_to_try: "outline", been_there: "secondary", regular: "default", blacklisted: "destructive" } as const;

export function StatusBadge({ place }: { place: Pick<Place, "status" | "regular"> }) {
  const t = useT();
  const level = levelOf(place);
  return (
    <Badge variant={variants[level]}>
      {level === "regular" && "⭐ "}
      {t.status[level]}
    </Badge>
  );
}
