"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, RotateCcw } from "lucide-react";
import Link from "next/link";
import { toast } from "sonner";
import { RequiresConnection } from "@/components/requires-connection";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";
import type { Place } from "@/lib/places";
import { queryKeys } from "@/lib/query-keys";

const dateFormat = new Intl.DateTimeFormat("vi-VN", { dateStyle: "medium" });
const restoreWindowMs = 30 * 24 * 60 * 60 * 1000;

export default function RemovedPlacesPage() {
  return (
    <RequiresConnection title="Mới xoá">
      <RemovedPlacesPageOnline />
    </RequiresConnection>
  );
}

function RemovedPlacesPageOnline() {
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
      toast.success(`Đã khôi phục ${place.name}`);
      return queryClient.invalidateQueries({ queryKey: ["places"] });
    },
    onError: () => toast.error("Không khôi phục được, thử lại sau."),
  });

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <Button variant="ghost" size="icon" asChild>
          <Link href="/" aria-label="Quay lại">
            <ArrowLeft />
          </Link>
        </Button>
        <h1 className="text-xl font-semibold">Mới xoá</h1>
      </div>
      <p className="text-sm text-muted-foreground">Quán đã xoá khôi phục được trong 30 ngày.</p>
      {removed.isPending ? (
        <p className="text-muted-foreground">Đang tải...</p>
      ) : removed.isError ? (
        <p>Không tải được, thử lại sau.</p>
      ) : removed.data.length === 0 ? (
        <p className="py-8 text-center text-muted-foreground">Không có quán nào mới xoá.</p>
      ) : (
        <ul className="space-y-2">
          {removed.data.map((place) => (
            <li key={place.id} className="flex items-center justify-between gap-3 rounded-4xl bg-card shadow-md ring-1 ring-foreground/5 p-5">
              <div className="min-w-0">
                <p className="truncate font-medium">{place.name}</p>
                {place.removedAt && (
                  <p className="text-xs text-muted-foreground">
                    Xoá {dateFormat.format(new Date(place.removedAt))}, còn đến{" "}
                    {dateFormat.format(new Date(new Date(place.removedAt).getTime() + restoreWindowMs))}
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
                Khôi phục
              </Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
