"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";
import { cinemaHref, type Cinema } from "@/lib/cinemas";
import { useT } from "@/lib/i18n";
import type { LinkMatch } from "@/lib/maps-lookup";
import { placeHref, type Place } from "@/lib/places";

type PlaceMatchWarningProps = { title: string; matches: LinkMatch[]; cinemas?: Pick<Cinema, "id" | "name">[] };

export function PlaceMatchWarning({ title, matches, cinemas = [] }: PlaceMatchWarningProps) {
  const t = useT();
  return (
    <div role="status" className="space-y-2 rounded-3xl bg-amber-50 p-4 text-sm text-amber-900">
      <p className="font-medium">{title}</p>
      <ul className="space-y-2">
        {matches.map((m) => (
          <MatchRow key={m.id} match={m} />
        ))}
        {cinemas.map(({ id, name }) => (
          <li key={id}>
            <span className="font-medium">{name}</span> ({t.outings.cinemas})
            <div className="mt-1">
              <Button type="button" size="sm" variant="outline" asChild>
                <Link href={cinemaHref(id)}>{t.cinemas.open}</Link>
              </Button>
            </div>
          </li>
        ))}
      </ul>
      <p className="text-xs">{t.link.canSaveAgain}</p>
    </div>
  );
}

function MatchRow({ match }: { match: LinkMatch }) {
  const t = useT(match.kind);
  const router = useRouter();
  const queryClient = useQueryClient();
  const restore = useMutation({
    mutationFn: () => api<Place>(`/api/places/${match.id}/restore`, { method: "POST" }),
    onSuccess: async (place) => {
      await queryClient.invalidateQueries({ queryKey: ["places"] });
      toast.success(t.place.restoredName(place.name));
      router.push(placeHref(place.id));
    },
    onError: () => toast.error(t.common.restoreFailed),
  });

  return (
    <li>
      <span className="font-medium">{match.name}</span>{" "}
      ({match.removedAt ? t.link.justRemoved : t.status[match.status]})
      {match.blacklist && (
        <p className="text-xs">
          {t.link.blacklistedBy(match.blacklist.by.displayName, match.blacklist.reason)}
        </p>
      )}
      <div className="mt-1">
        {match.removedAt ? (
          <Button type="button" size="sm" variant="outline" disabled={restore.isPending} onClick={() => restore.mutate()}>
            {t.common.restore}
          </Button>
        ) : (
          <Button type="button" size="sm" variant="outline" asChild>
            <Link href={placeHref(match.id)}>{t.link.openPlace}</Link>
          </Button>
        )}
      </div>
    </li>
  );
}
