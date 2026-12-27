"use client";

import { useQuery } from "@tanstack/react-query";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";
import { monthLabel, shiftMonth, type MonthSummary as Summary, type Ranked } from "@/lib/history";
import { queryKeys } from "@/lib/query-keys";

export function MonthSummary({ month, onMonthChange }: { month: string; onMonthChange: (month: string) => void }) {
  const summary = useQuery({
    queryKey: queryKeys.summary(month),
    queryFn: () => api<Summary>(`/api/picks/summary${month ? `?month=${month}` : ""}`),
    placeholderData: (previous) => previous,
  });
  const data = summary.data;
  const shown = data?.month ?? month;

  return (
    <section className="space-y-3 rounded-4xl bg-card shadow-md ring-1 ring-foreground/5 p-5">
      <div className="flex items-center justify-between gap-2">
        <Button
          variant="ghost"
          size="icon"
          className="size-11"
          aria-label="Tháng trước"
          disabled={!data || !data.firstMonth || shown <= data.firstMonth}
          onClick={() => onMonthChange(shiftMonth(shown, -1))}
        >
          <ChevronLeft />
        </Button>
        <h2 className="font-semibold">{shown ? monthLabel(shown) : "Tháng này"}</h2>
        <Button
          variant="ghost"
          size="icon"
          className="size-11"
          aria-label="Tháng sau"
          disabled={!data || shown >= data.currentMonth}
          onClick={() => onMonthChange(shiftMonth(shown, 1))}
        >
          <ChevronRight />
        </Button>
      </div>
      {summary.isPending ? (
        <p className="text-sm text-muted-foreground">Đang tính...</p>
      ) : summary.isError || !data ? (
        <p className="text-sm">Không tải được thống kê.</p>
      ) : data.total === 0 ? (
        <p className="text-sm text-muted-foreground">Tháng này chưa chốt quán nào.</p>
      ) : (
        <div className="space-y-3 text-sm">
          <p className="text-base">
            <span className="font-semibold">{data.total}</span> lần chốt ·{" "}
            <span className="font-semibold">{data.places}</span> quán
          </p>
          <TopList title="Quán hay ghé" items={data.topPlaces} />
          <TopList title="Khu hay đi" items={data.topAreas} />
          <TopList title="Món hay ăn" items={data.topTags} />
          <p className="text-muted-foreground">
            {data.partners.map((p) => `${p.displayName} chốt ${p.count} lần`).join(", ")} 🍜
          </p>
        </div>
      )}
    </section>
  );
}

function TopList({ title, items }: { title: string; items: Ranked[] }) {
  if (items.length === 0) return null;
  return (
    <div>
      <p className="text-muted-foreground">{title}</p>
      <ol className="space-y-0.5">
        {items.map((item) => (
          <li key={item.id ?? item.name} className="flex justify-between gap-2">
            <span className="truncate">{item.name}</span>
            <span className="tabular-nums text-muted-foreground">{item.count}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}
