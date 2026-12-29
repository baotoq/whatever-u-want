"use client";

import { CalendarDays, Check, ChevronDown, Shuffle, Utensils } from "lucide-react";
import Link from "next/link";
import { useState, type ReactNode } from "react";
import { MealPhoto } from "@/components/history/meal-photo";
import { MapsLink } from "@/components/places/maps-link";
import { PlacePicture } from "@/components/places/place-picture";
import { Backups, Stop } from "@/components/today/close-by";
import { DateSheet } from "@/components/today/date-sheet";
import { LastMealLine } from "@/components/today/last-meal-line";
import { useTodayAction } from "@/components/today/use-today-action";
import { Button } from "@/components/ui/button";
import { areaLabel, hasMapsLink } from "@/lib/branches";
import { useCanWrite } from "@/lib/connectivity";
import { useT } from "@/lib/i18n";
import { useToday } from "@/lib/offline-data";
import { placeHref, type Meal, type Pick, type Place } from "@/lib/places";
import { isNextWeek, lockedWhen, whenLabel, whenName, type Today } from "@/lib/today";

const frame = "flex min-h-62 flex-col justify-between gap-3 rounded-4xl bg-card shadow-md ring-1 ring-foreground/5 p-5";

export function TodayCard() {
  const t = useT();
  const { state, today, isPending } = useToday();
  const act = useTodayAction();
  const write = useCanWrite();
  const disabled = write.disabled || act.isPending || isPending;

  if (!state) return isPending ? <div aria-hidden className={`${frame} animate-pulse`} /> : null;

  return (
    <>
      {state.pick ? (
        <TodaysMeal state={state} pick={state.pick} today={today} disabled={disabled} act={act.mutate}>
          {state.suggestion && state.plan.lockedBy && state.plan.day && (
            <p className="text-sm">
              {t.today.eatingAt(
                whenName(t, state.plan.day, state.plan.meal, today),
                <PlaceLink place={state.suggestion} />,
              )}
            </p>
          )}
        </TodaysMeal>
      ) : state.suggestion ? (
        <NextDate state={state} place={state.suggestion} today={today} disabled={disabled} act={act.mutate} />
      ) : state.exhausted ? (
        <section aria-label={t.today.label} className={`${frame} items-center justify-center text-center`}>
          <p className="font-medium">{t.today.exhausted}</p>
          <Button variant="outline" className="h-11" disabled={disabled} onClick={() => act.mutate({ do: "restart" })}>
            {t.today.restart}
          </Button>
        </section>
      ) : null}
      {state.lastMeal && <LastMealLine key={state.lastMeal.pickId} meal={state.lastMeal} today={today} disabled={disabled} />}
    </>
  );
}

type CardProps = {
  state: Today;
  today: string;
  disabled: boolean;
  act: ReturnType<typeof useTodayAction>["mutate"];
};

