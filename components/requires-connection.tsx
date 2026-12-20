"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { useOnline } from "@/lib/connectivity";

export function RequiresConnection({ title, children }: { title: string; children: ReactNode }) {
  const online = useOnline();
  if (online) return children;
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <Button variant="ghost" size="icon" asChild>
          <Link href="/" aria-label="Quay lại">
            <ArrowLeft />
          </Link>
        </Button>
        <h1 className="text-xl font-semibold">{title}</h1>
      </div>
      <div className="flex flex-col items-center gap-2 py-8 text-center">
        <p className="text-4xl">📵</p>
        <p className="font-medium">Cần có mạng để mở mục này</p>
      </div>
    </div>
  );
}
