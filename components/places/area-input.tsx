"use client";

import { useQuery } from "@tanstack/react-query";
import { useState, type KeyboardEvent } from "react";
import { Input } from "@/components/ui/input";
import { api } from "@/lib/api";
import { useT } from "@/lib/i18n";
import { limits } from "@/lib/places";
import { queryKeys } from "@/lib/query-keys";
import { fold } from "@/lib/text";
import { useDebouncedValue } from "@/lib/use-debounced-value";

type AreaInputProps = {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  onBlur?: () => void;
  onKeyDown?: (e: KeyboardEvent<HTMLInputElement>) => void;
  invalid?: boolean;
};

export function AreaInput({ id, value, onChange, onBlur, onKeyDown, invalid }: AreaInputProps) {
  const t = useT();
  const [focused, setFocused] = useState(false);
  const prefix = useDebouncedValue(fold(value), 250);
  const areas = useQuery({
    queryKey: queryKeys.areas(prefix),
    queryFn: () => api<{ items: string[] }>(`/api/areas?q=${encodeURIComponent(prefix)}`),
    enabled: focused,
    select: (data) => data.items.filter((a) => fold(a) !== fold(value)),
  });
  const suggestions = focused ? (areas.data ?? []) : [];

  return (
    <div className="relative">
      <Input
        id={id}
        value={value}
        maxLength={limits.area}
        autoComplete="off"
        placeholder={t.form.areaExample}
        className="h-11 text-base"
        aria-invalid={invalid}
        onFocus={() => setFocused(true)}
        onBlur={() => {
          setFocused(false);
          onBlur?.();
        }}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={onKeyDown}
      />
      {suggestions.length > 0 && (
        <ul className="absolute z-10 mt-1 max-h-48 w-full overflow-auto rounded-3xl bg-popover p-1.5 shadow-lg ring-1 ring-foreground/5">
          {suggestions.map((area) => (
            <li key={area}>
              <button
                type="button"
                className="w-full rounded-2xl px-3 py-2.5 text-left text-base hover:bg-muted"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  onChange(area);
                  setFocused(false);
                }}
              >
                {area}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
