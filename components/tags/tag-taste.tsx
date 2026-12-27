"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";
import { useT } from "@/lib/i18n";
import { queryKeys } from "@/lib/query-keys";

export type TagTaste = {
  tagId: string;
  verdict: "more" | "less" | null;
  meals: number;
  turnedDown: number;
  ignored: boolean;
};

export function TagTasteLine({ name, taste }: { name: string; taste?: TagTaste }) {
  const t = useT();
  const queryClient = useQueryClient();
  const ignore = useMutation({
    mutationFn: (ignored: boolean) => api<void>(`/api/tags/${taste?.tagId}/taste`, { method: "PUT", body: { ignored } }),
    onError: () => toast.error(t.tags.tasteFailed),
    onSettled: () => queryClient.invalidateQueries({ queryKey: queryKeys.tagTaste }),
  });

  if (!taste || (!taste.verdict && !taste.ignored)) return null;
  return (
    <div className="mt-1 flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
      {taste.ignored ? (
        <span>{t.tags.tasteIgnored}</span>
      ) : (
        <>
          <Badge variant={taste.verdict === "more" ? "default" : "outline"}>
            {taste.verdict === "more" ? t.tags.tasteMore : t.tags.tasteLess}
          </Badge>
          <span>
            {t.tags.tasteCounts(taste.meals, taste.turnedDown)}
          </span>
        </>
      )}
      <Button
        variant="link"
        className="h-9 px-1 text-xs"
        aria-label={taste.ignored ? t.tags.countTasteFor(name) : t.tags.ignoreTasteFor(name)}
        disabled={ignore.isPending}
        onClick={() => ignore.mutate(!taste.ignored)}
      >
        {taste.ignored ? t.tags.countTaste : t.tags.ignoreTaste}
      </Button>
    </div>
  );
}
