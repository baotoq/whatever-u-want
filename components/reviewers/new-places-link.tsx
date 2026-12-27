"use client";

import { ChevronRight, Sparkles } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { useOnline } from "@/lib/connectivity";
import { useT } from "@/lib/i18n";
import { useReviewers } from "@/lib/reviewers";

export function NewPlacesLink() {
  const t = useT();
  const online = useOnline();
  const reviewers = useReviewers(online);
  if (!online) return null;
  const current = reviewers.data?.items.find((r) => r.id === reviewers.data.thisWeek);
  const line = current ? t.reviewers.watch(current.handle) : reviewers.data ? t.reviewers.chooseSome : " ";

  return (
    <Button asChild variant="outline" className="h-auto justify-start gap-3 rounded-3xl px-4 py-3 text-left">
      <Link href="/new-places">
        <Sparkles />
        <span className="min-w-0 flex-1">
          <span className="block text-base">{t.reviewers.title}</span>
          <span className="block truncate text-sm font-normal text-muted-foreground">{line}</span>
        </span>
        <ChevronRight className="text-muted-foreground" />
      </Link>
    </Button>
  );
}
