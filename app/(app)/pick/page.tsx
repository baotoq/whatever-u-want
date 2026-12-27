"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, CalendarDays, Check, History, Plus, RotateCcw, Shuffle, SlidersHorizontal, Undo2, Utensils } from "lucide-react";
import Link from "next/link";
import { useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import { toast } from "sonner";
import { SkipList } from "@/components/picker/skip-list";
import { SuggestionCard } from "@/components/picker/suggestion-card";
import { FilterSheet } from "@/components/places/filter-sheet";
import { BlacklistDialog, usePlaceAction } from "@/components/places/place-actions";
import { LockButtons } from "@/components/today/lock-buttons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { api, ApiError, type Partner } from "@/lib/api";
import { emptyFilters, sheetFilterCount, type PlaceFilters } from "@/lib/filters";
import {
  excludedIds,
  filtersKeyOf,
  loadPickerFilters,
  loadRound,
  newRound,
  pickerFilters,
  savePickerFilters,
  saveRound,
  showPlace,
  skipCurrent,
  undoSkip,
  type Round,
} from "@/lib/picker-round";
import { placeHref, type Pick, type Place, type SuggestResult } from "@/lib/places";
import { needsConnection, useCanWrite, useOnline } from "@/lib/connectivity";
import { LocationError, locationMessage } from "@/lib/location";
import { nextLimit, placesWithin } from "@/lib/nearby";
import { usePlace, useToday, useTodayPick } from "@/lib/offline-data";
import { queryKeys } from "@/lib/query-keys";
import { lockedWhen, whenName } from "@/lib/today";

type Outcome = { kind: "empty" } | { kind: "exhausted"; poolSize: number };

type SuggestRequest = { filters: PlaceFilters; exclude: string[] };

const subscribeNothing = () => () => {};

export default function PickPage() {
  const onClient = useSyncExternalStore(
    subscribeNothing,
    () => true,
    () => false,
  );
  return onClient ? <Picker /> : <p className="text-muted-foreground">Đang chọn...</p>;
}

function Picker() {
  const queryClient = useQueryClient();
  const [filters, setFilters] = useState<PlaceFilters>(() => loadPickerFilters());
  const [round, setRound] = useState<Round>(() => loadRound(filtersKeyOf(filters)));
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [unknown, setUnknown] = useState(0);

  const me = useQuery({
    queryKey: queryKeys.me,
    queryFn: () => api<{ partner: Partner }>("/api/auth/me"),
  });

  const online = useOnline();
  const today = useTodayPick();
  const date = useToday();
  const meal = date.state?.plan.meal;

  const suggest = useMutation({
    mutationFn: async ({ filters: f, exclude }: SuggestRequest) => {
      const reach = f.withinKm ? await placesWithin(f, f.withinKm) : null;
      setUnknown(reach?.unknown ?? 0);
      if (reach?.ids.length === 0) return { place: null, poolSize: 0, remaining: 0 };
      return api<SuggestResult>("/api/picker/suggest", {
        method: "POST",
        body: {
          filters: { status: f.status, tags: f.tag, area: f.area.trim(), price: f.price },
          exclude,
          ...(reach ? { within: reach.ids } : {}),
          ...(meal ? { meal } : {}),
        },
      });
    },
    onSuccess: (res) => {
      if (res.place) {
        queryClient.setQueryData(queryKeys.place(res.place.id), res.place);
        const id = res.place.id;
        setRound((r) => showPlace(r, id));
        setOutcome(null);
      } else {
        setOutcome(res.poolSize === 0 ? { kind: "empty" } : { kind: "exhausted", poolSize: res.poolSize });
      }
    },
  });

  const lock = useMutation({
    mutationFn: ({ placeId, passed }: { placeId: string; passed: string[] }) =>
      api<Pick>("/api/picks", { method: "POST", body: { placeId, passed } }),
    onSuccess: (pick) => {
      queryClient.setQueryData(queryKeys.todayPick, { pick });
      void queryClient.invalidateQueries({ queryKey: queryKeys.today });
      queryClient.setQueryData(queryKeys.place(pick.place.id), pick.place);
      toast.success(`Chốt ${pick.place.name}!`);
    },
    onError: (e) => {
      toast.error(
        e instanceof ApiError && (e.status === 404 || e.status === 409)
          ? "Quán này vừa bị chê hoặc xoá, chọn quán khác nhé."
          : "Không chốt được, thử lại sau.",
      );
      void queryClient.invalidateQueries({ queryKey: queryKeys.place(round.currentId ?? "") });
    },
  });

  const currentId = round.currentId;
  const current = usePlace(currentId ?? "");

  useEffect(() => {
    saveRound(round);
  }, [round]);

  const gone =
    (current.error instanceof ApiError && current.error.status === 404) ||
    current.data?.status === "blacklisted" ||
    Boolean(current.data?.removedAt);

  const needsSuggestion = round.currentId === null || gone;
  const { mutate, isPending, isError } = suggest;
  useEffect(() => {
    if (online && needsSuggestion && outcome === null && !isPending && !isError) {
      mutate({ filters, exclude: excludedIds({ ...round, currentId: null }) });
    }
  }, [online, needsSuggestion, filters, round, outcome, isPending, isError, mutate]);

  const skip = (place: Place) => {
    if (me.data) {
      setRound((r) => skipCurrent(r, place.name, me.data.partner));
    }
  };

  const undo = () => {
    setRound(undoSkip(round));
    setOutcome(null);
  };

  const startOver = () => {
    setRound(newRound(filtersKeyOf(filters)));
    setOutcome(null);
  };

  const changeFilters = (next: PlaceFilters) => {
    const f = pickerFilters(next);
    savePickerFilters(f);
    setFilters(f);
    setRound(newRound(filtersKeyOf(f)));
    setOutcome(null);
  };

  const limitTo = (withinKm: PlaceFilters["withinKm"]) => {
    suggest.reset();
    changeFilters({ ...filters, withinKm });
  };
  const wider = filters.withinKm && nextLimit(filters.withinKm);

  const filterCount = sheetFilterCount(filters);
  const canUndo = round.history.length > 0;
  const clearFiltersButton = filterCount > 0 && (
    <Button variant="outline" onClick={() => changeFilters(emptyFilters)}>
      Bỏ lọc
    </Button>
  );

  return (
    <div className="flex flex-1 flex-col gap-4">
      <div className="flex items-center gap-2">
        <Button variant="ghost" size="icon" asChild>
          <Link href="/" aria-label="Về danh sách">
            <ArrowLeft />
          </Link>
        </Button>
        <h1 className="text-lg font-semibold">Hôm nay ăn gì?</h1>
        <FilterSheet value={filters} onChange={changeFilters} showDistance>
          <Button variant="outline" className="ml-auto h-10 gap-1.5" aria-label="Bộ lọc">
            <SlidersHorizontal />
            Lọc
            {filterCount > 0 && <Badge className="ml-0.5 h-5 min-w-5 px-1">{filterCount}</Badge>}
          </Button>
        </FilterSheet>
      </div>

      {today.data ? <TodayPick pick={today.data} today={date.today} /> : <PlaceForTheDate {...date} />}

      {filters.withinKm && unknown > 0 && (
        <p className="text-sm text-muted-foreground">
          {unknown} quán <Link href="/nearby" className="underline underline-offset-4">chưa có vị trí</Link> nên không tính.
        </p>
      )}

      {!online && !(current.data && !gone) ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-2 text-center">
          <p className="text-4xl">📵</p>
          <p className="font-medium">Cần có mạng để chọn quán</p>
        </div>
      ) : suggest.error instanceof LocationError ? (
        <div className="flex flex-col items-center gap-3 py-8 text-center">
          <p role="alert">{locationMessage(suggest.error)}</p>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => suggest.reset()}>
              Thử lại
            </Button>
            <Button onClick={() => limitTo(null)}>Bỏ giới hạn khoảng cách</Button>
          </div>
        </div>
      ) : suggest.isError ? (
        <div className="flex flex-col items-start gap-2">
          <p>Không chọn được, thử lại nhé.</p>
          <Button variant="outline" onClick={() => suggest.reset()}>
            Thử lại
          </Button>
        </div>
      ) : outcome?.kind === "empty" && filters.withinKm ? (
        <div className="flex flex-col items-center gap-3 py-8 text-center">
          <p className="text-4xl">🚶</p>
          <p className="font-medium">Không có quán nào trong {filters.withinKm} km</p>
          <Button onClick={() => limitTo(wider)}>{wider ? `Tìm trong ${wider} km` : "Bỏ giới hạn khoảng cách"}</Button>
        </div>
      ) : outcome?.kind === "empty" && filterCount > 0 ? (
        <div className="flex flex-col items-center gap-3 py-8 text-center">
          <p className="text-4xl">🤷</p>
          <p className="font-medium">Không có quán nào khớp</p>
          {clearFiltersButton}
        </div>
      ) : outcome?.kind === "empty" ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-3 text-center">
          <p className="text-4xl">🍽️</p>
          <p className="font-medium">Chưa có quán nào để chọn</p>
          <Button asChild>
            <Link href="/places/new">
              <Plus />
              Thêm quán
            </Link>
          </Button>
        </div>
      ) : outcome?.kind === "exhausted" ? (
        <div className="flex flex-col items-center gap-3 py-8 text-center">
          <p className="text-4xl">🙃</p>
          <p className="font-medium">{outcome.poolSize === 1 ? "Không còn quán nào khác" : "Bỏ qua hết rồi"}</p>
          <div className="flex flex-wrap justify-center gap-2">
            {canUndo && (
              <Button variant="outline" onClick={undo}>
                <Undo2 />
                Quay lại
              </Button>
            )}
            {clearFiltersButton}
            <Button onClick={startOver}>
              <RotateCcw />
              Chọn lại từ đầu
            </Button>
          </div>
        </div>
      ) : current.data && !gone ? (
        <>
          <SuggestionCard place={current.data} />
          <div className="flex gap-2">
            <Button variant="outline" size="lg" className="h-12" disabled={!canUndo || !online} onClick={undo}>
              <Undo2 />
              Quay lại
            </Button>
            <Button
              variant="secondary"
              size="lg"
              className="h-12 flex-1 text-base"
              disabled={!me.data || !online}
              onClick={() => current.data && skip(current.data)}
            >
              <Shuffle />
              Đổi quán khác
            </Button>
          </div>
          {today.data?.place.id === current.data.id ? (
            <div className="flex gap-2">
              <Button size="lg" className="h-12 flex-1 text-base" disabled>
                <Check />
                Đã chốt hôm nay
              </Button>
              <BlacklistDialog place={current.data} onBlacklisted={skip} />
            </div>
          ) : (
            <LockButtons
              place={current.data}
              passed={round.history.map((s) => s.placeId)}
              disabled={lock.isPending || !online}
              onLockToday={() =>
                current.data &&
                lock.mutate({ placeId: current.data.id, passed: round.history.map((s) => s.placeId) })
              }
            >
              <BlacklistDialog place={current.data} onBlacklisted={skip} />
            </LockButtons>
          )}
          {!online && <p className="text-sm text-muted-foreground">{needsConnection}</p>}
        </>
      ) : (
        <p className="text-muted-foreground">Đang chọn...</p>
      )}

      <SkipList skips={round.history} />

      <div className="grid grid-cols-2 gap-2">
        <Button variant="outline" className="h-11" asChild>
          <Link href="/missed">
            <History />
            Nhớ quán cũ
          </Link>
        </Button>
        <Button variant="outline" className="h-11" asChild>
          <Link href="/history">
            <CalendarDays />
            Lịch sử
          </Link>
        </Button>
      </div>
    </div>
  );
}

