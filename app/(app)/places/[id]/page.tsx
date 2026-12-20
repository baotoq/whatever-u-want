"use client";

import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, MapPin } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { api, ApiError } from "@/lib/api";
import { priceBandLabels, statusLabels, type Place } from "@/lib/places";
import { queryKeys } from "@/lib/query-keys";

const dateFormat = new Intl.DateTimeFormat("vi-VN", { dateStyle: "medium", timeStyle: "short" });

export default function PlaceDetailPage() {
  const { id } = useParams<{ id: string }>();
  const place = useQuery({
    queryKey: queryKeys.place(id),
    queryFn: () => api<Place>(`/api/places/${encodeURIComponent(id)}`),
  });

  return (
    <div className="space-y-4">
      <Button variant="ghost" size="icon" asChild>
        <Link href="/" aria-label="Quay lại">
          <ArrowLeft />
        </Link>
      </Button>
      {place.isPending ? (
        <p className="text-muted-foreground">Đang tải...</p>
      ) : place.isError ? (
        <p>
          {place.error instanceof ApiError && place.error.status === 404
            ? "Không tìm thấy quán này."
            : "Không tải được, thử lại sau."}
        </p>
      ) : (
        <PlaceDetail place={place.data} />
      )}
    </div>
  );
}

function PlaceDetail({ place }: { place: Place }) {
  const rows: [string, string][] = [
    ["Món", place.dishes],
    ["Khu vực", place.area],
    ["Giá / người", place.priceBand ? priceBandLabels[place.priceBand] : ""],
    ["Ghi chú", place.note],
  ];

  return (
    <article className="space-y-4">
      <div className="space-y-2">
        <div className="flex items-start justify-between gap-3">
          <h1 className="text-2xl font-semibold">{place.name}</h1>
          <Badge variant={place.status === "been_there" ? "secondary" : "outline"}>{statusLabels[place.status]}</Badge>
        </div>
        {place.tags.length > 0 && (
          <div className="flex flex-wrap gap-1">
            {place.tags.map((t) => (
              <Badge key={t.id} variant="secondary">
                {t.name}
              </Badge>
            ))}
          </div>
        )}
      </div>

      <dl className="space-y-3">
        {rows
          .filter(([, value]) => value !== "")
          .map(([label, value]) => (
            <div key={label}>
              <dt className="text-sm text-muted-foreground">{label}</dt>
              <dd className="whitespace-pre-wrap">{value}</dd>
            </div>
          ))}
      </dl>

      {place.mapsUrl && (
        <Button variant="outline" className="h-11 w-full" asChild>
          <a href={place.mapsUrl} target="_blank" rel="noopener noreferrer">
            <MapPin />
            Mở Google Maps
          </a>
        </Button>
      )}

      <div className="space-y-1 border-t pt-3 text-xs text-muted-foreground">
        <p>
          {place.createdBy.displayName} thêm lúc {dateFormat.format(new Date(place.createdAt))}
        </p>
        {place.updatedAt !== place.createdAt && (
          <p>
            {place.updatedBy.displayName} sửa lúc {dateFormat.format(new Date(place.updatedAt))}
          </p>
        )}
      </div>
    </article>
  );
}
