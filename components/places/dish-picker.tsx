"use client";

import { LayoutGrid, Plus } from "lucide-react";
import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type MouseEvent } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Chip, RemovableChip } from "@/components/ui/chip";
import { Input } from "@/components/ui/input";
import { Sheet, SheetClose, SheetContent, SheetFooter, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { countDishes, groupDishes, hasDish, joinDishes, knownDish, rankDishes, splitDishes } from "@/lib/dishes";
import { useT } from "@/lib/i18n";
import { useSnapshot } from "@/lib/snapshot";
import { collapseSpaces, fold } from "@/lib/text";

type DishPickerProps = {
  id: string;
  value: string;
  onChange: (value: string) => void;
  onBlur?: () => void;
  invalid?: boolean;
  placeName: string;
  tags: string[];
};

const offered = 16;
const removedToast = "dish-removed";

export function DishPicker({ id, value, onChange, onBlur, invalid, placeName, tags }: DishPickerProps) {
  const t = useT();
  const input = useRef<HTMLInputElement>(null);
  const places = useSnapshot()?.places;
  const [removed, setRemoved] = useState<string[]>([]);

  // Text not yet made a chip is already part of the value, so saving, drafts and the leave question count it.
  // It is only text while the value is still the one made from it: a value from elsewhere is all chips.
  const [typed, setTyped] = useState({ text: "", chosen: [] as string[], value: "" });
  const typing = typed.text !== "" && typed.value === value;
  const text = typing ? typed.text : "";
  const chosen = typing ? typed.chosen : splitDishes(value);

  const counts = useMemo(() => countDishes(places ?? []), [places]);
  const ranked = useMemo(() => rankDishes({ name: placeName, tags }, counts), [placeName, tags, counts]);
  const known = [...removed, ...ranked.filter((name) => !hasDish(removed, name))];
  const key = fold(text);
  const matching = known.filter((name) => !hasDish(chosen, name) && fold(name).includes(key));
  const suggestions = key === "" ? matching.slice(0, Math.max(offered, removed.length)) : matching;
  const isNew = key !== "" && !hasDish([...known, ...chosen], knownDish(text, known));

  const update = (names: string[], nextText = "") => {
    const next = joinDishes(splitDishes(joinDishes([...names, knownDish(nextText, known)])));
    setTyped({ text: nextText, chosen: names, value: next });
    onChange(next);
  };

  const add = (name: string) => {
    const dish = knownDish(name, known);
    update(dish === "" || hasDish(chosen, dish) ? chosen : [...chosen, dish]);
  };

  const latest = useRef({ chosen, text, update });
  useEffect(() => {
    latest.current = { chosen, text, update };
  });
  useEffect(() => () => void toast.dismiss(removedToast), []);

  const offerAgain = (name: string) => setRemoved((names) => [name, ...names.filter((n) => n !== name)]);

  const toggle = (name: string) => {
    if (!hasDish(chosen, name)) return update([...chosen, name], text);
    update(chosen.filter((n) => !hasDish([name], n)), text);
    offerAgain(name);
  };

  const remove = (name: string) => {
    const index = chosen.indexOf(name);
    update(chosen.filter((n) => n !== name), text);
    offerAgain(name);
    toast(t.form.dishRemoved(name), {
      id: removedToast,
      duration: 8000,
      action: {
        label: t.common.undo,
        onClick: () => {
          const now = latest.current;
          if (!hasDish(now.chosen, name)) now.update(now.chosen.toSpliced(index, 0, name), now.text);
        },
      },
    });
  };

  // The tapped chip leaves its row. With a keyboard (detail 0) the focus would be lost with it.
  const keepFocus = (e: MouseEvent) => {
    if (e.detail === 0) input.current?.focus();
  };

  const onType = (next: string) => {
    const parts = next.split(",");
    const last = parts.pop()!;
    update(splitDishes(joinDishes([...chosen, ...parts.map((part) => knownDish(part, known))])), last.trimStart());
  };

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key !== "Enter" || e.nativeEvent.isComposing) return;
    e.preventDefault();
    add(text);
  };

  return (
    <div className="space-y-2">
      {chosen.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {chosen.map((name) => (
            <RemovableChip
              key={name}
              removeLabel={t.form.removeDish(name)}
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
        value={text}
        autoComplete="off"
        placeholder={t.form.dishPlaceholder}
        className="h-11 text-base"
        aria-invalid={invalid}
        onChange={(e) => onType(e.target.value)}
        onKeyDown={onKeyDown}
        onBlur={onBlur}
      />
      <div className="flex flex-wrap gap-1.5">
        {isNew && (
          <Chip
            className="border-dashed"
            onClick={(e) => {
              add(text);
              keepFocus(e);
            }}
          >
            <Plus aria-hidden />
            <span className="truncate">{t.form.addDish(collapseSpaces(text))}</span>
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
      <Sheet>
        <SheetTrigger asChild>
          <Button type="button" variant="outline" className="h-11 w-full">
            <LayoutGrid aria-hidden />
            {t.form.allDishes}
          </Button>
        </SheetTrigger>
        <SheetContent side="bottom" className="max-h-[85dvh] rounded-t-4xl" aria-describedby={undefined}>
          <SheetHeader>
            <SheetTitle>{t.form.pickDishes}</SheetTitle>
          </SheetHeader>
          <div className="space-y-5 overflow-y-auto px-6">
            {groupDishes([...counts.keys(), ...removed, ...chosen]).map(({ kind, names }) => (
              <div key={kind} role="group" aria-label={t.form.dishKinds[kind]} className="space-y-2">
                <p className="text-sm font-medium">{t.form.dishKinds[kind]}</p>
                <div className="flex flex-wrap gap-1.5">
                  {names.map((name) => {
                    const selected = hasDish(chosen, name);
                    return (
                      <Chip
                        key={name}
                        selected={selected}
                        aria-pressed={selected}
                        onClick={() => toggle(name)}
                      >
                        <span className="truncate">{name}</span>
                      </Chip>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
          <SheetFooter>
            <SheetClose asChild>
              <Button type="button" className="h-11">
                {t.form.dishesDone(chosen.length)}
              </Button>
            </SheetClose>
          </SheetFooter>
        </SheetContent>
      </Sheet>
    </div>
  );
}