function NextDate({ state, place, today, disabled, act }: CardProps & { place: Place }) {
  const t = useT();
  const [sheet, setSheet] = useState({ open: false, locking: false });
  const { plan, turnedDown } = state;
  const week = plan.day && isNextWeek(plan.day, today) ? t.today.nextWeek : t.today.label;
  const meta = [areaLabel(place), place.priceBand && t.price[place.priceBand]].filter(Boolean).join(" · ");

  const closeSheet = () => setSheet((s) => ({ ...s, open: false }));

  const choose = (day: string, meal: Meal) => {
    if (sheet.locking) {
      act({ do: "lock", placeId: place.id, day, meal });
      closeSheet();
    } else {
      act({ do: "move", day, meal });
    }
  };

  const reopen = () => {
    act({ do: "reopen" });
    closeSheet();
  };

  return (
    <section aria-label={t.today.label} className={`${frame}`}>
      <div className="flex gap-3">
        <div className="min-w-0 flex-1 space-y-1">
          {plan.lockedBy && plan.lockedAt ? (
            <LockedLine>
              {week} · {t.today.lockedBy(plan.lockedBy.displayName, lockedWhen(t, plan.lockedAt, today))}
            </LockedLine>
          ) : (
            <p className="text-sm text-muted-foreground">
              {t.today.ask(week)}
              {turnedDown && ` ${t.today.turnedDown(turnedDown.by.displayName, turnedDown.name)}`}
            </p>
          )}
          <h2 className="text-xl font-semibold wrap-break-word">
            <PlaceLink place={place} />
          </h2>
          {meta && <p className="text-sm text-muted-foreground">{meta}</p>}
          {place.dishes && <p className="text-sm wrap-break-word">{place.dishes}</p>}
        </div>
        <PlacePicture key={place.picture} picture={place.picture} />
      </div>
      <Button
        variant="ghost"
        className="-ml-2 h-10 self-start px-2"
        disabled={disabled}
        onClick={() => setSheet({ open: true, locking: false })}
      >
        <CalendarDays />
        {plan.day ? whenLabel(t, plan.day, plan.meal, today) : t.today.whichDay}
        <ChevronDown className="text-muted-foreground" />
      </Button>
      <div className="flex gap-2">
        {plan.lockedBy ? (
          hasMapsLink(place) && <MapsLink place={place} className="h-12 flex-1 text-base" />
        ) : (
          <Button
            className="h-12 flex-1 text-base"
            disabled={disabled}
            onClick={() => (plan.day ? act({ do: "lock", placeId: place.id }) : setSheet({ open: true, locking: true }))}
          >
            <Check />
            {t.today.lock}
          </Button>
        )}
        <Button
          variant="outline"
          className="h-12 text-base only:flex-1"
          disabled={disabled}
          onClick={() => act({ do: "change", placeId: place.id })}
        >
          <Shuffle />
          {t.today.change}
        </Button>
      </div>
      <DateSheet
        open={sheet.open}
        onClose={closeSheet}
        plan={plan}
        today={today}
        locking={sheet.locking ? place.name : null}
        disabled={disabled}
        onChoose={choose}
        onReopen={reopen}
      />
    </section>
  );
}

function TodaysMeal({ state, pick, today, disabled, act, children }: CardProps & { pick: Pick; children: ReactNode }) {
  const t = useT();
  return (
    <section aria-label={t.today.label} className={`${frame}`}>
      <div className="min-w-0 space-y-1">
        <LockedLine>
          {t.today.lockedBy(pick.by.displayName, lockedWhen(t, pick.agreedAt ?? pick.at, today))}
        </LockedLine>
        <h2 className="text-xl font-semibold wrap-break-word">
          {t.today.eatingAt(t.days.today, <PlaceLink place={pick.place} />)}
        </h2>
        {areaLabel(pick.place) && <p className="text-sm text-muted-foreground">{areaLabel(pick.place)}</p>}
      </div>
      {children}
      <MealPhoto key={pick.id} pickId={pick.id} placeName={pick.place.name} photo={state.pickPhoto ?? null} />
      <div className="flex gap-2">
        <MapsLink place={pick.place} className="h-12 flex-1 text-base" />
        <Button variant="outline" className="h-12 text-base" asChild>
          <Link href="/pick">{t.today.otherMeal}</Link>
        </Button>
      </div>
      <Backups
        backups={state.backups ?? []}
        disabled={disabled}
        onChoose={(placeId) => act({ do: "switch", pickId: pick.id, placeId })}
      />
      {state.stop && <Stop stop={state.stop} />}
    </section>
  );
}

function LockedLine({ children }: { children: ReactNode }) {
  return (
    <p className="flex items-center gap-2 text-sm text-muted-foreground">
      <Utensils className="size-4 shrink-0" />
      <span>{children}</span>
    </p>
  );
}

function PlaceLink({ place }: { place: Place }) {
  return (
    <Link href={placeHref(place.id)} className="underline-offset-4 hover:underline">
      {place.name}
    </Link>
  );
}
