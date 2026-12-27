"use client";

import { useQuery } from "@tanstack/react-query";
import { useRating } from "@/components/ratings/use-rating";
import { api, type Partner } from "@/lib/api";
import { useCanWrite } from "@/lib/connectivity";
import { useT } from "@/lib/i18n";
import { ratingFaces, ratings, type Rating } from "@/lib/places";
import { queryKeys } from "@/lib/query-keys";
import { useSnapshot } from "@/lib/snapshot";
import { cn } from "@/lib/utils";

type RatingFacesProps = { placeId: string; pickId?: string; given: Rating[]; disabled?: boolean };

export function RatingFaces({ placeId, pickId, given, disabled = false }: RatingFacesProps) {
  const t = useT();
  const snapshot = useSnapshot();
  const me = useQuery({ queryKey: queryKeys.me, queryFn: () => api<{ partner: Partner }>("/api/auth/me") });
  const partner = me.data?.partner ?? snapshot?.partner;
  const rate = useRating(placeId, pickId);
  const write = useCanWrite();

  const mine = given.find((r) => r.by.id === partner?.id)?.value;
  const theirs = given.filter((r) => r.by.id !== partner?.id);

  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
      <div role="group" aria-label={t.rating.group} className="flex gap-1">
        {ratings.map((value) => (
          <button
            key={value}
            type="button"
            aria-pressed={mine === value}
            disabled={disabled || write.disabled || rate.isPending || !partner}
            className={cn(
              "flex h-11 items-center gap-1 rounded-full border px-3 text-sm transition-colors enabled:hover:bg-muted disabled:opacity-60",
              mine === value ? "border-primary bg-primary/10 font-medium text-foreground enabled:hover:bg-primary/15" : "text-muted-foreground",
            )}
            onClick={() => rate.mutate(mine === value ? null : value)}
          >
            <span aria-hidden>{ratingFaces[value]}</span>
            {t.rating[value]}
          </button>
        ))}
      </div>
      {theirs.map((r) => (
        <p key={r.by.id} className="text-sm text-muted-foreground">
          {r.by.displayName}: {ratingFaces[r.value]} {t.rating[r.value]}
        </p>
      ))}
    </div>
  );
}
