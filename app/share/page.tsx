"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { savePendingShare } from "@/lib/share";

async function takeFromWorker() {
  if (!("caches" in window)) return null;
  const cache = await caches.open("wuw-share");
  const res = await cache.match("/__share");
  if (!res) return null;
  await cache.delete("/__share");
  return (await res.json()) as { title?: string; text?: string; url?: string; receivedAt?: number };
}

export default function SharePage() {
  const router = useRouter();

  useEffect(() => {
    void (async () => {
      const share = await takeFromWorker().catch(() => null);
      if (share && (share.title || share.text || share.url)) {
        savePendingShare({
          title: share.title ?? "",
          text: share.text ?? "",
          url: share.url ?? "",
          receivedAt: share.receivedAt ?? Date.now(),
        });
        router.replace("/places/new?from=share");
      } else {
        router.replace("/places/new");
      }
    })();
  }, [router]);

  return (
    <main className="flex flex-1 items-center justify-center text-muted-foreground">
      <p>Đang mở...</p>
    </main>
  );
}
