"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, MapPin, Shuffle, Utensils } from "lucide-react";
import Link from "next/link";
import { toast } from "sonner";
import { PlacePicture } from "@/components/places/place-picture";
import { YesterdayLine } from "@/components/today/yesterday-line";
import { Button } from "@/components/ui/button";
import { api, ApiError } from "@/lib/api";
import { useCanWrite } from "@/lib/connectivity";
import { placeHref, priceBandLabels, type Pick, type Place } from "@/lib/places";
import { queryKeys } from "@/lib/query-keys";
import { refreshSnapshot, useSnapshot } from "@/lib/snapshot";
import { currentDay, type Today } from "@/lib/today";

const timeFormat = new Intl.DateTimeFormat("vi-VN", { timeStyle: "short", timeZone: "Asia/Ho_Chi_Minh" });
const frame = "flex min-h-44 flex-col justify-between gap-3 rounded-2xl border p-4";

type Action = { path: string; placeId?: string };

export function TodayCard() {
  const queryClient = useQueryClient();
  const snapshot = useSnapshot();
  const write = useCanWrite();
  const today = useQuery({ queryKey: queryKeys.today, queryFn: () => api<Today>("/api/today") });

  const act = useMutation({
    mutationFn: ({ path, placeId }: Action) =>
      api<Today>(path, { method: "POST", body: placeId ? { placeId } : undefined }),
    onSuccess: (state, { path }) => {
      queryClient.setQueryData(queryKeys.today, state);
      if (path.endsWith("/lock")) {
        if (state.pick) toast.success(`Chốt ${state.pick.place.name}!`);
        void queryClient.invalidateQueries({ queryKey: ["places"] });
        void queryClient.invalidateQueries({ queryKey: ["picks"] });
      }
      void refreshSnapshot(true);
    },
    onError: (e) => {
      toast.error(
        e instanceof ApiError && (e.status === 404 || e.status === 409)
          ? "Quán này vừa bị chê hoặc xoá, xem quán khác nhé."
          : "Không được rồi, thử lại sau.",
      );
      void queryClient.invalidateQueries({ queryKey: queryKeys.today });
    },
  });

  const day = currentDay();
  const state = [today.data, snapshot?.today].find((t) => t?.day === day);
  const disabled = write.disabled || act.isPending;

  if (!state) return today.isPending ? <div aria-hidden className={`${frame} animate-pulse bg-muted/50`} /> : null;

  return (
    <>
      {state.pick ? (
        <LockedIn pick={state.pick} />
      ) : state.suggestion ? (
        <Suggestion
          place={state.suggestion}
          turnedDown={state.turnedDown}
          disabled={disabled}
          onLock={(placeId) => act.mutate({ path: "/api/today/lock", placeId })}
          onChange={(placeId) => act.mutate({ path: "/api/today/change", placeId })}
        />
      ) : state.exhausted ? (
        <section aria-label="Hôm nay" className={`${frame} items-center justify-center text-center`}>
          <p className="font-medium">Đổi hết quán rồi 🙃</p>
          <Button variant="outline" className="h-11" disabled={disabled} onClick={() => act.mutate({ path: "/api/today/restart" })}>
            Xem lại từ đầu
          </Button>
        </section>
      ) : null}
      {state.yesterday && <YesterdayLine key={state.yesterday.pickId} yesterday={state.yesterday} />}
    </>
  );
}

type SuggestionProps = {
  place: Place;
  turnedDown: Today["turnedDown"];
  disabled: boolean;
  onLock: (placeId: string) => void;
  onChange: (placeId: string) => void;
};

function Suggestion({ place, turnedDown, disabled, onLock, onChange }: SuggestionProps) {
  const meta = [place.area, place.priceBand && priceBandLabels[place.priceBand]].filter(Boolean).join(" · ");
  return (
    <section aria-label="Hôm nay" className={`${frame} border-primary/30 bg-primary/5`}>
      <div className="flex gap-3">
        <div className="min-w-0 flex-1 space-y-1">
          <p className="text-sm text-muted-foreground">
            Hôm nay ăn quán này nhé?
            {turnedDown && ` (${turnedDown.by.displayName} đổi ${turnedDown.name})`}
          </p>
          <h2 className="truncate text-xl font-semibold">
            <Link href={placeHref(place.id)} className="underline-offset-4 hover:underline">
              {place.name}
            </Link>
          </h2>
          {meta && <p className="text-sm text-muted-foreground">{meta}</p>}
          {place.dishes && <p className="truncate text-sm">{place.dishes}</p>}
        </div>
        <PlacePicture key={place.picture} picture={place.picture} />
      </div>
      <div className="flex gap-2">
        <Button className="h-12 flex-1 text-base" disabled={disabled} onClick={() => onLock(place.id)}>
          <Check />
          Chốt
        </Button>
        <Button variant="outline" className="h-12 text-base" disabled={disabled} onClick={() => onChange(place.id)}>
          <Shuffle />
          Đổi
        </Button>
      </div>
    </section>
  );
}

function LockedIn({ pick }: { pick: Pick }) {
  return (
    <section aria-label="Hôm nay" className={`${frame} border-primary/30 bg-primary/5`}>
      <div className="min-w-0 space-y-1">
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          <Utensils className="size-4" />
          {pick.by.displayName} chốt lúc {timeFormat.format(new Date(pick.at))}
        </p>
        <h2 className="truncate text-xl font-semibold">
          Hôm nay ăn{" "}
          <Link href={placeHref(pick.place.id)} className="underline-offset-4 hover:underline">
            {pick.place.name}
          </Link>
        </h2>
        {pick.place.area && <p className="text-sm text-muted-foreground">{pick.place.area}</p>}
      </div>
      <div className="flex gap-2">
        {pick.place.mapsUrl && (
          <Button className="h-12 flex-1 text-base" asChild>
            <a href={pick.place.mapsUrl} target="_blank" rel="noopener noreferrer">
              <MapPin />
              Mở Google Maps
            </a>
          </Button>
        )}
        <Button variant="outline" className="h-12 text-base" asChild>
          <Link href="/pick">Chọn bữa khác</Link>
        </Button>
      </div>
    </section>
  );
}
