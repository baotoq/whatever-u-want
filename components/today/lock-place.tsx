import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Check } from "lucide-react";
import { toast } from "sonner";
import { LockButtons } from "@/components/today/lock-buttons";
import { Button } from "@/components/ui/button";
import { api, ApiError } from "@/lib/api";
import { useCanWrite } from "@/lib/connectivity";
import { useT } from "@/lib/i18n";
import { useTodayPick } from "@/lib/offline-data";
import type { Pick, Place } from "@/lib/places";
import { queryKeys } from "@/lib/query-keys";
import { refreshSnapshot } from "@/lib/snapshot";

export function LockPlace({ place }: { place: Place }) {
  const t = useT();
  const queryClient = useQueryClient();
  const write = useCanWrite();
  const todayPick = useTodayPick();
  const lock = useMutation({
    mutationFn: () => api<Pick>("/api/picks", { method: "POST", body: { placeId: place.id } }),
    onSuccess: (pick) => {
      queryClient.setQueryData(queryKeys.todayPick, { pick });
      queryClient.setQueryData(queryKeys.place(place.id), pick.place);
      toast.success(t.picker.lockedIn(pick.place.name));
      void refreshSnapshot(true);
      return Promise.all(
        [queryKeys.today, ["places"], ["picks"]].map((queryKey) => queryClient.invalidateQueries({ queryKey })),
      );
    },
    onError: (e) => {
      const gone = e instanceof ApiError && (e.status === 404 || e.status === 409);
      toast.error(gone ? t.picker.gone : t.picker.lockFailed);
      return queryClient.invalidateQueries({ queryKey: queryKeys.place(place.id) });
    },
  });

  if (todayPick.data?.place.id === place.id) {
    return (
      <Button className="h-12 w-full text-base" disabled>
        <Check />
        {t.picker.lockedToday}
      </Button>
    );
  }
  return <LockButtons place={place} disabled={lock.isPending || write.disabled} onLockToday={() => lock.mutate()} />;
}