function TodayPick({ pick, today }: { pick: Pick; today: string }) {
  const action = usePlaceAction(pick.place);
  const write = useCanWrite();

  return (
    <Banner
      when="Hôm nay"
      place={pick.place}
      note={`${pick.by.displayName} chốt ${lockedWhen(pick.agreedAt ?? pick.at, today)}`}
    >
      {pick.place.status === "want_to_try" && (
        <Button
          size="sm"
          variant="outline"
          disabled={action.isPending || write.disabled}
          onClick={() =>
            action.mutate(
              () => api<Place>(`/api/places/${pick.place.id}/status`, { method: "PUT", body: { status: "been_there" } }),
              { onSuccess: () => toast.success("Đã đánh dấu đã đi") },
            )
          }
        >
          Đã ăn rồi
        </Button>
      )}
    </Banner>
  );
}

function PlaceForTheDate({ state, today }: ReturnType<typeof useToday>) {
  const plan = state?.plan;
  if (!state?.suggestion || !plan?.day || !plan.lockedBy || !plan.lockedAt) return null;
  return (
    <Banner
      when={whenName(plan.day, plan.meal, today)}
      place={state.suggestion}
      note={`${plan.lockedBy.displayName} chốt ${lockedWhen(plan.lockedAt, today)}`}
    />
  );
}

function Banner({ when, place, note, children }: { when: string; place: Place; note: string; children?: ReactNode }) {
  return (
    <div className="flex items-center gap-3 rounded-xl bg-primary-container text-on-primary-container p-3 text-sm">
      <Utensils className="size-5 shrink-0 text-primary" />
      <div className="min-w-0 flex-1">
        <p className="truncate">
          {when} ăn{" "}
          <Link href={placeHref(place.id)} className="font-medium underline-offset-4 hover:underline">
            {place.name}
          </Link>
        </p>
        <p className="text-xs text-muted-foreground">{note}</p>
      </div>
      {children}
    </div>
  );
}
