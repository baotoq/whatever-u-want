"use client";

import { useQuery } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import { useEffect, useRef, useState, type KeyboardEvent, type MouseEvent } from "react";
import { toast } from "sonner";
import { Chip, RemovableChip } from "@/components/ui/chip";
import { Input } from "@/components/ui/input";
import { api } from "@/lib/api";
import { useT } from "@/lib/i18n";
import { withKind, type Kind } from "@/lib/kinds";
import { limits, type TagWithCount } from "@/lib/places";
import { queryKeys } from "@/lib/query-keys";
import { collapseSpaces, fold } from "@/lib/text";

type TagPickerProps = {
  kind: Kind;
  id?: string;
  value: string[];
  onChange: (tags: string[]) => void;
  onBlur?: () => void;
};

const removedToast = "tag-removed";

export function TagPicker({ kind, id, value, onChange, onBlur }: TagPickerProps) {
  const t = useT();
  const [draft, setDraft] = useState("");
  const [removed, setRemoved] = useState<string[]>([]);
  const input = useRef<HTMLInputElement>(null);
  const latest = useRef({ value, onChange });
  useEffect(() => {
    latest.current = { value, onChange };
  });
  useEffect(() => () => void toast.dismiss(removedToast), []);
  const tags = useQuery({
    queryKey: queryKeys.tagsOf(kind),
    queryFn: () => api<{ items: TagWithCount[] }>(withKind("/api/tags", kind)),
    select: (data) => data.items,
  });

  const selectedKeys = new Set(value.map(fold));
  const draftKey = fold(draft);
  // Tags just taken off come first, also one typed here that was never saved and so is not in the list.
  const removedKeys = new Set(removed.map(fold));
  const known = [...removed, ...(tags.data ?? []).map((t) => t.name).filter((name) => !removedKeys.has(fold(name)))];
  const suggestions = known.filter(
    (name) => !selectedKeys.has(fold(name)) && (draftKey === "" || fold(name).includes(draftKey)),
  );
  const exactMatch = known.some((name) => fold(name) === draftKey);

  const add = (name: string) => {
    const clean = collapseSpaces(name);
    if (clean === "" || selectedKeys.has(fold(clean))) {
      setDraft("");
      return;
    }
    onChange([...value, known.find((name) => fold(name) === fold(clean)) ?? clean]);
    setDraft("");
  };

  const remove = (name: string) => {
    const index = value.indexOf(name);
    onChange(value.filter((v) => v !== name));
    setRemoved((names) => [name, ...names.filter((n) => fold(n) !== fold(name))]);
    toast(t.form.tagRemoved(name), {
      id: removedToast,
      duration: 8000,
      action: {
        label: t.common.undo,
        onClick: () => {
          const now = latest.current;
          if (now.value.some((v) => fold(v) === fold(name))) return;
          now.onChange(now.value.toSpliced(index, 0, name));
        },
      },
    });
  };

  // The tapped chip leaves its row. With a keyboard (detail 0) the focus would be lost with it.
  const keepFocus = (e: MouseEvent) => {
    if (e.detail === 0) input.current?.focus();
  };

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.nativeEvent.isComposing) return;
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      add(draft);
    }
  };

  return (
    <div className="space-y-2">
      {value.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {value.map((name) => (
            <RemovableChip
              key={name}
              removeLabel={t.form.removeTag(name)}
              onRemove={(e) => {
                remove(name);
                keepFocus(e);
              }}
            >
              {name}
            </RemovableChip>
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
        {suggestions.map((name) => (
          <Chip
            key={name}
            onClick={(e) => {
              add(name);
              keepFocus(e);
            }}
          >
            <span className="truncate">{name}</span>
          </Chip>
        ))}
      </div>
    </div>
  );
}
