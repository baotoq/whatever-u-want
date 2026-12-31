"use client";

import { useMutation } from "@tanstack/react-query";
import { ClipboardPaste } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { PlaceMatchWarning } from "@/components/places/place-match-warning";
import { ReviewDraft } from "@/components/quick-add/review-draft";
import { ShareHint } from "@/components/share/share-hint";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { useCanWrite } from "@/lib/connectivity";
import { useT } from "@/lib/i18n";
import { lookupFailure, type LinkMatch } from "@/lib/maps-lookup";
import { hasUsableLink, readClipboard, readLink, type DraftPlace, type LinkDraft } from "@/lib/quick-add";

type Readable = LinkDraft & { place: DraftPlace };

type Step =
  | { kind: "closed" }
  | { kind: "asking" }
  | { kind: "reading" }
  | { kind: "review"; draft: Readable }
  | { kind: "existing"; matches: LinkMatch[]; cinemas: LinkDraft["cinemas"]; draft: Readable | null }
  | { kind: "failed"; message: string; text: string };

export function PasteButton() {
  const t = useT();
  const [step, setStep] = useState<Step>({ kind: "closed" });
  const [typed, setTyped] = useState("");
  const write = useCanWrite();

  const read = useMutation({
    mutationFn: ({ text }: { text: string }) => readLink(text),
    onMutate: () => setStep({ kind: "reading" }),
    onSuccess: (res, { text }) => {
      const draft = res.place ? { ...res, place: res.place } : null;
      if (res.matches.length > 0 || res.cinemas.length > 0) {
        setStep({ kind: "existing", matches: res.matches, cinemas: res.cinemas, draft });
      } else if (draft) {
        setStep({ kind: "review", draft });
      } else {
        setStep({ kind: "failed", message: t.quickAdd.reasons[res.reason ?? "unreachable"], text });
      }
    },
    onError: (e, { text }) => setStep({ kind: "failed", message: lookupFailure(t, e), text }),
  });

  async function paste() {
    const text = await readClipboard();
    if (hasUsableLink(text)) {
      read.mutate({ text });
    } else {
      setTyped("");
      setStep({ kind: "asking" });
    }
  }

  const review = (draft: Readable | null) => draft && setStep({ kind: "review", draft });
  const close = () => setStep({ kind: "closed" });

  return (
    <>
      <Button
        size="lg"
        variant="outline"
        className="h-12 rounded-full bg-background px-5 text-base shadow-lg"
        disabled={write.disabled || read.isPending}
        onClick={() => void paste()}
      >
        <ClipboardPaste />
        {t.quickAdd.button}
      </Button>

      <Dialog open={step.kind !== "closed"} onOpenChange={(open) => !open && step.kind !== "reading" && close()}>
        <DialogContent
          showCloseButton={step.kind !== "reading"}
          className="max-h-[calc(100dvh-2rem)] overflow-y-auto"
          onInteractOutside={(e) => step.kind === "review" && e.preventDefault()}
        >
          {step.kind === "asking" && (
            <form
              className="space-y-4"
              onSubmit={(e) => {
                e.preventDefault();
                if (typed.trim()) read.mutate({ text: typed });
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

          {step.kind === "reading" && (
            <DialogHeader>
              <DialogTitle>{t.link.reading}</DialogTitle>
              <DialogDescription>{t.quickAdd.waiting}</DialogDescription>
            </DialogHeader>
          )}

          {step.kind === "review" && <ReviewDraft draft={step.draft} place={step.draft.place} onClose={close} />}

          {step.kind === "existing" && (
            <>
              <DialogHeader>
                <DialogTitle>{t.quickAdd.exists}</DialogTitle>
                <DialogDescription>{t.quickAdd.existsHint}</DialogDescription>
              </DialogHeader>
              <PlaceMatchWarning title={t.quickAdd.linkSaved} matches={step.matches} cinemas={step.cinemas} />
              <DialogFooter>
                {step.draft && (
                  <Button variant="outline" className="h-11" onClick={() => review(step.draft)}>
                    {t.quickAdd.addAnyway}
                  </Button>
                )}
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
                <Button className="h-11" onClick={() => read.mutate({ text: step.text })}>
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
