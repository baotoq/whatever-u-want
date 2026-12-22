import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { api, ApiError } from "@/lib/api";
import type { Place, RatingValue } from "@/lib/places";
import { queryKeys } from "@/lib/query-keys";
import { refreshSnapshot } from "@/lib/snapshot";

export function useRating(placeId: string, pickId?: string) {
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
      await refresh(await api<Place>(`${path}/blacklist`, { method: "POST", body: { reason: "Cả hai đều thấy dở" } }));
      toast.success(`Đã chê ${name}`);
    } catch {
      toast.error("Không chê được, thử lại sau.");
    }
  };

  return useMutation({
    mutationFn: (value: RatingValue | null) =>
      value
        ? api<Place>(`${path}/rating`, { method: "PUT", body: { value, ...(pickId ? { pickId } : {}) } })
        : api<Place>(`${path}/rating`, { method: "DELETE" }),
    onSuccess: (place, value) => {
      if (value === "bad" && place.ratings.filter((r) => r.value === "bad").length === 2) {
        toast(`Cả hai đều thấy ${place.name} dở. Chê luôn?`, {
          duration: 8000,
          action: { label: "Chê luôn", onClick: () => void blacklist(place.name) },
        });
      }
      return refresh(place);
    },
    onError: (e) => {
      toast.error(
        e instanceof ApiError && (e.status === 404 || e.status === 409)
          ? "Quán này vừa bị chê hoặc xoá."
          : "Không chấm được, thử lại sau.",
      );
      return refresh();
    },
  });
}
