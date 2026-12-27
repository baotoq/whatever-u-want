"use client";

import { WifiOff } from "lucide-react";
import { useOnline } from "@/lib/connectivity";
import { useT } from "@/lib/i18n";
import { formatDate, type Messages } from "@/lib/messages";
import { useShowingStored } from "@/lib/offline-data";
import { useSnapshot } from "@/lib/snapshot";

function updatedAt(t: Messages, savedAt: string) {
  const at = new Date(savedAt);
  const sameDay = at.toDateString() === new Date().toDateString();
  return formatDate(t, at, sameDay ? { timeStyle: "short" } : { dateStyle: "short", timeStyle: "short" });
}

export function OfflineBanner() {
  const t = useT();
  const online = useOnline();
  const showingStored = useShowingStored();
  const snapshot = useSnapshot();
  if (online && !showingStored) return null;

  const when = snapshot ? ` · ${t.offline.updatedAt(updatedAt(t, snapshot.savedAt))}` : "";
  return (
    <div role="status" className="flex items-center gap-2 border-b bg-muted px-4 py-2 text-sm text-muted-foreground">
      <WifiOff className="size-4 shrink-0" />
      <span>{online ? t.offline.updating : t.offline.offline}{when}</span>
    </div>
  );
}
