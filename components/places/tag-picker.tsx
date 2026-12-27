"use client";

import { useQuery } from "@tanstack/react-query";
import { Plus, X } from "lucide-react";
import { useState, type KeyboardEvent } from "react";
import { Badge } from "@/components/ui/badge";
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
            <Badge key={name} className="h-7 gap-1 pr-1 text-sm">
              {name}
              <button
                type="button"
                aria-label={t.form.removeTag(name)}
                className="rounded-full p-0.5 hover:bg-primary-foreground/20"
                onClick={() => remove(name)}
              >
                <X />
              </button>
            </Badge>
          ))}
        </div>
      )}
      <Input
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
          <button type="button" onClick={() => add(draft)}>
            <Badge variant="outline" className="h-7 gap-1 text-sm">
              <Plus />
              {t.form.createTag(collapseSpaces(draft))}
            </Badge>
          </button>
        )}
        {suggestions.map((t) => (
          <button key={t.id} type="button" onClick={() => add(t.name)}>
            <Badge variant="secondary" className="h-7 text-sm">
              {t.name}
            </Badge>
          </button>
        ))}
      </div>
    </div>
  );
}
