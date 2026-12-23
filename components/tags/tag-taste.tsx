"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";
import { queryKeys } from "@/lib/query-keys";

export type TagTaste = {
  tagId: string;
  verdict: "more" | "less" | null;
  meals: number;
  turnedDown: number;
  ignored: boolean;
};

export function TagTasteLine({ name, taste }: { name: string; taste?: TagTaste }) {
  const queryClient = useQueryClient();
  const ignore = useMutation({
    mutationFn: (ignored: boolean) => api<void>(`/api/tags/${taste?.tagId}/taste`, { method: "PUT", body: { ignored } }),
    onError: () => toast.error("Không đổi được, thử lại sau."),
    onSettled: () => queryClient.invalidateQueries({ queryKey: queryKeys.tagTaste }),
  });

  if (!taste || (!taste.verdict && !taste.ignored)) return null;
  return (
    <div className="mt-1 flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
      {taste.ignored ? (
        <span>Không tính gu</span>
      ) : (
        <>
          <Badge variant={taste.verdict === "more" ? "default" : "outline"}>
            {taste.verdict === "more" ? "Hợp gu" : "Ít hợp gu"}
          </Badge>
          <span>
            chốt {taste.meals} lần, bị đổi {taste.turnedDown} ngày
          </span>
        </>
      )}
      <Button
        variant="link"
        className="h-9 px-1 text-xs"
        aria-label={taste.ignored ? `Tính gu lại cho ${name}` : `Đừng tính gu ${name}`}
        disabled={ignore.isPending}
        onClick={() => ignore.mutate(!taste.ignored)}
      >
        {taste.ignored ? "Tính gu lại" : "Đừng tính gu"}
      </Button>
    </div>
  );
}
