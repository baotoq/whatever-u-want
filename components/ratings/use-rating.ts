import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { api, ApiError } from "@/lib/api";
import { useT } from "@/lib/i18n";
import type { Place, RatingValue } from "@/lib/places";
import { queryKeys } from "@/lib/query-keys";
import { refreshSnapshot } from "@/lib/snapshot";

export function useRating(placeId: string, pickId?: string) {
  const t = useT();
  const queryClient = useQueryClient();
  const path = `/api/places/${placeId}`;

  const refresh = async (place?: Place) => {
    if (place) queryClient.setQueryData(queryKeys.place(placeId), place);
    else void queryClient.invalidateQueries({ queryKey: queryKeys.place(placeId) });
    await queryClient.invalidateQueries({ queryKey: ["places"] });
    void refreshSnapshot(true);
  };

  const blacklist = async (name: string) => {
    try {
      await refresh(await api<Place>(`${path}/blacklist`, { method: "POST", body: { reason: t.rating.bothBadReason } }));
      toast.success(t.place.blacklisted(name));
    } catch {
      toast.error(t.place.blacklistFailed);
    }
  };

  return useMutation({
    mutationFn: (value: RatingValue | null) =>
      value
        ? api<Place>(`${path}/rating`, { method: "PUT", body: { value, ...(pickId ? { pickId } : {}) } })
        : api<Place>(`${path}/rating`, { method: "DELETE" }),
    onSuccess: (place, value) => {
      if (value === "bad" && place.ratings.filter((r) => r.value === "bad").length === 2) {
        toast(t.rating.bothBad(place.name), {
          duration: 8000,
          action: { label: t.place.blacklistConfirm, onClick: () => void blacklist(place.name) },
        });
      }
      return refresh(place);
    },
    onError: (e) => {
      toast.error(
        e instanceof ApiError && (e.status === 404 || e.status === 409)
          ? t.rating.gone
          : t.rating.failed,
      );
      return refresh();
    },
  });
}
