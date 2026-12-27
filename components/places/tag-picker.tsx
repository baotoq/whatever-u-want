"use client";

import { useQuery } from "@tanstack/react-query";
import { Plus, X } from "lucide-react";
import { useState, type KeyboardEvent } from "react";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { api } from "@/lib/api";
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
            <Badge key={name} variant="selected" className="h-7 gap-1 pr-1 text-sm">
              {name}
              <button
                type="button"
                aria-label={`Bỏ tag ${name}`}
                className="rounded-full p-0.5 hover:bg-secondary-foreground/12"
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
        placeholder="Gõ để tìm hoặc tạo tag mới"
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
              Tạo &ldquo;{collapseSpaces(draft)}&rdquo;
            </Badge>
          </button>
        )}
        {suggestions.map((t) => (
          <button key={t.id} type="button" onClick={() => add(t.name)}>
            <Badge variant="outline" className="h-7 text-sm">
              {t.name}
            </Badge>
          </button>
        ))}
      </div>
    </div>
  );
}
