import { CalendarPlus } from "lucide-react";
import { useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { appleCalendarLink, googleCalendarLink } from "@/lib/calendar";
import { useLocale, useT } from "@/lib/i18n";
import type { Meal } from "@/lib/places";
import { meals, shortDayName, upcomingDays, type Plan } from "@/lib/today";
import { cn } from "@/lib/utils";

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
  const t = useT();
  return (
    <Sheet open={open} onOpenChange={(next) => !next && onClose()}>
      <SheetContent side="bottom" className="max-h-[85dvh] rounded-t-4xl">
        <DateChoice {...props} />
        <SheetFooter>
          <Button variant="outline" className="h-11" onClick={onClose}>
            {props.locking ? t.common.cancel : t.common.done}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}

function DateChoice({ plan, today, locking, disabled, onChoose, onReopen }: Omit<DateSheetProps, "open" | "onClose">) {
  const t = useT();
  const [meal, setMeal] = useState(plan.meal);

  const chooseMeal = (next: Meal) => {
    setMeal(next);
    if (!locking && plan.day) onChoose(plan.day, next);
  };

  return (
    <>
      <SheetHeader className="pr-12">
        <SheetTitle>{locking ? t.today.dateTitleLocking(locking) : t.today.dateTitle}</SheetTitle>
        <SheetDescription>{t.today.dateHint}</SheetDescription>
      </SheetHeader>
      <div className="space-y-5 overflow-y-auto px-6">
        <div role="group" aria-label={t.today.meal} className="grid grid-cols-2 gap-2">
          {meals.map((m) => (
            <Choice key={m} selected={meal === m} disabled={disabled} onClick={() => chooseMeal(m)}>
              {t.days.meals[m]}
            </Choice>
          ))}
        </div>
        <div role="group" aria-label={t.today.day} className="grid grid-cols-2 gap-2">
          {upcomingDays(today).map((day) => (
            <Choice key={day} selected={!locking && plan.day === day} disabled={disabled} onClick={() => onChoose(day, meal)}>
              {shortDayName(t, day, today)}
            </Choice>
          ))}
        </div>
        {!locking && plan.day && <Reminder day={plan.day} meal={plan.meal} />}
        {!locking && plan.lockedBy && (
          <Button variant="ghost" className="h-11 w-full" disabled={disabled} onClick={onReopen}>
            {t.today.unlock}
          </Button>
        )}
      </div>
    </>
  );
}

function Reminder({ day, meal }: { day: string; meal: Meal }) {
  const t = useT();
  const locale = useLocale();
  const isApple = /iPhone|iPad|Macintosh/.test(navigator.userAgent);
  return (
    <div className="space-y-2">
      <p className="text-sm text-muted-foreground">{t.today.weeklyReminder}</p>
      <div className="flex gap-2">
        {isApple && (
          <Button variant="outline" className="h-11 flex-1" asChild>
            <a href={appleCalendarLink(day, meal, window.location.host, locale)}>
              <CalendarPlus />
              {t.today.appleCalendar}
            </a>
          </Button>
        )}
        <Button variant="outline" className="h-11 flex-1" asChild>
          <a href={googleCalendarLink(day, meal, `${window.location.origin}/`, locale)} target="_blank" rel="noopener noreferrer">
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
        "h-11 rounded-full border text-sm transition-colors enabled:hover:bg-muted disabled:opacity-60",
        selected ? "border-primary bg-primary/10 font-medium enabled:hover:bg-primary/15" : "text-muted-foreground",
      )}
    >
      {children}
    </button>
  );
}
