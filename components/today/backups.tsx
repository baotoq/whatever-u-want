import Link from "next/link";
import { Button } from "@/components/ui/button";
import { distanceLabel } from "@/lib/nearby";
import { placeHref } from "@/lib/places";
import type { Backup } from "@/lib/today";

type BackupsProps = { backups: Backup[]; disabled: boolean; onChoose: (placeId: string) => void };

export function Backups({ backups, disabled, onChoose }: BackupsProps) {
  if (backups.length === 0) return null;
  return (
    <div className="space-y-2 border-t border-primary/20 pt-3">
      <p className="text-sm text-muted-foreground">Lỡ đóng cửa hay hết chỗ, gần đó có:</p>
      <ul aria-label="Quán dự phòng" className="space-y-2">
        {backups.map((b) => (
          <li key={b.placeId} className="flex items-center gap-3">
            <div className="min-w-0 flex-1">
              <p className="truncate font-medium">
                <Link href={placeHref(b.placeId)} className="underline-offset-4 hover:underline">
                  {b.name}
                </Link>
              </p>
              <p className="text-xs text-muted-foreground">
                {b.metres === null ? `cùng ${b.area}` : `cách ${distanceLabel(b.metres, b.exact)}`}
              </p>
            </div>
            <Button
              variant="outline"
              className="h-10 shrink-0"
              aria-label={`Qua ${b.name}`}
              disabled={disabled}
              onClick={() => onChoose(b.placeId)}
            >
              Qua đây
            </Button>
          </li>
        ))}
      </ul>
    </div>
  );
}
