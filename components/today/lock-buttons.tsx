import { Check } from "lucide-react";
import type { ReactNode } from "react";
import { useTodayAction } from "@/components/today/use-today-action";
import { Button } from "@/components/ui/button";
import { useToday } from "@/lib/offline-data";
import type { Place } from "@/lib/places";
import { whenInText } from "@/lib/today";

type LockButtonsProps = {
  place: Place;
  passed?: string[];
  disabled: boolean;
  onLockToday: () => void;
  children?: ReactNode;
};

export function LockButtons({ place, passed, disabled, onLockToday, children }: LockButtonsProps) {
  const { state, today, isPending } = useToday();
  const act = useTodayAction();
  const plan = state?.plan;
  const ahead = plan?.day && plan.day > today ? whenInText(plan.day, plan.meal, today) : null;
  const chosen = Boolean(ahead && plan?.lockedBy && state?.suggestion?.id === place.id);

  if (!ahead) {
    return (
      <div className="flex gap-2">
        <Button className="h-12 flex-1 text-base" disabled={disabled || isPending} onClick={onLockToday}>
          <Check />
          Chốt quán này
        </Button>
        {children}
      </div>
    );
  }
  return (
    <div className="space-y-2">
      <Button
        className="h-12 w-full text-base"
        disabled={disabled || isPending || act.isPending || chosen}
        onClick={() => act.mutate({ do: "choose", placeId: place.id, passed })}
      >
        <Check />
        {chosen ? "Đã chốt" : "Chốt"} {ahead}
      </Button>
      <div className="flex gap-2">
        <Button variant="outline" className="h-11 flex-1" disabled={disabled} onClick={onLockToday}>
          Ăn hôm nay
        </Button>
        {children}
      </div>
    </div>
  );
}
