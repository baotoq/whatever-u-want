"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, RotateCcw } from "lucide-react";
import Link from "next/link";
import { toast } from "sonner";
import { RequiresConnection } from "@/components/requires-connection";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";
import { useT } from "@/lib/i18n";
import { formatDate } from "@/lib/messages";
import type { Place } from "@/lib/places";
import { queryKeys } from "@/lib/query-keys";

const restoreWindowMs = 30 * 24 * 60 * 60 * 1000;

export default function RemovedPlacesPage() {
  const t = useT();
  return (
    <RequiresConnection title={t.removed.title}>
      <RemovedPlacesPageOnline />
    </RequiresConnection>
  );
}

function RemovedPlacesPageOnline() {
  const t = useT();
  const queryClient = useQueryClient();
  const removed = useQuery({
    queryKey: queryKeys.removedPlaces,
    queryFn: () => api<{ items: Place[] }>("/api/places/removed"),
    select: (data) => data.items,
  });
  const restore = useMutation({
    mutationFn: (place: Place) => api<Place>(`/api/places/${place.id}/restore`, { method: "POST" }),
    onSuccess: (place) => {
      queryClient.setQueryData(queryKeys.place(place.id), place);
      toast.success(t.place.restoredName(place.name));
      return queryClient.invalidateQueries({ queryKey: ["places"] });
    },
    onError: () => toast.error(t.common.restoreFailed),
  });

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <Button variant="ghost" size="icon" asChild>
          <Link href="/" aria-label={t.common.back}>
            <ArrowLeft />
          </Link>
        </Button>
        <h1 className="text-xl font-semibold">{t.removed.title}</h1>
      </div>
      <p className="text-sm text-muted-foreground">{t.removed.hint}</p>
      {removed.isPending ? (
        <p className="text-muted-foreground">{t.common.loading}</p>
      ) : removed.isError ? (
        <p>{t.common.loadFailed}</p>
      ) : removed.data.length === 0 ? (
        <p className="py-8 text-center text-muted-foreground">{t.removed.empty}</p>
      ) : (
        <ul className="space-y-2">
          {removed.data.map((place) => (
            <li key={place.id} className="flex items-center justify-between gap-3 rounded-4xl bg-card shadow-md ring-1 ring-foreground/5 p-5">
              <div className="min-w-0">
                <p className="truncate font-medium">{place.name}</p>
                {place.removedAt && (
                  <p className="text-xs text-muted-foreground">
                    {t.removed.until(
                      formatDate(t, place.removedAt, { dateStyle: "medium" }),
                      formatDate(t, Date.parse(place.removedAt) + restoreWindowMs, { dateStyle: "medium" }),
                    )}
                  </p>
                )}
              </div>
              <Button
                variant="outline"
                className="h-10 shrink-0"
                disabled={restore.isPending}
                onClick={() => restore.mutate(place)}
              >
                <RotateCcw />
                {t.common.restore}
              </Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
