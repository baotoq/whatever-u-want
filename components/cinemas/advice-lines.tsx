import { Armchair } from "lucide-react";
import { adviceText, roomText, type Advice } from "@/lib/cinemas";
import { useT } from "@/lib/i18n";

export function AdviceLines({ advice }: { advice: Advice[] }) {
  const t = useT();
  if (advice.length === 0) return null;
  return (
    <ul className="space-y-2">
      {advice.map((a) => (
        <li key={a.room} className="flex gap-2">
          <Armchair aria-hidden className="mt-0.5 size-4 shrink-0" />
          <div className="min-w-0">
            <p className="font-medium">{adviceText(t, a)}</p>
            {(a.room || a.size) && <p className="text-sm text-muted-foreground">{roomText(t, a.room, a.size)}</p>}
          </div>
        </li>
      ))}
    </ul>
  );
}
