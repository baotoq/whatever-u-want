"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import Image from "next/image";
import { useState } from "react";
import { toast } from "sonner";
import { ShareHint } from "@/components/share/share-hint";
import { Button } from "@/components/ui/button";
import { Chip } from "@/components/ui/chip";
import { DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { api } from "@/lib/api";
import { cinemaPath, toggleTrait, traits, type Trait } from "@/lib/cinemas";
import { useCanWrite } from "@/lib/connectivity";
import { useT } from "@/lib/i18n";
import { limits } from "@/lib/places";
import { queryKeys } from "@/lib/query-keys";
import { saveCinema, saveDraft, targets, type DraftPlace, type LinkDraft, type Target } from "@/lib/quick-add";
import { refreshSnapshot } from "@/lib/snapshot";

type ReviewDraftProps = { draft: LinkDraft; place: DraftPlace; onClose: () => void };

export function ReviewDraft({ draft, place, onClose }: ReviewDraftProps) {
  const t = useT();
  const queryClient = useQueryClient();
  const write = useCanWrite();
  const [name, setName] = useState(place.name);
  const [target, setTarget] = useState<Target>("food");
  // Kept apart, so that trying another kind of place loses nothing.
  const [foodTags, setFoodTags] = useState(place.tags);
  const [shopTags, setShopTags] = useState<string[]>([]);
  const [chosenTraits, setChosenTraits] = useState<Trait[]>([]);
  const texts = useT(target === "cinema" ? "food" : target).quickAdd;
  const wording = target === "cinema" ? { ...texts, ...t.quickAdd.cinema } : texts;

  const refresh = async () => {
    await queryClient.invalidateQueries({ queryKey: queryKeys.cinemas });
    await queryClient.invalidateQueries({ queryKey: ["places"] });
    await queryClient.invalidateQueries({ queryKey: queryKeys.tags });
    void refreshSnapshot(true);
  };

  const undo = useMutation({
    mutationFn: (path: string) => api<void>(path, { method: "DELETE" }),
    onSuccess: async () => {
      toast.success(wording.undone);
      await refresh();
    },
    onError: () => toast.error(t.quickAdd.undoFailed),
  });

  const save = useMutation({
    mutationFn: async () => {
      const named = { ...place, name: name.trim() };
      if (target === "cinema") {
        const cinema = await saveCinema(named, chosenTraits);
        return { name: cinema.name, path: cinemaPath(cinema.id) };
      }
      const tookOff = target === "food" && place.tags.some((tag) => !foodTags.includes(tag));
      // The dishes and tags found in a link are about food.
      const about = target === "food" ? { tags: foodTags } : { tags: shopTags, dishes: null };
      const saved = await saveDraft({ ...named, ...about, kind: target }, draft.cover, tookOff);
      return { name: saved.name, path: `/api/places/${saved.id}` };
    },
    onSuccess: async (saved) => {
      onClose();
      toast.success(wording.saved(saved.name), {
        duration: 8000,
        action: { label: t.common.undo, onClick: () => undo.mutate(saved.path) },
      });
      await refresh();
    },
    onError: () => toast.error(t.quickAdd.saveFailed),
  });

  const toggled = (tag: string) => (now: string[]) =>
    now.includes(tag) ? now.filter((other) => other !== tag) : [...now, tag];

  // Chips stay where they are when tapped, so a second tap takes the first one back.
  const chips = {
    food: [...place.tags, ...draft.suggestions].map((tag) => ({
      key: tag, label: tag, selected: foodTags.includes(tag), toggle: () => setFoodTags(toggled(tag)),
    })),
    shopping: draft.shopSuggestions.map((tag) => ({
      key: tag, label: tag, selected: shopTags.includes(tag), toggle: () => setShopTags(toggled(tag)),
    })),
    cinema: traits.map((trait) => ({
      key: trait,
      label: t.cinemas.traits[trait],
      selected: chosenTraits.includes(trait),
      toggle: () => setChosenTraits((now) => toggleTrait(now, trait)),
    })),
  }[target];
  const details = [place.area, target === "food" && place.dishes].filter(Boolean).join(" · ");

  return (
    <form
      className="min-w-0 space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (name.trim() && !save.isPending) save.mutate();
      }}
    >
      <DialogHeader>
        <DialogTitle>{wording.review}</DialogTitle>
        <DialogDescription>{draft.guessedName ? wording.guessedName : wording.looksRight}</DialogDescription>
      </DialogHeader>
      <div role="group" aria-label={t.quickAdd.target} className="grid grid-cols-3 gap-1.5">
        {targets.map((option) => (
          <Chip
            key={option}
            className="h-11 justify-center px-2"
            selected={target === option}
            aria-pressed={target === option}
            disabled={save.isPending}
            onClick={() => setTarget(option)}
          >
            {t.quickAdd.targets[option]}
          </Chip>
        ))}
      </div>
      <div className="flex gap-3">
        <Cover address={draft.cover} />
        <div className="min-w-0 flex-1 space-y-2">
          <Label htmlFor="quick-name">{wording.name}</Label>
          <Input
            id="quick-name"
            className="h-11 text-base"
            maxLength={limits.name}
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          {details && <p className="text-sm text-muted-foreground">{details}</p>}
        </div>
      </div>
      {chips.length > 0 && (
        <div role="group" aria-labelledby="quick-kind" className="space-y-2">
          <p id="quick-kind" className="text-sm font-medium">
            {wording.kind}
          </p>
          <div className="flex flex-wrap gap-1.5">
            {chips.map(({ key, label, selected, toggle }) => (
              <Chip key={key} selected={selected} aria-pressed={selected} onClick={toggle}>
                <span className="truncate">{label}</span>
              </Chip>
            ))}
          </div>
        </div>
      )}
      <ShareHint />
      <DialogFooter>
        <Button type="button" variant="outline" className="h-11" disabled={save.isPending} onClick={onClose}>
          {t.common.cancel}
        </Button>
        <Button type="submit" className="h-11" disabled={write.disabled || save.isPending || !name.trim()}>
          {save.isPending ? wording.saving : wording.save}
        </Button>
      </DialogFooter>
    </form>
  );
}

// Straight from TikTok, because the app stores the cover only once the place is saved.
function Cover({ address }: { address: string }) {
  const [broken, setBroken] = useState(false);
  if (!address || broken) return null;
  return (
    <Image
      unoptimized
      src={address}
      alt=""
      width={80}
      height={112}
      referrerPolicy="no-referrer"
      className="h-28 w-20 shrink-0 rounded-2xl bg-muted object-cover"
      onError={() => setBroken(true)}
    />
  );
}
