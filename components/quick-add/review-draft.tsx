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
import { useCanWrite } from "@/lib/connectivity";
import { useT } from "@/lib/i18n";
import { limits } from "@/lib/places";
import { queryKeys } from "@/lib/query-keys";
import { saveDraft, type DraftPlace, type LinkDraft } from "@/lib/quick-add";
import { refreshSnapshot } from "@/lib/snapshot";

type ReviewDraftProps = { draft: LinkDraft; place: DraftPlace; onClose: () => void };

export function ReviewDraft({ draft, place, onClose }: ReviewDraftProps) {
  const t = useT();
  const queryClient = useQueryClient();
  const write = useCanWrite();
  const [name, setName] = useState(place.name);
  const [tags, setTags] = useState(place.tags);
  // Chips stay where they are when tapped, so a second tap takes the first one back.
  const offered = [...place.tags, ...draft.suggestions];

  const refresh = async () => {
    await queryClient.invalidateQueries({ queryKey: ["places"] });
    await queryClient.invalidateQueries({ queryKey: queryKeys.tags });
    void refreshSnapshot(true);
  };

  const undo = useMutation({
    mutationFn: (id: string) => api<void>(`/api/places/${id}`, { method: "DELETE" }),
    onSuccess: async () => {
      toast.success(t.quickAdd.undone);
      await refresh();
    },
    onError: () => toast.error(t.quickAdd.undoFailed),
  });

  const save = useMutation({
    mutationFn: () => {
      const tookOff = place.tags.some((tag) => !tags.includes(tag));
      return saveDraft({ ...place, name: name.trim(), tags }, draft.cover, tookOff);
    },
    onSuccess: async (saved) => {
      onClose();
      toast.success(t.quickAdd.saved(saved.name), {
        duration: 8000,
        action: { label: t.common.undo, onClick: () => undo.mutate(saved.id) },
      });
      await refresh();
    },
    onError: () => toast.error(t.quickAdd.saveFailed),
  });

  const toggle = (tag: string) =>
    setTags((now) => (now.includes(tag) ? now.filter((other) => other !== tag) : [...now, tag]));

  return (
    <form
      className="min-w-0 space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (name.trim() && !save.isPending) save.mutate();
      }}
    >
      <DialogHeader>
        <DialogTitle>{t.quickAdd.review}</DialogTitle>
        <DialogDescription>{draft.guessedName ? t.quickAdd.guessedName : t.quickAdd.looksRight}</DialogDescription>
      </DialogHeader>
      <div className="flex gap-3">
        <Cover address={draft.cover} />
        <div className="min-w-0 flex-1 space-y-2">
          <Label htmlFor="quick-name">{t.form.name}</Label>
          <Input
            id="quick-name"
            className="h-11 text-base"
            maxLength={limits.name}
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          {(place.area || place.dishes) && (
            <p className="text-sm text-muted-foreground">{[place.area, place.dishes].filter(Boolean).join(" · ")}</p>
          )}
        </div>
      </div>
      {offered.length > 0 && (
        <div role="group" aria-labelledby="quick-kind" className="space-y-2">
          <p id="quick-kind" className="text-sm font-medium">
            {t.quickAdd.kind}
          </p>
          <div className="flex flex-wrap gap-1.5">
            {offered.map((tag) => (
              <Chip key={tag} selected={tags.includes(tag)} aria-pressed={tags.includes(tag)} onClick={() => toggle(tag)}>
                <span className="truncate">{tag}</span>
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
          {save.isPending ? t.quickAdd.saving : t.quickAdd.save}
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
