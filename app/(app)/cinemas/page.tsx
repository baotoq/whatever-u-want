"use client";

import { Plus } from "lucide-react";
import Link from "next/link";
import { BackButton } from "@/components/back-button";
import { AdviceLines } from "@/components/cinemas/advice-lines";
import { TraitBadges } from "@/components/cinemas/trait-badges";
import { RequiresConnection } from "@/components/requires-connection";
import { Button } from "@/components/ui/button";
import { cinemaHref, useCinemas, type Cinema } from "@/lib/cinemas";
import { useT } from "@/lib/i18n";

export default function CinemasPage() {
  const t = useT();
  return (
    <RequiresConnection title={t.cinemas.title}>
      <Cinemas />
    </RequiresConnection>
  );
}

function Cinemas() {
  const t = useT();
  const cinemas = useCinemas();

  return (
    <div className="flex flex-1 flex-col gap-4 pb-20">
      <div className="flex items-center gap-2">
        <BackButton />
        <h1 className="text-xl font-semibold">{t.cinemas.title}</h1>
      </div>
      {cinemas.isPending ? (
        <p className="text-muted-foreground">{t.common.loading}</p>
      ) : cinemas.data === undefined ? (
        <div className="flex flex-col items-start gap-2">
          <p>{t.common.loadFailed}</p>
          <Button variant="outline" onClick={() => cinemas.refetch()}>
            {t.common.retry}
          </Button>
        </div>
      ) : cinemas.data.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-2 text-center">
          <p className="text-4xl">🎬</p>
          <p className="font-medium">{t.cinemas.empty}</p>
          <p className="text-sm text-muted-foreground">{t.cinemas.emptyHint}</p>
        </div>
      ) : (
        <ul aria-label={t.cinemas.list} className="flex flex-col gap-3">
          {cinemas.data.map((cinema) => (
            <li key={cinema.id}>
              <CinemaCard cinema={cinema} />
            </li>
          ))}
        </ul>
      )}
      <div className="fixed bottom-6 left-1/2 -translate-x-1/2">
        <Button asChild size="lg" className="h-12 rounded-full px-5 text-base shadow-lg">
          <Link href="/cinemas/new">
            <Plus />
            {t.cinemas.add}
          </Link>
        </Button>
      </div>
    </div>
  );
}

function CinemaCard({ cinema }: { cinema: Cinema }) {
  return (
    <Link
      href={cinemaHref(cinema.id)}
      className="block space-y-2 rounded-4xl bg-card p-5 shadow-md ring-1 ring-foreground/5 transition-colors hover:bg-muted/50"
    >
      <div>
        <h2 className="text-lg font-semibold">{cinema.name}</h2>
        {cinema.area && <p className="text-sm text-muted-foreground">{cinema.area}</p>}
      </div>
      <TraitBadges traits={cinema.traits} />
      <AdviceLines advice={cinema.advice} />
    </Link>
  );
}
