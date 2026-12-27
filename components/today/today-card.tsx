"use client";

import { CalendarDays, Check, ChevronDown, MapPin, Shuffle, Utensils } from "lucide-react";
import Link from "next/link";
import { useState, type ReactNode } from "react";
import { PlacePicture } from "@/components/places/place-picture";
import { Backups, Stop } from "@/components/today/close-by";
import { DateSheet } from "@/components/today/date-sheet";
import { LastMealLine } from "@/components/today/last-meal-line";
import { useTodayAction } from "@/components/today/use-today-action";
import { Button } from "@/components/ui/button";
import { useCanWrite } from "@/lib/connectivity";
import { mapsHref } from "@/lib/maps-lookup";
import { useToday } from "@/lib/offline-data";
import { placeHref, priceBandLabels, type Meal, type Pick, type Place } from "@/lib/places";
import { isNextWeek, lockedWhen, whenLabel, whenName, type Today } from "@/lib/today";

const frame = "flex min-h-62 flex-col justify-between gap-3 rounded-3xl p-5";
const label = "Kèo tuần này";

export function TodayCard() {
  const { state, today, isPending } = useToday();
  const act = useTodayAction();
  const write = useCanWrite();
  const disabled = write.disabled || act.isPending || isPending;

  if (!state) return isPending ? <div aria-hidden className={`${frame} animate-pulse bg-muted/50`} /> : null;

  return (
    <>
      {state.pick ? (
        <TodaysMeal state={state} pick={state.pick} today={today} disabled={disabled} act={act.mutate}>
          {state.suggestion && state.plan.lockedBy && state.plan.day && (
            <p className="text-sm">
              {whenName(state.plan.day, state.plan.meal, today)} ăn <PlaceLink place={state.suggestion} />
            </p>
          )}
        </TodaysMeal>
      ) : state.suggestion ? (
        <NextDate state={state} place={state.suggestion} today={today} disabled={disabled} act={act.mutate} />
      ) : state.exhausted ? (
        <section aria-label={label} className={`${frame} bg-card items-center justify-center text-center`}>
          <p className="font-medium">Đổi hết quán rồi 🙃</p>
          <Button variant="outline" className="h-11" disabled={disabled} onClick={() => act.mutate({ do: "restart" })}>
            Xem lại từ đầu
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
  const [sheet, setSheet] = useState({ open: false, locking: false });
  const { plan, turnedDown } = state;
  const week = plan.day && isNextWeek(plan.day, today) ? "Kèo tuần sau" : "Kèo tuần này";
  const meta = [place.area, place.priceBand && priceBandLabels[place.priceBand]].filter(Boolean).join(" · ");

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
    <section aria-label={label} className={`${frame} bg-primary-container text-on-primary-container`}>
      <div className="flex gap-3">
        <div className="min-w-0 flex-1 space-y-1">
          {plan.lockedBy && plan.lockedAt ? (
            <LockedLine>
              {week} · {plan.lockedBy.displayName} chốt {lockedWhen(plan.lockedAt, today)}
            </LockedLine>
          ) : (
            <p className="text-sm text-muted-foreground">
              {week} đi quán này nhé?
              {turnedDown && ` (${turnedDown.by.displayName} đổi ${turnedDown.name})`}
            </p>
          )}
          <h2 className="truncate text-2xl font-medium">
            <PlaceLink place={place} />
          </h2>
          {meta && <p className="text-sm text-muted-foreground">{meta}</p>}
          {place.dishes && <p className="truncate text-sm">{place.dishes}</p>}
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
        {plan.day ? whenLabel(plan.day, plan.meal, today) : "Đi hôm nào?"}
        <ChevronDown className="text-muted-foreground" />
      </Button>
      <div className="flex gap-2">
        {plan.lockedBy ? (
          place.mapsUrl && <MapsButton href={place.mapsUrl} />
        ) : (
          <Button
            className="h-12 flex-1 text-base"
            disabled={disabled}
            onClick={() => (plan.day ? act({ do: "lock", placeId: place.id }) : setSheet({ open: true, locking: true }))}
          >
            <Check />
            Chốt
          </Button>
        )}
        <Button
          variant="outline"
          className="h-12 text-base only:flex-1"
          disabled={disabled}
          onClick={() => act({ do: "change", placeId: place.id })}
        >
          <Shuffle />
          Đổi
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
  return (
    <section aria-label={label} className={`${frame} bg-primary-container text-on-primary-container`}>
      <div className="min-w-0 space-y-1">
        <LockedLine>
          {pick.by.displayName} chốt {lockedWhen(pick.agreedAt ?? pick.at, today)}
        </LockedLine>
        <h2 className="truncate text-2xl font-medium">
          Hôm nay ăn <PlaceLink place={pick.place} />
        </h2>
        {pick.place.area && <p className="text-sm text-muted-foreground">{pick.place.area}</p>}
      </div>
      {children}
      <div className="flex gap-2">
        <MapsButton href={mapsHref(pick.place)} />
        <Button variant="outline" className="h-12 text-base" asChild>
          <Link href="/pick">Chọn bữa khác</Link>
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

function MapsButton({ href }: { href: string }) {
  return (
    <Button className="h-12 flex-1 text-base" asChild>
      <a href={href} target="_blank" rel="noopener noreferrer">
        <MapPin />
        Mở Google Maps
      </a>
    </Button>
  );
}
