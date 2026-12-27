"use client";

import { useInfiniteQuery } from "@tanstack/react-query";
import { ArrowLeft, Shuffle } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { HistoryEntry } from "@/components/history/history-entry";
import { MonthSummary } from "@/components/history/month-summary";
import { RequiresConnection } from "@/components/requires-connection";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";
import { groupByDay, type HistoryPage } from "@/lib/history";
import { useT } from "@/lib/i18n";
import { queryKeys } from "@/lib/query-keys";

export default function HistoryPageView() {
  const t = useT();
  return (
    <RequiresConnection title={t.history.title}>
      <HistoryPageViewOnline />
    </RequiresConnection>
  );
}

function HistoryPageViewOnline() {
  const t = useT();
  const [month, setMonth] = useState("");
  const sentinel = useRef<HTMLDivElement>(null);
  const timeline = useInfiniteQuery({
    queryKey: queryKeys.history,
    queryFn: ({ pageParam }) =>
      api<HistoryPage>(`/api/picks${pageParam ? `?before=${encodeURIComponent(pageParam)}` : ""}`),
    initialPageParam: "",
    getNextPageParam: (last) => last.next ?? undefined,
  });
  const { hasNextPage, isFetchingNextPage, fetchNextPage } = timeline;

  useEffect(() => {
    const el = sentinel.current;
    if (!el || !hasNextPage) return;
    const observer = new IntersectionObserver((entries) => {
      if (entries[0]?.isIntersecting && !isFetchingNextPage) void fetchNextPage();
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  const pages = timeline.data?.pages ?? [];
  const entries = pages.flatMap((p) => p.items);
  const days = groupByDay(t, entries, pages[0]?.today ?? "");

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <Button variant="ghost" size="icon" asChild>
          <Link href="/" aria-label={t.common.back}>
            <ArrowLeft />
          </Link>
        </Button>
        <h1 className="text-xl font-semibold">{t.history.title}</h1>
      </div>

      <MonthSummary month={month} onMonthChange={setMonth} />

      {timeline.isPending ? (
        <p className="text-muted-foreground">{t.common.loading}</p>
      ) : timeline.isError ? (
        <p>{t.common.loadFailed}</p>
      ) : entries.length === 0 ? (
        <div className="flex flex-col items-center gap-3 py-8 text-center">
          <p className="text-muted-foreground">{t.history.empty}</p>
          <Button asChild>
            <Link href="/pick">
              <Shuffle />
              {t.home.pick}
            </Link>
          </Button>
        </div>
      ) : (
        <div className="space-y-5">
          {days.map((day) => (
            <section key={day.day} className="space-y-2">
              <h2 className="text-sm font-medium text-muted-foreground">{day.label}</h2>
              <ul className="space-y-2">
                {day.entries.map((entry) => (
                  <HistoryEntry key={entry.id} entry={entry} isLastPick={entry.id === day.lastPickId} />
                ))}
              </ul>
            </section>
          ))}
          <div ref={sentinel} />
          {isFetchingNextPage && <p className="text-center text-sm text-muted-foreground">{t.history.loadingMore}</p>}
        </div>
      )}
    </div>
  );
}
