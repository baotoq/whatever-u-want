import { useQuery } from "@tanstack/react-query";
import { useEffect, useSyncExternalStore } from "react";
import { api, ApiError } from "@/lib/api";
import { filtersToParams, type PlaceFilters } from "@/lib/filters";
import type { Kind } from "@/lib/kinds";
import { filterSnapshot } from "@/lib/offline-filter";
import type { Pick, Place } from "@/lib/places";
import { queryKeys } from "@/lib/query-keys";
import { useSnapshot } from "@/lib/snapshot";
import { current, currentDay, dayOf, type Today } from "@/lib/today";

export type Source = "server" | "stored" | "none";

let storedViews = 0;
const listeners = new Set<() => void>();

function subscribe(fn: () => void) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

export function useShowingStored() {
  return useSyncExternalStore(
    subscribe,
    () => storedViews > 0,
    () => false,
  );
}

function useReportSource(source: Source) {
  useEffect(() => {
    if (source !== "stored") return;
    storedViews++;
    listeners.forEach((fn) => fn());
    return () => {
      storedViews--;
      listeners.forEach((fn) => fn());
    };
  }, [source]);
}

function unreachable(error: unknown) {
  return error instanceof ApiError && error.status === 0;
}

export function usePlaces(filters: PlaceFilters, kind: Kind = "food") {
  const snapshot = useSnapshot();
  const params = filtersToParams(filters);
  if (kind !== "food") params.set("kind", kind);
  const query = params.toString();
  const places = useQuery({
    queryKey: queryKeys.places(filters, kind),
    queryFn: () => api<{ items: Place[] }>(`/api/places${query ? `?${query}` : ""}`),
    select: (data) => data.items,
    placeholderData: (previous) => previous,
  });
  const useStored = !places.data && snapshot !== null && (places.isPending || unreachable(places.error));
  const source: Source = places.data ? "server" : useStored ? "stored" : "none";
  useReportSource(source);
  return {
    data: places.data ?? (useStored ? filterSnapshot(snapshot.places, filters, kind) : undefined),
    source,
    isPending: places.isPending && !useStored,
    isError: places.isError && !useStored,
    unreachable: unreachable(places.error),
    isSuccess: places.isSuccess,
    refetch: places.refetch,
  };
}

export function usePlace(id: string) {
  const snapshot = useSnapshot();
  const place = useQuery({
    queryKey: queryKeys.place(id),
    queryFn: () => api<Place>(`/api/places/${encodeURIComponent(id)}`),
    enabled: id !== "",
  });
  const stored =
    !place.data && (place.isPending || unreachable(place.error))
      ? snapshot?.places.find((p) => p.id === id)
      : undefined;
  const source: Source = place.data ? "server" : stored ? "stored" : "none";
  useReportSource(source);
  return {
    data: place.data ?? stored,
    source,
    isPending: place.isPending && !stored && !(unreachable(place.error) && snapshot),
    error: stored ? null : place.error,
    missingOffline: !place.data && !stored && unreachable(place.error) && snapshot !== null,
  };
}

export function useTodayPick() {
  const snapshot = useSnapshot();
  const today = useQuery({
    queryKey: queryKeys.todayPick,
    queryFn: () => api<{ pick: Pick | null }>("/api/picks/today"),
    select: (data) => data.pick,
  });
  const storedPick = snapshot?.todayPick && dayOf(snapshot.todayPick.at) === currentDay() ? snapshot.todayPick : null;
  const useStored = today.data === undefined && (today.isPending || unreachable(today.error));
  return { data: today.data !== undefined ? today.data : useStored ? storedPick : null };
}

export function useToday() {
  const snapshot = useSnapshot();
  const query = useQuery({ queryKey: queryKeys.today, queryFn: () => api<Today>("/api/today") });
  const today = currentDay();
  return { today, state: current([query.data, snapshot?.today], today), isPending: query.isPending };
}
