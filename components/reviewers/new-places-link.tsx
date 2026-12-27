"use client";

import { ChevronRight, Sparkles } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { useOnline } from "@/lib/connectivity";
import { useReviewers } from "@/lib/reviewers";

export function NewPlacesLink() {
  const online = useOnline();
  const reviewers = useReviewers(online);
  if (!online) return null;
  const current = reviewers.data?.items.find((r) => r.id === reviewers.data.thisWeek);
  const line = current ? `Xem @${current.handle} vừa đi ăn đâu` : reviewers.data ? "Chọn vài reviewer TikTok để xem" : " ";

  return (
    <Button asChild variant="outline" className="h-auto justify-start gap-3 rounded-3xl px-4 py-3 text-left">
      <Link href="/new-places">
        <Sparkles />
        <span className="min-w-0 flex-1">
          <span className="block text-base">Quán mới tuần này</span>
          <span className="block truncate text-sm font-normal text-muted-foreground">{line}</span>
        </span>
        <ChevronRight className="text-muted-foreground" />
      </Link>
    </Button>
  );
}
