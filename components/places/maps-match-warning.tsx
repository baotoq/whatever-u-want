"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";
import type { MapsMatch } from "@/lib/maps-lookup";
import { placeHref, statusLabels, type Place } from "@/lib/places";

export function MapsMatchWarning({ matches }: { matches: MapsMatch[] }) {
  return (
    <div role="status" className="space-y-2 rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
      <p className="font-medium">Quán này có trong danh sách rồi</p>
      <ul className="space-y-2">
        {matches.map((m) => (
          <MatchRow key={m.id} match={m} />
        ))}
      </ul>
      <p className="text-xs">Vẫn lưu được nếu muốn thêm lần nữa.</p>
    </div>
  );
}

function MatchRow({ match }: { match: MapsMatch }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const restore = useMutation({
    mutationFn: () => api<Place>(`/api/places/${match.id}/restore`, { method: "POST" }),
    onSuccess: async (place) => {
      await queryClient.invalidateQueries({ queryKey: ["places"] });
      toast.success(`Đã khôi phục ${place.name}`);
      router.push(placeHref(place.id));
    },
    onError: () => toast.error("Không khôi phục được, thử lại sau."),
  });

  return (
    <li>
      <span className="font-medium">{match.name}</span>{" "}
      ({match.removedAt ? "vừa xoá" : statusLabels[match.status]})
      {match.blacklist && (
        <p className="text-xs">
          {match.blacklist.by.displayName} chê{match.blacklist.reason ? `: ${match.blacklist.reason}` : ""}
        </p>
      )}
      <div className="mt-1">
        {match.removedAt ? (
          <Button type="button" size="sm" variant="outline" disabled={restore.isPending} onClick={() => restore.mutate()}>
            Khôi phục
          </Button>
        ) : (
          <Button type="button" size="sm" variant="outline" asChild>
            <Link href={placeHref(match.id)}>Mở quán này</Link>
          </Button>
        )}
      </div>
    </li>
  );
}
