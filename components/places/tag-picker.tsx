"use client";

import { useQuery } from "@tanstack/react-query";
import { Plus, X } from "lucide-react";
import { useRef, useState, type KeyboardEvent, type MouseEvent } from "react";
import { Chip } from "@/components/ui/chip";
import { Input } from "@/components/ui/input";
import { api } from "@/lib/api";
import { useT } from "@/lib/i18n";
import { limits, type TagWithCount } from "@/lib/places";
import { queryKeys } from "@/lib/query-keys";
import { collapseSpaces, fold } from "@/lib/text";

type TagPickerProps = {
  id?: string;
  value: string[];
  onChange: (tags: string[]) => void;
  onBlur?: () => void;
};

export function TagPicker({ id, value, onChange, onBlur }: TagPickerProps) {
  const t = useT();
  const [draft, setDraft] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const tags = useQuery({
    queryKey: queryKeys.tags,
    queryFn: () => api<{ items: TagWithCount[] }>("/api/tags"),
    select: (data) => data.items,
  });

  const selectedKeys = new Set(value.map(fold));
  const draftKey = fold(draft);
  const suggestions = (tags.data ?? []).filter(
    (t) => !selectedKeys.has(fold(t.name)) && (draftKey === "" || fold(t.name).includes(draftKey)),
  );
  const exactMatch = (tags.data ?? []).some((t) => fold(t.name) === draftKey);

  const add = (name: string) => {
    const clean = collapseSpaces(name);
    if (clean === "" || selectedKeys.has(fold(clean))) {
      setDraft("");
      return;
    }
    const existing = tags.data?.find((t) => fold(t.name) === fold(clean));
    onChange([...value, existing?.name ?? clean]);
    setDraft("");
  };

  const remove = (name: string) => onChange(value.filter((v) => v !== name));

  // The tapped chip leaves its row. With a keyboard (detail 0) the focus would be lost with it.
  const keepFocus = (e: MouseEvent) => {
    if (e.detail === 0) input.current?.focus();
  };

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.nativeEvent.isComposing) return;
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      add(draft);
    } else if (e.key === "Backspace" && draft === "" && value.length > 0) {
      remove(value[value.length - 1]);
    }
  };

  return (
    <div className="space-y-2">
      {value.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {value.map((name) => (
            <Chip
              key={name}
              selected
              aria-label={t.form.removeTag(name)}
              onClick={(e) => {
                remove(name);
                keepFocus(e);
              }}
            >
              <span className="truncate">{name}</span>
              <X aria-hidden />
            </Chip>
          ))}
        </div>
      )}
      <Input
        ref={input}
        id={id}
        value={draft}
        maxLength={limits.tag}
        placeholder={t.form.tagPlaceholder}
        className="h-11 text-base"
        onChange={(e) => setDraft(e.target.value.replace(",", ""))}
        onKeyDown={onKeyDown}
        onBlur={onBlur}
      />
      <div className="flex flex-wrap gap-1.5">
        {draftKey !== "" && !exactMatch && (
          <Chip
            className="border-dashed"
            onClick={(e) => {
              add(draft);
              keepFocus(e);
            }}
          >
            <Plus aria-hidden />
            <span className="truncate">{t.form.createTag(collapseSpaces(draft))}</span>
          </Chip>
        )}
        {suggestions.map((t) => (
          <Chip
            key={t.id}
            onClick={(e) => {
              add(t.name);
              keepFocus(e);
            }}
          >
            <span className="truncate">{t.name}</span>
          </Chip>
        ))}
      </div>
    </div>
  );
}
