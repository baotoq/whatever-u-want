"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Ban, MapPin, Pencil, RotateCcw, Trash2 } from "lucide-react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { api, ApiError } from "@/lib/api";
import { priceBandLabels, statusLabels, type Place } from "@/lib/places";
import { queryKeys } from "@/lib/query-keys";
import { cn } from "@/lib/utils";

const dateFormat = new Intl.DateTimeFormat("vi-VN", { dateStyle: "medium", timeStyle: "short" });
const maxReasonLength = 500;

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

function usePlaceAction(place: Place) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (fn: () => Promise<Place | undefined>) => fn(),
    onSuccess: (updated) => {
      if (updated) {
        queryClient.setQueryData(queryKeys.place(place.id), updated);
      } else {
        void queryClient.invalidateQueries({ queryKey: queryKeys.place(place.id) });
      }
      return queryClient.invalidateQueries({ queryKey: ["places"] });
    },
    onError: (e) => {
      const message =
        e instanceof ApiError && e.status === 409
          ? "Quán vừa được đổi ở chỗ khác, tải lại rồi thử nhé."
          : e instanceof ApiError && e.status === 404
            ? "Quán này không còn nữa."
            : "Có lỗi xảy ra, thử lại sau.";
      toast.error(message);
      return queryClient.invalidateQueries({ queryKey: queryKeys.place(place.id) });
    },
  });
}

function PlaceDetail({ place }: { place: Place }) {
  const action = usePlaceAction(place);
  const path = `/api/places/${place.id}`;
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
          <Badge variant={place.status === "blacklisted" ? "destructive" : place.status === "been_there" ? "secondary" : "outline"}>
            {statusLabels[place.status]}
          </Badge>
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

      {place.removedAt ? (
        <div className="space-y-3 rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
          <p>Quán này đã bị xoá lúc {dateFormat.format(new Date(place.removedAt))}. Khôi phục được trong 30 ngày.</p>
          <Button
            variant="outline"
            className="h-10"
            disabled={action.isPending}
            onClick={() =>
              action.mutate(() => api<Place>(`${path}/restore`, { method: "POST" }), {
                onSuccess: () => toast.success("Đã khôi phục"),
              })
            }
          >
            <RotateCcw />
            Khôi phục
          </Button>
        </div>
      ) : place.blacklist ? (
        <div className="space-y-3 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm">
          <p>
            <span className="font-medium">{place.blacklist.by.displayName}</span> chê lúc{" "}
            {dateFormat.format(new Date(place.blacklist.at))}
          </p>
          {place.blacklist.reason && <p className="whitespace-pre-wrap">&ldquo;{place.blacklist.reason}&rdquo;</p>}
          <Button
            variant="outline"
            className="h-10"
            disabled={action.isPending}
            onClick={() =>
              action.mutate(() => api<Place>(`${path}/blacklist`, { method: "DELETE" }), {
                onSuccess: (p) => toast.success(`Bỏ chê, về lại "${p ? statusLabels[p.status] : ""}"`),
              })
            }
          >
            <RotateCcw />
            Bỏ chê
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-1 rounded-lg bg-muted p-1" role="group" aria-label="Trạng thái">
          {(["want_to_try", "been_there"] as const).map((s) => (
            <button
              key={s}
              type="button"
              aria-pressed={place.status === s}
              disabled={action.isPending}
              className={cn(
                "h-10 rounded-md text-sm font-medium transition-colors",
                place.status === s ? "bg-background shadow-sm" : "text-muted-foreground",
              )}
              onClick={() => {
                if (place.status !== s) {
                  action.mutate(() => api<Place>(`${path}/status`, { method: "PUT", body: { status: s } }));
                }
              }}
            >
              {statusLabels[s]}
            </button>
          ))}
        </div>
      )}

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

      {!place.removedAt && (
        <div className="grid grid-cols-3 gap-2">
          <Button variant="outline" className="h-11" asChild>
            <Link href={`/places/${place.id}/edit`}>
              <Pencil />
              Sửa
            </Link>
          </Button>
          {place.status !== "blacklisted" ? <BlacklistDialog place={place} /> : <span />}
          <RemoveDialog place={place} />
        </div>
      )}

      <div className="space-y-1 border-t pt-3 text-xs text-muted-foreground">
        <p>
          {place.createdBy.displayName} thêm lúc {dateFormat.format(new Date(place.createdAt))}
        </p>
        {place.updatedAt !== place.createdAt && (
          <p>
            {place.updatedBy.displayName} cập nhật lúc {dateFormat.format(new Date(place.updatedAt))}
          </p>
        )}
      </div>
    </article>
  );
}

function BlacklistDialog({ place }: { place: Place }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const action = usePlaceAction(place);

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (next) setReason("");
        setOpen(next);
      }}
    >
      <Button variant="destructive" className="h-11" onClick={() => setOpen(true)}>
        <Ban />
        Chê
      </Button>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Chê {place.name}?</DialogTitle>
          <DialogDescription>Quán sẽ bị ẩn khỏi danh sách. Bỏ chê lúc nào cũng được.</DialogDescription>
        </DialogHeader>
        <div className="space-y-2">
          <Label htmlFor="blacklist-reason">Lý do (không bắt buộc)</Label>
          <Textarea
            id="blacklist-reason"
            rows={3}
            maxLength={maxReasonLength}
            className="text-base"
            placeholder="vd: nước dùng nhạt"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />
          <p className="text-right text-xs text-muted-foreground">
            {reason.length}/{maxReasonLength}
          </p>
        </div>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline" className="h-11">
              Thôi
            </Button>
          </DialogClose>
          <Button
            variant="destructive"
            className="h-11"
            disabled={action.isPending}
            onClick={() =>
              action.mutate(
                () => api<Place>(`/api/places/${place.id}/blacklist`, { method: "POST", body: { reason } }),
                { onSuccess: () => setOpen(false) },
              )
            }
          >
            Chê luôn
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function RemoveDialog({ place }: { place: Place }) {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const action = usePlaceAction(place);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <Button variant="outline" className="h-11" onClick={() => setOpen(true)}>
        <Trash2 />
        Xoá
      </Button>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Xoá {place.name}?</DialogTitle>
          <DialogDescription>Khôi phục được trong mục &ldquo;Mới xoá&rdquo; trong 30 ngày.</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline" className="h-11">
              Thôi
            </Button>
          </DialogClose>
          <Button
            variant="destructive"
            className="h-11"
            disabled={action.isPending}
            onClick={() =>
              action.mutate(
                async () => {
                  await api(`/api/places/${place.id}`, { method: "DELETE" });
                  return undefined;
                },
                {
                  onSuccess: () => {
                    toast.success(`Đã xoá ${place.name}`);
                    router.replace("/");
                  },
                },
              )
            }
          >
            Xoá
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
