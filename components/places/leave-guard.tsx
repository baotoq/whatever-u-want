"use client";

import { useRouter } from "next/navigation";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useT } from "@/lib/i18n";

const leftToast = "left-unsaved";

type LeaveGuardProps = { href: string; isUnsaved: () => boolean; onDiscard: () => void };

/**
 * Asks before a tap leaves a form that is not saved. Buttons that leave the page carry `data-leaves`.
 * A swipe back cannot be stopped, so after one it offers the way back to the form, which has kept its draft.
 */
export function LeaveGuard({ href, isUnsaved, onDiscard }: LeaveGuardProps) {
  const t = useT();
  const router = useRouter();
  const [leaving, setLeaving] = useState<HTMLElement | null>(null);
  const unsaved = useRef(isUnsaved);
  useEffect(() => {
    unsaved.current = isUnsaved;
  });

  const onClick = useEffectEvent((e: MouseEvent) => {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || !(e.target instanceof Element)) return;
    const way = e.target.closest<HTMLElement>("a[href]:not([target=_blank]), [data-leaves]");
    if (!way || !isUnsaved()) return;
    e.preventDefault();
    e.stopPropagation();
    setLeaving(way);
  });

  const offerWayBack = useEffectEvent(() => {
    toast(t.form.leftUnsaved, {
      id: leftToast,
      duration: 10_000,
      action: { label: t.form.reopen, onClick: () => router.push(href) },
    });
  });

  useEffect(() => {
    toast.dismiss(leftToast);
    const click = (e: MouseEvent) => onClick(e);
    // React listens on the document, so the window is the only place to be ahead of it.
    window.addEventListener("click", click, true);
    return () => {
      window.removeEventListener("click", click, true);
      if (unsaved.current()) offerWayBack();
    };
  }, []);

  return (
    <Dialog open={leaving !== null} onOpenChange={(open) => !open && setLeaving(null)}>
      <DialogContent showCloseButton={false}>
        <DialogHeader>
          <DialogTitle>{t.form.leaveTitle}</DialogTitle>
          <DialogDescription>{t.form.leaveHint}</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button
            variant="destructive"
            size="lg"
            onClick={() => {
              setLeaving(null);
              onDiscard();
              leaving?.click();
            }}
          >
            {t.form.leave}
          </Button>
          <Button size="lg" autoFocus onClick={() => setLeaving(null)}>
            {t.form.stay}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
