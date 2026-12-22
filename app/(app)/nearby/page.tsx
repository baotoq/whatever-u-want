"use client";

import { ArrowLeft, LocateFixed } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { FindOldPlaces } from "@/components/nearby/find-old-places";
import { Filters } from "@/components/places/filters";
import { PlaceCard } from "@/components/places/place-card";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { emptyFilters, type PlaceFilters } from "@/lib/filters";
import { locate, locationMessage, type Location } from "@/lib/location";
import { distanceLabel, sortByDistance } from "@/lib/nearby";
import { usePlaces } from "@/lib/offline-data";

type Here = { kind: "loading" } | { kind: "ready"; location: Location } | { kind: "failed"; message: string };

const roughLimit = 500;
const timeFormat = new Intl.DateTimeFormat("vi-VN", { timeStyle: "short" });

function find(fresh: boolean): Promise<Here> {
  return locate(fresh).then(
    (location): Here => ({ kind: "ready", location }),
    (e): Here => ({ kind: "failed", message: locationMessage(e) }),
  );
}

export default function NearbyPage() {
  const [here, setHere] = useState<Here>({ kind: "loading" });
  const [filters, setFilters] = useState<PlaceFilters>(emptyFilters);
  const places = usePlaces(filters);

  useEffect(() => {
    let current = true;
    void find(false).then((next) => {
      if (current) setHere(next);
    });
    return () => {
      current = false;
    };
  }, []);

  async function refresh() {
    setHere({ kind: "loading" });
    setHere(await find(true));
  }

  const sorted = here.kind === "ready" && places.data ? sortByDistance(places.data, here.location) : null;

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <Button variant="ghost" size="icon" asChild>
          <Link href="/" aria-label="Quay lại">
            <ArrowLeft />
          </Link>
        </Button>
        <h1 className="text-xl font-semibold">Gần đây</h1>
      </div>

      {here.kind === "failed" ? (
        <div className="flex flex-col items-center gap-3 py-8 text-center">
          <p role="alert">{here.message}</p>
          <div className="flex gap-2">
            <Button variant="outline" asChild>
              <Link href="/">Về danh sách</Link>
            </Button>
            <Button onClick={() => void refresh()}>Thử lại</Button>
          </div>
        </div>
      ) : here.kind === "loading" ? (
        <p role="status" className="text-muted-foreground">
          Đang tìm bạn ở đâu…
        </p>
      ) : (
        <>
          <Filters value={filters} onChange={setFilters} />
          <div className="flex items-center gap-2">
            <Checkbox
              id="nearby-blacklisted"
              checked={filters.includeBlacklisted}
              onCheckedChange={(checked) => setFilters({ ...filters, includeBlacklisted: checked === true })}
            />
            <Label htmlFor="nearby-blacklisted" className="text-sm font-normal text-muted-foreground">
              Hiện cả quán đã chê
            </Label>
          </div>
          <div className="flex items-center justify-between gap-2 text-sm text-muted-foreground">
            <p>
              Vị trí lúc {timeFormat.format(new Date(here.location.at))}
              {here.location.accuracy > roughLimit && `, chỉ chính xác khoảng ${Math.round(here.location.accuracy)} m`}
            </p>
            <Button variant="outline" size="sm" className="h-9" onClick={() => void refresh()}>
              <LocateFixed />
              Cập nhật vị trí
            </Button>
          </div>

          {!sorted ? (
            <p className="text-muted-foreground">{places.isPending ? "Đang tải..." : "Không tải được, thử lại sau."}</p>
          ) : sorted.near.length + sorted.unknown.length === 0 ? (
            <p className="py-8 text-center text-muted-foreground">Không có quán nào khớp.</p>
          ) : (
            <>
              <ul aria-label="Quán gần đây" className="space-y-3">
                {sorted.near.map(({ place, metres }) => (
                  <li key={place.id}>
                    <PlaceCard place={place} distance={distanceLabel(metres, place.position?.exact ?? false)} />
                  </li>
                ))}
              </ul>
              <FindOldPlaces places={sorted.unknown} />
              {sorted.unknown.length > 0 && (
                <section className="space-y-3 pt-2">
                  <h2 className="font-medium">Chưa có vị trí</h2>
                  <p className="text-sm text-muted-foreground">
                    Mở quán rồi bấm &ldquo;Đang ở quán này&rdquo; khi bạn đang ở đó.
                  </p>
                  <ul aria-label="Quán chưa có vị trí" className="space-y-3">
                    {sorted.unknown.map((place) => (
                      <li key={place.id}>
                        <PlaceCard place={place} />
                      </li>
                    ))}
                  </ul>
                </section>
              )}
            </>
          )}
        </>
      )}
    </div>
  );
}
