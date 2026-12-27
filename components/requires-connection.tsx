"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { useOnline } from "@/lib/connectivity";
import { useT } from "@/lib/i18n";

export function RequiresConnection({ title, children }: { title: string; children: ReactNode }) {
  const t = useT();
  const online = useOnline();
  if (online) return children;
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <Button variant="ghost" size="icon" asChild>
          <Link href="/" aria-label={t.common.back}>
            <ArrowLeft />
          </Link>
        </Button>
        <h1 className="text-xl font-semibold">{title}</h1>
      </div>
      <div className="flex flex-col items-center gap-2 py-8 text-center">
        <p className="text-4xl">📵</p>
        <p className="font-medium">{t.offline.pageNeedsConnection}</p>
      </div>
    </div>
  );
}
