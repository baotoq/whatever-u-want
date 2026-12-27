import { CalendarPlus } from "lucide-react";
import { useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { appleCalendarLink, googleCalendarLink } from "@/lib/calendar";
import type { Meal } from "@/lib/places";
import { mealNames, shortDayName, upcomingDays, type Plan } from "@/lib/today";
import { cn } from "@/lib/utils";

const meals = Object.keys(mealNames) as Meal[];

type DateSheetProps = {
  open: boolean;
  onClose: () => void;
  plan: Plan;
  today: string;
  locking: string | null;
  disabled: boolean;
  onChoose: (day: string, meal: Meal) => void;
  onReopen: () => void;
};

export function DateSheet({ open, onClose, ...props }: DateSheetProps) {
  return (
    <Sheet open={open} onOpenChange={(next) => !next && onClose()}>
      <SheetContent side="bottom" className="max-h-[85dvh] rounded-t-3xl">
        <DateChoice {...props} />
        <SheetFooter>
          <Button variant="outline" className="h-11" onClick={onClose}>
            {props.locking ? "Thôi" : "Xong"}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}

function DateChoice({ plan, today, locking, disabled, onChoose, onReopen }: Omit<DateSheetProps, "open" | "onClose">) {
  const [meal, setMeal] = useState(plan.meal);

  const chooseMeal = (next: Meal) => {
    setMeal(next);
    if (!locking && plan.day) onChoose(plan.day, next);
  };

  return (
    <>
      <SheetHeader className="pr-12">
        <SheetTitle>{locking ? `Chốt ${locking}, đi hôm nào?` : "Hẹn hôm nào?"}</SheetTitle>
        <SheetDescription>Lần sau app tự đoán theo ngày hai đứa hay đi.</SheetDescription>
      </SheetHeader>
      <div className="space-y-5 overflow-y-auto px-4">
        <div role="group" aria-label="Buổi" className="grid grid-cols-2 gap-2">
          {meals.map((m) => (
            <Choice key={m} selected={meal === m} disabled={disabled} onClick={() => chooseMeal(m)}>
              {mealNames[m]}
            </Choice>
          ))}
        </div>
        <div role="group" aria-label="Ngày" className="grid grid-cols-2 gap-2">
          {upcomingDays(today).map((day) => (
            <Choice key={day} selected={!locking && plan.day === day} disabled={disabled} onClick={() => onChoose(day, meal)}>
              {shortDayName(day, today)}
            </Choice>
          ))}
        </div>
        {!locking && plan.day && <Reminder day={plan.day} meal={plan.meal} />}
        {!locking && plan.lockedBy && (
          <Button variant="ghost" className="h-11 w-full" disabled={disabled} onClick={onReopen}>
            Bỏ chốt
          </Button>
        )}
      </div>
    </>
  );
}

function Reminder({ day, meal }: { day: string; meal: Meal }) {
  const isApple = /iPhone|iPad|Macintosh/.test(navigator.userAgent);
  return (
    <div className="space-y-2">
      <p className="text-sm text-muted-foreground">Thêm lịch nhắc mỗi tuần</p>
      <div className="flex gap-2">
        {isApple && (
          <Button variant="outline" className="h-11 flex-1" asChild>
            <a href={appleCalendarLink(day, meal, window.location.host)}>
              <CalendarPlus />
              Lịch Apple
            </a>
          </Button>
        )}
        <Button variant="outline" className="h-11 flex-1" asChild>
          <a href={googleCalendarLink(day, meal, `${window.location.origin}/`)} target="_blank" rel="noopener noreferrer">
            <CalendarPlus />
            Google Calendar
          </a>
        </Button>
      </div>
    </div>
  );
}

type ChoiceProps = { selected: boolean; disabled: boolean; onClick: () => void; children: ReactNode };

function Choice({ selected, disabled, onClick, children }: ChoiceProps) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "h-11 rounded-md border text-sm transition-colors disabled:opacity-60",
        selected ? "border-transparent bg-secondary font-medium text-secondary-foreground" : "text-muted-foreground",
      )}
    >
      {children}
    </button>
  );
}
