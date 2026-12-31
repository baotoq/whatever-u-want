import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { api, ApiError, type Partner } from "@/lib/api";
import { useT } from "@/lib/i18n";
import type { Messages } from "@/lib/messages";
import { queryKeys } from "@/lib/query-keys";

export const traits = [
  "big", "small", "nice", "ugly", "clean", "dirty", "soft_seats", "hard_seats", "big_screen", "good_sound", "cold", "crowded",
] as const;
export type Trait = (typeof traits)[number];

const opposites: Partial<Record<Trait, Trait>> = {
  big: "small", small: "big",
  nice: "ugly", ugly: "nice",
  clean: "dirty", dirty: "clean",
  soft_seats: "hard_seats", hard_seats: "soft_seats",
};

export function toggleTrait(chosen: Trait[], trait: Trait): Trait[] {
  if (chosen.includes(trait)) return chosen.filter((c) => c !== trait);
  return [...chosen.filter((c) => c !== opposites[trait]), trait];
}

export const chains = ["CGV", "Lotte Cinema", "Galaxy", "BHD Star", "Cinestar", "Beta"] as const;

export type RoomSize = "small" | "large";
export type Distance = "fine" | "too_close" | "too_far";

export type Seat = {
  id: string;
  room: string;
  roomSize: RoomSize | null;
  row: string;
  numbers: number[];
  distance: Distance;
  offSide: boolean;
  note: string;
  by: Partner;
  at: string;
};

export type Spot = Pick<Seat, "row" | "numbers">;

export type Advice = {
  room: string;
  size: RoomSize | null;
  good: Spot[];
  fartherThan: string;
  closerThan: string;
  centre: boolean;
};

export type CinemaInput = { name: string; area: string; mapsUrl: string; traits: Trait[]; note: string };

export type Cinema = CinemaInput & {
  id: string;
  createdBy: Partner;
  createdAt: string;
  seats: Seat[];
  advice: Advice[];
};

export type SeatInput = Omit<Seat, "id" | "by" | "at" | "roomSize"> & { roomSize: RoomSize | "" };

export const cinemaLimits = { name: 120, area: 60, mapsUrl: 2000, note: 1000, room: 20, seatNote: 300, seats: 10 } as const;

export const cinemaPath = (id: string) => `/api/cinemas/${encodeURIComponent(id)}`;
export const cinemaHref = (id: string) => `/cinemas/${encodeURIComponent(id)}`;

export function useCinemas() {
  return useQuery({
    queryKey: queryKeys.cinemas,
    queryFn: () => api<{ items: Cinema[] }>("/api/cinemas"),
    select: (data) => data.items,
  });
}

export function useCinema(id: string, refetchOnMount: true | "always" = true) {
  return useQuery({ queryKey: queryKeys.cinema(id), queryFn: () => api<Cinema>(cinemaPath(id)), refetchOnMount });
}

export function useStoreCinema() {
  const queryClient = useQueryClient();
  return (cinema: Cinema) => {
    queryClient.setQueryData(queryKeys.cinema(cinema.id), cinema);
    return queryClient.invalidateQueries({ queryKey: queryKeys.cinemas, exact: true });
  };
}

/** Runs a change that answers with the cinema as it is now. */
export function useCinemaChange() {
  const t = useT();
  const store = useStoreCinema();
  return useMutation({
    mutationFn: (change: () => Promise<Cinema>) => change(),
    onSuccess: store,
    onError: (e) => toast.error(e instanceof ApiError && e.status === 404 ? t.cinemas.gone : t.common.somethingWrong),
  });
}

/** "G7, G8", or the row alone when the number was not kept. */
export function spotText(t: Messages, { row, numbers }: Spot) {
  return numbers.length === 0 ? t.cinemas.rowOnly(row) : numbers.map((n) => `${row}${n}`).join(", ");
}

export function adviceText(t: Messages, advice: Advice) {
  if (advice.good.length > 0) return t.cinemas.takeAgain(advice.good.map((spot) => spotText(t, spot)).join(", "));
  const { fartherThan, closerThan } = advice;
  const hints = [
    fartherThan && closerThan
      ? t.cinemas.between(fartherThan, closerThan)
      : fartherThan
        ? t.cinemas.fartherThan(fartherThan)
        : closerThan
          ? t.cinemas.closerThan(closerThan)
          : "",
    advice.centre ? t.cinemas.moreCentre : "",
  ];
  return t.cinemas.nextTime(hints.filter(Boolean).join(", "));
}

export function roomText(t: Messages, room: string, size: RoomSize | null) {
  return [room && t.cinemas.room(room), size && t.cinemas.roomSizes[size]].filter(Boolean).join(" · ");
}
