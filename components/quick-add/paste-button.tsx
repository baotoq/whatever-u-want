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
import { lookupFailure, type LinkMatch } from "@/lib/maps-lookup";
import { limits, type Place } from "@/lib/places";
import { queryKeys } from "@/lib/query-keys";
import { hasUsableLink, quickAdd, quickAddMessages, readClipboard } from "@/lib/quick-add";
import { refreshSnapshot } from "@/lib/snapshot";

type Step =
  | { kind: "closed" }
  | { kind: "asking" }
  | { kind: "saving" }
  | { kind: "saved"; place: Place; guessedName: boolean }
  | { kind: "existing"; matches: LinkMatch[]; text: string }
  | { kind: "failed"; message: string; text: string };

export function PasteButton() {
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
        setStep({ kind: "failed", message: quickAddMessages[res.reason ?? "unreachable"], text });
      }
    },
    onError: (e, { text }) => setStep({ kind: "failed", message: lookupFailure(e), text }),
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
        Dán link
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
                <DialogTitle>Dán link vào đây</DialogTitle>
                <DialogDescription>Link TikTok hoặc Google Maps đều được.</DialogDescription>
              </DialogHeader>
              <Textarea
                aria-label="Link"
                autoFocus
                rows={3}
                className="text-base"
                value={typed}
                onChange={(e) => setTyped(e.target.value)}
              />
              <ShareHint />
              <DialogFooter>
                <Button type="submit" className="h-11" disabled={!typed.trim()}>
                  Lưu quán
                </Button>
              </DialogFooter>
            </form>
          )}

          {step.kind === "saving" && (
            <DialogHeader>
              <DialogTitle>Đang đọc link…</DialogTitle>
              <DialogDescription>Chờ xíu nha, vài giây thôi.</DialogDescription>
            </DialogHeader>
          )}

          {step.kind === "saved" && (
            <Saved key={step.place.id} place={step.place} guessedName={step.guessedName} onDone={close} onChanged={refresh} />
          )}

          {step.kind === "existing" && (
            <>
              <DialogHeader>
                <DialogTitle>Có rồi nè</DialogTitle>
                <DialogDescription>Chưa lưu thêm gì hết.</DialogDescription>
              </DialogHeader>
              <PlaceMatchWarning title="Link này lưu rồi" matches={step.matches} />
              <DialogFooter>
                <Button variant="outline" className="h-11" onClick={() => add.mutate({ text: step.text, force: true })}>
                  Vẫn lưu
                </Button>
                <Button className="h-11" onClick={close}>
                  Thôi
                </Button>
              </DialogFooter>
            </>
          )}

          {step.kind === "failed" && (
            <>
              <DialogHeader>
                <DialogTitle>Chưa lưu được</DialogTitle>
                <DialogDescription>{step.message}</DialogDescription>
              </DialogHeader>
              <DialogFooter>
                <Button variant="outline" className="h-11" asChild>
                  <Link href="/places/new">Thêm bằng tay</Link>
                </Button>
                <Button className="h-11" onClick={() => add.mutate({ text: step.text })}>
                  Thử lại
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
    onError: () => toast.error("Chưa đổi được tên, thử lại nhé."),
  });

  const undo = useMutation({
    mutationFn: () => api<void>(path, { method: "DELETE" }),
    onSuccess: async () => {
      onDone();
      toast.success("Đã bỏ quán vừa lưu");
      await onChanged();
    },
    onError: () => toast.error("Không bỏ được, thử lại sau."),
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
        <DialogTitle>Đã lưu ✅</DialogTitle>
        <DialogDescription>
          {guessedName ? "Video không nói rõ tên quán, biết thì sửa luôn nhé." : "Đúng rồi thì khỏi làm gì nữa."}
        </DialogDescription>
      </DialogHeader>
      <div className="flex gap-3">
        <PlacePicture picture={place.picture} className="h-28 w-20" />
        <div className="min-w-0 flex-1 space-y-2">
          <Label htmlFor="quick-name">Tên quán</Label>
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
          Hoàn tác
        </Button>
        <Button type="submit" className="h-11" disabled={busy}>
          Xong
        </Button>
      </DialogFooter>
    </form>
  );
}
