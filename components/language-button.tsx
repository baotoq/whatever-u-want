"use client";

import { Languages } from "lucide-react";
import { Button } from "@/components/ui/button";
import { setLocale, useLocale } from "@/lib/i18n";

const other = {
  vi: { locale: "en", short: "EN", label: "Switch to English" },
  en: { locale: "vi", short: "VI", label: "Chuyển sang tiếng Việt" },
} as const;

export function LanguageButton({ className }: { className?: string }) {
  const locale = useLocale();
  const next = other[locale];

  return (
    <Button
      variant="outline"
      className={className}
      lang={next.locale}
      aria-label={next.label}
      onClick={() => setLocale(next.locale)}
    >
      <Languages />
      {next.short}
    </Button>
  );
}
