"use client";

import { Dices, LocateFixed, Plus } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect } from "react";
import { Filters } from "@/components/places/filters";
import { PlaceCard } from "@/components/places/place-card";
import { PasteButton } from "@/components/quick-add/paste-button";
import { TodayCard } from "@/components/today/today-card";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { useOnline } from "@/lib/connectivity";
import { emptyFilters, filtersFromParams, filtersToParams, hasAnyFilter, type PlaceFilters } from "@/lib/filters";
import { usePlaces } from "@/lib/offline-data";
import { refreshSnapshot } from "@/lib/snapshot";

export default function PlacesPage() {
  const online = useOnline();
  return (
    <div className="flex flex-1 flex-col gap-3 pb-20">
      <TodayCard />
      <div className="flex gap-2">
        <Button asChild size="lg" variant="outline" className="h-12 flex-1 text-base">
          <Link href="/pick">
            <Dices />
            Hôm nay ăn gì?
          </Link>
        </Button>
        <Button asChild size="lg" variant="outline" className="h-12 text-base">
          <Link href="/nearby">
            <LocateFixed />
            Gần đây
          </Link>
        </Button>
      </div>
      <Suspense fallback={<p className="text-muted-foreground">Đang tải...</p>}>
        <PlaceList />
      </Suspense>

      <div className="fixed bottom-6 left-1/2 flex -translate-x-1/2 gap-2">
        <PasteButton />
        {online ? (
          <Button asChild size="lg" className="h-12 rounded-full px-5 text-base shadow-lg">
            <Link href="/places/new">
              <Plus />
              Thêm quán
            </Link>
          </Button>
        ) : (
          <Button size="lg" disabled className="h-12 rounded-full px-5 text-base shadow-lg">
            <Plus />
            Thêm quán
          </Button>
        )}
      </div>
    </div>
  );
}

function PlaceList() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const filters = filtersFromParams(searchParams);

  const places = usePlaces(filters);
  const loaded = places.isSuccess;
  useEffect(() => {
    if (loaded) void refreshSnapshot();
  }, [loaded]);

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
      ) : places.data === undefined && places.unreachable ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-2 text-center">
          <p className="text-4xl">📵</p>
          <p className="font-medium">Chưa có dữ liệu trên máy này, mở lại khi có mạng nhé</p>
        </div>
      ) : places.isError || places.data === undefined ? (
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
        <ul aria-label="Danh sách quán" className="flex flex-col gap-3">
          {places.data.map((place) => (
            <li key={place.id}>
              <PlaceCard place={place} />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
