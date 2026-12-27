"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Copy, Download } from "lucide-react";
import Link from "next/link";
import { useState, useSyncExternalStore, type ReactNode } from "react";
import { toast } from "sonner";
import { RequiresConnection } from "@/components/requires-connection";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { api } from "@/lib/api";
import { useT } from "@/lib/i18n";
import type { Messages } from "@/lib/messages";
import { queryKeys } from "@/lib/query-keys";
import { copyWhenReady, isApple, useShareKey, type ShareKey } from "@/lib/share-key";
import { currentDay, dayAndMonth, dayOf, timeInVietnam } from "@/lib/today";

const subscribeNothing = () => () => {};

export default function SharePage() {
  const t = useT();
  const apple = useSyncExternalStore(subscribeNothing, isApple, () => true);
  return (
    <RequiresConnection title={t.share.title}>
      <div className="space-y-5">
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="icon" asChild>
            <Link href="/" aria-label={t.common.back}>
              <ArrowLeft />
            </Link>
          </Button>
          <h1 className="text-xl font-semibold">{t.share.title}</h1>
        </div>
        {apple ? <Setup /> : <p>{t.share.appleOnly}</p>}
      </div>
    </RequiresConnection>
  );
}

function Setup() {
  const t = useT();
  const [secret, setSecret] = useState("");
  const queryClient = useQueryClient();
  const key = useShareKey();
  const refresh = () => queryClient.invalidateQueries({ queryKey: queryKeys.shareKey });

  const copy = useMutation({
    mutationFn: async () => {
      const ready = secret
        ? Promise.resolve(secret)
        : api<{ secret: string }>("/api/share-key", { method: "POST" }).then((res) => res.secret);
      const copied = copyWhenReady(ready).then(
        () => true,
        () => false,
      );
      return { secret: await ready, copied: await copied };
    },
    onSuccess: (res) => {
      setSecret(res.secret);
      if (res.copied) toast.success(t.share.keyCopied);
      else toast.error(t.share.copyRefused);
      return refresh();
    },
    onError: () => toast.error(t.share.keyFailed),
  });

  const turnOff = useMutation({
    mutationFn: () => api<void>("/api/share-key", { method: "DELETE" }),
    onSuccess: () => {
      setSecret("");
      toast.success(t.share.turnedOff);
      return refresh();
    },
    onError: () => toast.error(t.share.turnOffFailed),
  });

  const on = key.data && !secret;
  return (
    <>
      <p className="text-muted-foreground">
        {t.share.intro}
      </p>
      {key.data && (
        <div className="flex items-center gap-3 rounded-3xl bg-muted p-4 text-sm">
          <p className="flex-1">{status(t, key.data)}</p>
          <Button variant="outline" className="h-10" disabled={turnOff.isPending} onClick={() => turnOff.mutate()}>
            {t.share.turnOff}
          </Button>
        </div>
      )}
      <ol className="space-y-5">
        <Step number={1} title={t.share.copyKey}>
          <Button className="h-11 w-full" disabled={copy.isPending || key.isPending} onClick={() => copy.mutate()}>
            <Copy />
            {on ? t.share.copyNewKey : t.share.copyKey}
          </Button>
          {secret && (
            <Input readOnly aria-label={t.share.key} value={secret} className="h-11" onFocus={(e) => e.target.select()} />
          )}
          <p>
            {t.share.keyHint}
            {on && ` ${t.share.newKeyHint}`}
          </p>
        </Step>
        <Step number={2} title={t.share.install}>
          <Button variant="outline" className="h-11 w-full text-foreground" asChild>
            <a href="/luu-quan.shortcut">
              <Download />
              {t.share.openShortcut}
            </a>
          </Button>
          <p>
            {t.share.installHint}
          </p>
        </Step>
        <Step number={3} title={t.share.pasteKey}>
          <p>
            {t.share.pasteKeyHint}
          </p>
        </Step>
      </ol>
    </>
  );
}

function Step({ number, title: name, children }: { number: number; title: string; children: ReactNode }) {
  return (
    <li className="flex gap-3">
      <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-medium text-primary-foreground">
        {number}
      </span>
      <div className="min-w-0 flex-1 space-y-2 text-sm text-muted-foreground">
        <h2 className="pt-0.5 text-base font-medium text-foreground">{name}</h2>
        {children}
      </div>
    </li>
  );
}

function status(t: Messages, { createdAt, lastUsedAt }: ShareKey) {
  const since = dayAndMonth(dayOf(createdAt));
  if (!lastUsedAt) return t.share.neverUsed(since);
  const day = dayOf(lastUsedAt);
  return day === currentDay()
    ? t.share.usedToday(since, timeInVietnam(t, lastUsedAt))
    : t.share.usedOn(since, dayAndMonth(day));
}
