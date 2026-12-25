import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { queryKeys } from "@/lib/query-keys";

export type ShareKey = { createdAt: string; lastUsedAt: string | null };

export const isApple = () => /iPhone|iPad|Macintosh/.test(navigator.userAgent);

export function useShareKey(enabled = true) {
  return useQuery({
    queryKey: queryKeys.shareKey,
    queryFn: () => api<{ key: ShareKey | null }>("/api/share-key"),
    select: (data) => data.key,
    staleTime: 0,
    enabled,
  });
}

export async function copyWhenReady(text: Promise<string>) {
  if (typeof ClipboardItem === "undefined") return navigator.clipboard.writeText(await text);
  const blob = text.then((t) => new Blob([t], { type: "text/plain" }));
  return navigator.clipboard.write([new ClipboardItem({ "text/plain": blob })]);
}
