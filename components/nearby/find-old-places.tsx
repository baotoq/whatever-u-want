"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { api, ApiError } from "@/lib/api";
import { useCanWrite } from "@/lib/connectivity";
import { useT } from "@/lib/i18n";
import { type Kind } from "@/lib/kinds";
import { lookupFailure, looksLikeMapsLink } from "@/lib/maps-lookup";
import type { Place } from "@/lib/places";

type Progress = { done: number; total: number; missing: string[]; running: boolean; stopped?: string };

export function FindOldPlaces({ places, kind }: { places: Place[]; kind?: Kind }) {
  const t = useT(kind);
  const [progress, setProgress] = useState<Progress | null>(null);
  const mounted = useRef(true);
  const queryClient = useQueryClient();
  const write = useCanWrite();
  const waiting = places.filter((p) => looksLikeMapsLink(p.mapsUrl));

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  async function start() {
    const missing: string[] = [];
    let done = 0;
    let stopped: string | undefined;
    setProgress({ done, total: waiting.length, missing, running: true });
    for (const place of waiting) {
      if (!mounted.current) break;
      try {
        const res = await api<{ found: boolean }>(`/api/places/${place.id}/position/find`, { method: "POST" });
        if (!res.found) missing.push(place.name);
      } catch (e) {
        if (!(e instanceof ApiError && e.status === 404)) {
          stopped = lookupFailure(t, e);
          break;
        }
      }
      done++;
      setProgress({ done, total: waiting.length, missing: [...missing], running: true });
    }
    await queryClient.invalidateQueries({ queryKey: ["places"] });
    await queryClient.invalidateQueries({ queryKey: ["place"] });
    setProgress({ done, total: waiting.length, missing, running: false, stopped });
  }

  if (waiting.length === 0 && !progress) return null;
  return (
    <div className="space-y-2 rounded-3xl bg-card shadow-md ring-1 ring-foreground/5 p-4 text-sm">
      {progress && (
        <p role="status">
          {progress.running
            ? t.nearby.finding(progress.done, progress.total)
            : t.nearby.found(progress.done - progress.missing.length, progress.total)}
        </p>
      )}
      {progress && !progress.running && progress.missing.length > 0 && (
        <p className="text-muted-foreground">{t.nearby.notFoundPlaces(progress.missing.join(", "))}</p>
      )}
      {progress?.stopped && <p className="text-muted-foreground">{progress.stopped}</p>}
      {waiting.length > 0 && !progress?.running && (
        <Button variant="outline" className="h-10" disabled={write.disabled} onClick={() => void start()}>
          {t.nearby.findOld}
        </Button>
      )}
    </div>
  );
}
