"use client";

import type { ReactNode } from "react";
import { BackButton } from "@/components/back-button";
import { useOnline } from "@/lib/connectivity";
import { useT } from "@/lib/i18n";

export function RequiresConnection({ title, children }: { title: string; children: ReactNode }) {
  const t = useT();
  const online = useOnline();
  if (online) return children;
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <BackButton />
        <h1 className="text-xl font-semibold">{title}</h1>
      </div>
      <div className="flex flex-col items-center gap-2 py-8 text-center">
        <p className="text-4xl">📵</p>
        <p className="font-medium">{t.offline.pageNeedsConnection}</p>
      </div>
    </div>
  );
}
