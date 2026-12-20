"use client";

import { useQuery } from "@tanstack/react-query";
import { Dices, Plus } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { Filters } from "@/components/places/filters";
import { PlaceCard } from "@/components/places/place-card";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { api } from "@/lib/api";
import { emptyFilters, filtersFromParams, filtersToParams, hasAnyFilter, type PlaceFilters } from "@/lib/filters";
import type { Place } from "@/lib/places";
import { queryKeys } from "@/lib/query-keys";

export default function PlacesPage() {
  return (
    <div className="flex flex-1 flex-col gap-3 pb-20">
      <Button asChild size="lg" className="h-12 w-full text-base">
        <Link href="/pick">
          <Dices />
          Hôm nay ăn gì?
        </Link>
      </Button>
      <Suspense fallback={<p className="text-muted-foreground">Đang tải...</p>}>
        <PlaceList />
      </Suspense>

      <Button asChild size="lg" className="fixed bottom-6 left-1/2 h-12 -translate-x-1/2 rounded-full px-6 text-base shadow-lg">
        <Link href="/places/new">
          <Plus />
          Thêm quán
        </Link>
      </Button>
    </div>
  );
}

function PlaceList() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const filters = filtersFromParams(searchParams);

  const query = filtersToParams(filters).toString();
  const places = useQuery({
    queryKey: queryKeys.places(filters),
    queryFn: () => api<{ items: Place[] }>(`/api/places${query ? `?${query}` : ""}`),
    select: (data) => data.items,
    placeholderData: (previous) => previous,
  });

  const setFilters = (next: PlaceFilters) => {
    const qs = filtersToParams(next).toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };

  const clearFilters = () => {
    setFilters({ ...emptyFilters, includeBlacklisted: filters.includeBlacklisted });
  };

  const filtered = hasAnyFilter(filters);

  return (
    <>
      <Filters value={filters} onChange={setFilters} />
      <div className="flex items-center gap-2">
        <Checkbox
          id="include-blacklisted"
          checked={filters.includeBlacklisted}
          onCheckedChange={(checked) => setFilters({ ...filters, includeBlacklisted: checked === true })}
        />
        <Label htmlFor="include-blacklisted" className="text-sm font-normal text-muted-foreground">
          Hiện cả quán đã chê
        </Label>
        <nav className="ml-auto flex gap-3 text-sm text-muted-foreground">
          <Link href="/tags" className="underline-offset-4 hover:underline">
            Tag
          </Link>
          <Link href="/history" className="underline-offset-4 hover:underline">
            Lịch sử
          </Link>
          <Link href="/missed" className="underline-offset-4 hover:underline">
            Nhớ quán cũ
          </Link>
          <Link href="/removed" className="underline-offset-4 hover:underline">
            Mới xoá
          </Link>
        </nav>
      </div>

      {places.isPending ? (
        <p className="text-muted-foreground">Đang tải...</p>
      ) : places.isError ? (
        <div className="flex flex-col items-start gap-2">
          <p>Không tải được danh sách.</p>
          <Button variant="outline" onClick={() => places.refetch()}>
            Thử lại
          </Button>
        </div>
      ) : places.data.length === 0 && filtered ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-3 text-center">
          <p className="text-4xl">🤷</p>
          <p className="font-medium">Không có quán nào khớp</p>
          <Button variant="outline" onClick={clearFilters}>
            Bỏ lọc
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
    </>
  );
}
