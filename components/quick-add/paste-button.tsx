"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ClipboardPaste } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import { PlaceMatchWarning } from "@/components/places/place-match-warning";
import { PlacePicture } from "@/components/places/place-picture";
import { ShareHint } from "@/components/share/share-hint";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { api } from "@/lib/api";
import { useCanWrite } from "@/lib/connectivity";
import { useT } from "@/lib/i18n";
import { lookupFailure, type LinkMatch } from "@/lib/maps-lookup";
import { limits, type Place } from "@/lib/places";
import { queryKeys } from "@/lib/query-keys";
import { hasUsableLink, quickAdd, readClipboard } from "@/lib/quick-add";
import { refreshSnapshot } from "@/lib/snapshot";

type Step =
  | { kind: "closed" }
  | { kind: "asking" }
  | { kind: "saving" }
  | { kind: "saved"; place: Place; guessedName: boolean }
  | { kind: "existing"; matches: LinkMatch[]; text: string }
  | { kind: "failed"; message: string; text: string };

export function PasteButton() {
  const t = useT();
  const [step, setStep] = useState<Step>({ kind: "closed" });
  const [typed, setTyped] = useState("");
  const queryClient = useQueryClient();
  const write = useCanWrite();

  const refresh = async () => {
    await queryClient.invalidateQueries({ queryKey: ["places"] });
    await queryClient.invalidateQueries({ queryKey: queryKeys.tags });
    void refreshSnapshot(true);
  };

  const add = useMutation({
    mutationFn: ({ text, force }: { text: string; force?: boolean }) => quickAdd(text, force),
    onMutate: () => setStep({ kind: "saving" }),
    onSuccess: (res, { text }) => {
      if (res.place) {
        setStep({ kind: "saved", place: res.place, guessedName: res.guessedName });
        void refresh();
      } else if (res.matches.length > 0) {
        setStep({ kind: "existing", matches: res.matches, text });
      } else {
        setStep({ kind: "failed", message: t.quickAdd.reasons[res.reason ?? "unreachable"], text });
      }
    },
    onError: (e, { text }) => setStep({ kind: "failed", message: lookupFailure(t, e), text }),
  });

  async function paste() {
    const text = await readClipboard();
    if (hasUsableLink(text)) {
      add.mutate({ text });
    } else {
      setTyped("");
      setStep({ kind: "asking" });
    }
  }

  const close = () => setStep({ kind: "closed" });

  return (
    <>
      <Button
        size="lg"
        variant="outline"
        className="h-12 rounded-full bg-background px-5 text-base shadow-lg"
        disabled={write.disabled || add.isPending}
        onClick={() => void paste()}
      >
        <ClipboardPaste />
        {t.quickAdd.button}
      </Button>

      <Dialog open={step.kind !== "closed"} onOpenChange={(open) => !open && step.kind !== "saving" && close()}>
        <DialogContent showCloseButton={step.kind !== "saving"}>
          {step.kind === "asking" && (
            <form
              className="space-y-4"
              onSubmit={(e) => {
                e.preventDefault();
                if (typed.trim()) add.mutate({ text: typed });
              }}
            >
              <DialogHeader>
                <DialogTitle>{t.quickAdd.title}</DialogTitle>
                <DialogDescription>{t.quickAdd.hint}</DialogDescription>
              </DialogHeader>
              <Textarea
                aria-label={t.quickAdd.input}
                autoFocus
                rows={3}
                className="text-base"
                value={typed}
                onChange={(e) => setTyped(e.target.value)}
              />
              <ShareHint />
              <DialogFooter>
                <Button type="submit" className="h-11" disabled={!typed.trim()}>
                  {t.quickAdd.submit}
                </Button>
              </DialogFooter>
            </form>
          )}

          {step.kind === "saving" && (
            <DialogHeader>
              <DialogTitle>{t.link.reading}</DialogTitle>
              <DialogDescription>{t.quickAdd.waiting}</DialogDescription>
            </DialogHeader>
          )}

          {step.kind === "saved" && (
            <Saved key={step.place.id} place={step.place} guessedName={step.guessedName} onDone={close} onChanged={refresh} />
          )}

          {step.kind === "existing" && (
            <>
              <DialogHeader>
                <DialogTitle>{t.quickAdd.exists}</DialogTitle>
                <DialogDescription>{t.quickAdd.existsHint}</DialogDescription>
              </DialogHeader>
              <PlaceMatchWarning title={t.quickAdd.linkSaved} matches={step.matches} />
              <DialogFooter>
                <Button variant="outline" className="h-11" onClick={() => add.mutate({ text: step.text, force: true })}>
                  {t.quickAdd.saveAnyway}
                </Button>
                <Button className="h-11" onClick={close}>
                  {t.common.cancel}
                </Button>
              </DialogFooter>
            </>
          )}

          {step.kind === "failed" && (
            <>
              <DialogHeader>
                <DialogTitle>{t.quickAdd.failed}</DialogTitle>
                <DialogDescription>{step.message}</DialogDescription>
              </DialogHeader>
              <DialogFooter>
                <Button variant="outline" className="h-11" asChild>
                  <Link href="/places/new">{t.quickAdd.addByHand}</Link>
                </Button>
                <Button className="h-11" onClick={() => add.mutate({ text: step.text })}>
                  {t.common.retry}
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}

type SavedProps = { place: Place; guessedName: boolean; onDone: () => void; onChanged: () => Promise<void> };

function Saved({ place, guessedName, onDone, onChanged }: SavedProps) {
  const t = useT();
  const [name, setName] = useState(place.name);
  const path = `/api/places/${place.id}`;

  const finish = useMutation({
    mutationFn: async () => {
      const next = name.trim();
      if (next && next !== place.name) await api<Place>(path, { method: "PATCH", body: { name: next } });
    },
    onSuccess: async () => {
      onDone();
      await onChanged();
    },
    onError: () => toast.error(t.quickAdd.renameFailed),
  });

  const undo = useMutation({
    mutationFn: () => api<void>(path, { method: "DELETE" }),
    onSuccess: async () => {
      onDone();
      toast.success(t.quickAdd.undone);
      await onChanged();
    },
    onError: () => toast.error(t.quickAdd.undoFailed),
  });

  const busy = finish.isPending || undo.isPending;

  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        finish.mutate();
      }}
    >
      <DialogHeader>
        <DialogTitle>{t.quickAdd.saved}</DialogTitle>
        <DialogDescription>
          {guessedName ? t.quickAdd.guessedName : t.quickAdd.looksRight}
        </DialogDescription>
      </DialogHeader>
      <div className="flex gap-3">
        <PlacePicture picture={place.picture} className="h-28 w-20" />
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
          {place.tags.length > 0 && (
            <div className="flex flex-wrap gap-1">
              {place.tags.map((t) => (
                <Badge key={t.id} variant="secondary">
                  {t.name}
                </Badge>
              ))}
            </div>
          )}
        </div>
      </div>
      <ShareHint />
      <DialogFooter>
        <Button type="button" variant="outline" className="h-11" disabled={busy} onClick={() => undo.mutate()}>
          {t.common.undo}
        </Button>
        <Button type="submit" className="h-11" disabled={busy}>
          {t.common.done}
        </Button>
      </DialogFooter>
    </form>
  );
}
