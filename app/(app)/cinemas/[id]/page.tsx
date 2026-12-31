"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Armchair, MapPin, Pencil, Trash2 } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { BackButton } from "@/components/back-button";
import { AdviceLines } from "@/components/cinemas/advice-lines";
import { SeatSheet } from "@/components/cinemas/seat-sheet";
import { TraitBadges } from "@/components/cinemas/trait-badges";
import { RequiresConnection } from "@/components/requires-connection";
import { Button } from "@/components/ui/button";
import { api, ApiError } from "@/lib/api";
import { cinemaHref, cinemaPath, roomText, spotText, useCinema, useCinemaChange, type Cinema, type Seat } from "@/lib/cinemas";
import { useGoBack } from "@/lib/go-back";
import { shortDate } from "@/lib/history";
import { useT } from "@/lib/i18n";
import { mapsHref } from "@/lib/maps-lookup";
import { queryKeys } from "@/lib/query-keys";
import { dayOf } from "@/lib/today";

const panel = "rounded-4xl bg-card shadow-md ring-1 ring-foreground/5";

export default function CinemaPage() {
  const t = useT();
  return (
    <RequiresConnection title={t.cinemas.title}>
      <CinemaView />
    </RequiresConnection>
  );
}

function CinemaView() {
  const t = useT();
  const { id } = useParams<{ id: string }>();
  const cinema = useCinema(id);
  return (
    <div className="space-y-4">
      <BackButton href="/cinemas" />
      {cinema.data ? (
        <CinemaDetail cinema={cinema.data} />
      ) : cinema.isPending ? (
        <p className="text-muted-foreground">{t.common.loading}</p>
      ) : (
        <p>{cinema.error instanceof ApiError && cinema.error.status === 404 ? t.cinemas.gone : t.common.loadFailed}</p>
      )}
    </div>
  );
}

function CinemaDetail({ cinema }: { cinema: Cinema }) {
  const t = useT();
  const [adding, setAdding] = useState(false);
  return (
    <article className="space-y-4">
      <div className="space-y-2">
        <h1 className="text-2xl font-semibold">{cinema.name}</h1>
        {cinema.area && <p className="text-muted-foreground">{cinema.area}</p>}
        <TraitBadges traits={cinema.traits} />
        {cinema.note && <p className="whitespace-pre-wrap">{cinema.note}</p>}
      </div>

      <section aria-labelledby="advice-title" className={`${panel} space-y-3 p-5`}>
        <h2 id="advice-title" className="text-sm text-muted-foreground">
          {t.cinemas.adviceTitle}
        </h2>
        {cinema.advice.length > 0 ? (
          <AdviceLines advice={cinema.advice} />
        ) : (
          <div>
            <p className="font-medium">{t.cinemas.noAdvice}</p>
            <p className="text-sm text-muted-foreground">{t.cinemas.noAdviceHint}</p>
          </div>
        )}
        <Button size="lg" className="h-12 w-full text-base" onClick={() => setAdding(true)}>
          <Armchair />
          {t.cinemas.addSeat}
        </Button>
      </section>
      <SeatSheet cinema={cinema} open={adding} onOpenChange={setAdding} />

      {cinema.seats.length > 0 && <SeatList cinema={cinema} />}

      <Button variant="outline" className="h-11 w-full" asChild>
        <a href={mapsHref(cinema)} target="_blank" rel="noopener noreferrer">
          <MapPin />
          {t.common.openMaps}
        </a>
      </Button>
      <div className="grid grid-cols-2 gap-2">
        <Button variant="outline" className="h-11" asChild>
          <Link href={`${cinemaHref(cinema.id)}/edit`}>
            <Pencil />
            {t.common.edit}
          </Link>
        </Button>
        <RemoveButton cinema={cinema} />
      </div>
    </article>
  );
}

function SeatList({ cinema }: { cinema: Cinema }) {
  const t = useT();
  const change = useCinemaChange();
  const path = (seat: Seat) => `${cinemaPath(cinema.id)}/seats/${seat.id}`;

  const feeling = (seat: Seat) =>
    [seat.distance !== "fine" && t.cinemas.distances[seat.distance], seat.offSide && t.cinemas.offSide].filter(Boolean).join(", ") ||
    t.cinemas.good;

  const remove = (seat: Seat) =>
    change.mutate(() => api<Cinema>(path(seat), { method: "DELETE" }), {
      onSuccess: () =>
        toast.success(t.cinemas.seatRemoved(spotText(t, seat)), {
          action: {
            label: t.common.undo,
            onClick: () => change.mutate(() => api<Cinema>(`${path(seat)}/restore`, { method: "POST" })),
          },
        }),
    });

  return (
    <section aria-labelledby="seats-title" className="space-y-2">
      <h2 id="seats-title" className="font-semibold">
        {t.cinemas.seats}
      </h2>
      <ul aria-labelledby="seats-title" className={`${panel} divide-y overflow-hidden`}>
        {cinema.seats.map((seat) => (
          <li key={seat.id} className="flex items-center gap-2 py-3 pr-2 pl-4">
            <div className="min-w-0 flex-1">
              <p className="font-medium">
                {spotText(t, seat)} · {feeling(seat)}
              </p>
              {seat.note && <p className="text-sm">{seat.note}</p>}
              <p className="text-xs text-muted-foreground">
                {[roomText(t, seat.room, seat.roomSize), t.cinemas.satAt(seat.by.displayName, shortDate(dayOf(seat.at)))]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
            </div>
            <Button
              variant="ghost"
              size="icon"
              aria-label={t.cinemas.removeSeat(spotText(t, seat))}
              disabled={change.isPending}
              onClick={() => remove(seat)}
            >
              <Trash2 />
            </Button>
          </li>
        ))}
      </ul>
    </section>
  );
}

function RemoveButton({ cinema }: { cinema: Cinema }) {
  const t = useT();
  const goBack = useGoBack();
  const queryClient = useQueryClient();
  const refresh = () => queryClient.invalidateQueries({ queryKey: queryKeys.cinemas, exact: true });
  const restore = () =>
    api<Cinema>(`${cinemaPath(cinema.id)}/restore`, { method: "POST" })
      .then(refresh)
      .catch(() => toast.error(t.common.restoreFailed));
  const remove = useMutation({
    mutationFn: () => api<void>(cinemaPath(cinema.id), { method: "DELETE" }),
    onSuccess: async () => {
      await refresh();
      goBack("/cinemas");
      toast.success(t.cinemas.removed(cinema.name), { duration: 10_000, action: { label: t.common.undo, onClick: restore } });
    },
    onError: () => toast.error(t.common.removeFailed),
  });
  return (
    <Button variant="outline" className="h-11" disabled={remove.isPending} onClick={() => remove.mutate()}>
      <Trash2 />
      {t.common.remove}
    </Button>
  );
}
