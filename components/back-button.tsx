"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { useGoBack } from "@/lib/go-back";
import { useT } from "@/lib/i18n";

export function BackButton({ href = "/", label }: { href?: string; label?: string }) {
  const t = useT();
  const goBack = useGoBack();
  return (
    <Button variant="ghost" size="icon" asChild>
      <Link
        href={href}
        replace
        aria-label={label ?? t.common.back}
        onNavigate={(e) => {
          e.preventDefault();
          goBack(href);
        }}
      >
        <ArrowLeft />
      </Link>
    </Button>
  );
}
