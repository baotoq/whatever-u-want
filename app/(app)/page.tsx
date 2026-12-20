"use client";

import { useQuery } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import Link from "next/link";
import { PlaceCard } from "@/components/places/place-card";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";
import type { Place } from "@/lib/places";
import { queryKeys } from "@/lib/query-keys";

export default function PlacesPage() {
  const places = useQuery({
    queryKey: queryKeys.places(),
    queryFn: () => api<{ items: Place[] }>("/api/places"),
    select: (data) => data.items,
  });

  return (
    <div className="flex flex-1 flex-col gap-3 pb-20">
      {places.isPending ? (
        <p className="text-muted-foreground">Đang tải...</p>
      ) : places.isError ? (
        <div className="flex flex-col items-start gap-2">
          <p>Không tải được danh sách.</p>
          <Button variant="outline" onClick={() => places.refetch()}>
            Thử lại
          </Button>
        </div>
      ) : places.data.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-2 text-center">
          <p className="text-4xl">🍽️</p>
          <p className="font-medium">Chưa có quán nào</p>
          <p className="text-sm text-muted-foreground">Lưu quán đầu tiên để bắt đầu.</p>
        </div>
      ) : (
        places.data.map((place) => <PlaceCard key={place.id} place={place} />)
      )}

      <Button asChild size="lg" className="fixed bottom-6 left-1/2 h-12 -translate-x-1/2 rounded-full px-6 text-base shadow-lg">
        <Link href="/places/new">
          <Plus />
          Thêm quán
        </Link>
      </Button>
    </div>
  );
}
