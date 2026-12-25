import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { api, ApiError } from "@/lib/api";
import type { Meal } from "@/lib/places";
import { queryKeys } from "@/lib/query-keys";
import { refreshSnapshot } from "@/lib/snapshot";
import { currentDay, whenInText, type Today } from "@/lib/today";

type Action =
  | { do: "lock"; placeId: string; day?: string; meal?: Meal }
  | { do: "choose"; placeId: string; passed?: string[] }
  | { do: "change"; placeId: string }
  | { do: "move"; day: string; meal: Meal }
  | { do: "switch"; pickId: string; placeId: string }
  | { do: "restart" | "reopen" };

const requests = {
  lock: ["POST", "/api/today/lock"],
  choose: ["PUT", "/api/today/place"],
  change: ["POST", "/api/today/change"],
  move: ["PUT", "/api/today/day"],
  switch: ["POST", "/api/today/switch"],
  restart: ["POST", "/api/today/restart"],
  reopen: ["DELETE", "/api/today/lock"],
} as const;

function announce({ pick, suggestion, plan }: Today, placeId: string) {
  if (pick?.place.id === placeId) toast.success(`Chốt ${pick.place.name}!`);
  else if (plan.lockedBy && plan.day && suggestion?.id === placeId)
    toast.success(`Chốt ${suggestion.name}, ${whenInText(plan.day, plan.meal, currentDay())}!`);
}

export function useTodayAction() {
  const queryClient = useQueryClient();

  const refresh = async () => {
    await Promise.all(["places", "place", "picks"].map((key) => queryClient.invalidateQueries({ queryKey: [key] })));
    void refreshSnapshot(true);
  };

  const switchBack = async (pickId: string) => {
    try {
      await api<void>(`/api/picks/${pickId}`, { method: "DELETE" });
    } catch (e) {
      if (!(e instanceof ApiError && e.status === 404)) toast.error("Không đổi lại được, thử lại sau.");
    }
    await refresh();
  };

  return useMutation({
    mutationFn: (action: Action) => {
      const { do: name, ...body } = action;
      const [method, path] = requests[name];
      return api<Today>(path, { method, body: Object.keys(body).length > 0 ? body : undefined });
    },
    onSuccess: (state, action) => {
      queryClient.setQueryData(queryKeys.today, state);
      if (action.do === "lock" || action.do === "choose") announce(state, action.placeId);
      if (action.do === "switch" && state.pick?.place.id === action.placeId) {
        const { id, place } = state.pick;
        toast.success(`Qua ${place.name}!`, {
          duration: 8000,
          action: { label: "Hoàn tác", onClick: () => void switchBack(id) },
        });
      }
      if (state.pick) void refresh();
      else void refreshSnapshot(true);
    },
    onError: (e) => {
      toast.error(
        e instanceof ApiError && (e.status === 404 || e.status === 409)
          ? "Quán này vừa bị chê hoặc xoá, xem quán khác nhé."
          : "Không được rồi, thử lại sau.",
      );
      void queryClient.invalidateQueries({ queryKey: queryKeys.today });
    },
  });
}
