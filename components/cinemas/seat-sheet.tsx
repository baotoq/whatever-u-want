"use client";

import { useId, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Chip } from "@/components/ui/chip";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { api } from "@/lib/api";
import { cinemaLimits, cinemaPath, spotText, useCinemaChange, type Cinema, type Distance, type SeatInput } from "@/lib/cinemas";
import { useCanWrite } from "@/lib/connectivity";
import { useT } from "@/lib/i18n";

const rows = [..."ABCDEFGHIJKLMNOPQRST"];
const numbers = Array.from({ length: 32 }, (_, i) => i + 1);
const commonRooms = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "IMAX"];

type Choice = Omit<SeatInput, "distance"> & { distance: Distance | "" };

const nothing: Choice = { room: "", roomSize: "", row: "", numbers: [], distance: "", offSide: false, note: "" };

type SeatSheetProps = { cinema: Cinema; open: boolean; onOpenChange: (open: boolean) => void };

/** Keeps what was tapped while it is closed, until it is saved. */
export function SeatSheet({ cinema, open, onOpenChange }: SeatSheetProps) {
  const t = useT();
  const write = useCanWrite();
  const change = useCinemaChange();
  const [seat, setSeat] = useState(nothing);
  const update = (next: Partial<Choice>) => setSeat((now) => ({ ...now, ...next }));

  const known = [...new Set(cinema.seats.map((s) => s.room).filter(Boolean))];
  const rooms = [...known.filter((room) => !commonRooms.includes(room)), ...commonRooms];
  const good = seat.distance === "fine" && !seat.offSide;
  const ready = seat.row !== "" && seat.distance !== "";

  const save = () =>
    change.mutate(() => api<Cinema>(`${cinemaPath(cinema.id)}/seats`, { method: "POST", body: seat }), {
      onSuccess: () => {
        toast.success(t.cinemas.seatSaved(spotText(t, seat)));
        setSeat(nothing);
        onOpenChange(false);
      },
    });

  const setDistance = (distance: "too_close" | "too_far") =>
    update({ distance: seat.distance === distance ? (seat.offSide ? "fine" : "") : distance });
  const setOffSide = () => {
    const offSide = !seat.offSide;
    const distance = seat.distance === "" && offSide ? "fine" : seat.distance === "fine" && !offSide ? "" : seat.distance;
    update({ offSide, distance });
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" className="max-h-[92dvh] rounded-t-4xl">
        <SheetHeader className="pb-3">
          <SheetTitle>{t.cinemas.addSeat}</SheetTitle>
          <SheetDescription>{t.cinemas.seatSheetHint}</SheetDescription>
        </SheetHeader>
        <div className="space-y-5 overflow-y-auto px-6 pb-2">
          <Group label={t.cinemas.row} className="grid grid-cols-8 gap-1.5">
            {rows.map((row) => (
              <Cell key={row} label={row} selected={seat.row === row} onClick={() => update({ row: seat.row === row ? "" : row })} />
            ))}
          </Group>
          <Group label={t.cinemas.number} className="grid grid-cols-8 gap-1.5">
            {numbers.map((n) => {
              const selected = seat.numbers.includes(n);
              return (
                <Cell
                  key={n}
                  label={String(n)}
                  selected={selected}
                  disabled={!selected && seat.numbers.length >= cinemaLimits.seats}
                  onClick={() =>
                    update({ numbers: selected ? seat.numbers.filter((s) => s !== n) : [...seat.numbers, n].sort((a, b) => a - b) })
                  }
                />
              );
            })}
          </Group>
          <Group label={t.cinemas.feeling}>
            <Chip selected={good} aria-pressed={good} onClick={() => update({ distance: good ? "" : "fine", offSide: false })}>
              {t.cinemas.good}
            </Chip>
            {(["too_close", "too_far"] as const).map((distance) => (
              <Chip
                key={distance}
                selected={seat.distance === distance}
                aria-pressed={seat.distance === distance}
                onClick={() => setDistance(distance)}
              >
                {t.cinemas.distances[distance]}
              </Chip>
            ))}
            <Chip selected={seat.offSide} aria-pressed={seat.offSide} onClick={setOffSide}>
              {t.cinemas.offSide}
            </Chip>
          </Group>
          <Group label={t.cinemas.roomLabel}>
            {rooms.map((room) => (
              <Chip
                key={room}
                selected={seat.room === room}
                aria-pressed={seat.room === room}
                onClick={() => update({ room: seat.room === room ? "" : room })}
              >
                {room}
              </Chip>
            ))}
            <Input
              value={rooms.includes(seat.room) ? "" : seat.room}
              maxLength={cinemaLimits.room}
              placeholder={t.cinemas.otherRoom}
              aria-label={t.cinemas.otherRoom}
              className="h-9 w-32 text-base"
              onChange={(e) => update({ room: e.target.value })}
            />
            <span className="basis-full" />
            {(["small", "large"] as const).map((size) => (
              <Chip
                key={size}
                selected={seat.roomSize === size}
                aria-pressed={seat.roomSize === size}
                onClick={() => update({ roomSize: seat.roomSize === size ? "" : size })}
              >
                {t.cinemas[size]}
              </Chip>
            ))}
          </Group>
          <Input
            value={seat.note}
            maxLength={cinemaLimits.seatNote}
            placeholder={t.cinemas.seatNote}
            aria-label={t.cinemas.seatNote}
            className="h-11 text-base"
            onChange={(e) => update({ note: e.target.value })}
          />
        </div>
        <SheetFooter className="pt-3">
          <Button size="lg" className="h-12 text-base" disabled={!ready || change.isPending || write.disabled} onClick={save}>
            {t.cinemas.saveSeat}
          </Button>
          {write.reason && <p className="text-center text-sm text-muted-foreground">{write.reason}</p>}
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}

type GroupProps = { label: string; className?: string; children: ReactNode };

function Group({ label, className = "flex flex-wrap gap-1.5", children }: GroupProps) {
  const id = useId();
  return (
    <div role="group" aria-labelledby={id} className="space-y-2">
      <p id={id} className="text-sm font-medium">
        {label}
      </p>
      <div className={className}>{children}</div>
    </div>
  );
}

type CellProps = { label: string; selected: boolean; disabled?: boolean; onClick: () => void };

function Cell({ label, selected, disabled, onClick }: CellProps) {
  return (
    <Chip selected={selected} aria-pressed={selected} disabled={disabled} className="justify-center px-0 disabled:opacity-50" onClick={onClick}>
      {label}
    </Chip>
  );
}
