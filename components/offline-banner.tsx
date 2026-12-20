"use client";

import { WifiOff } from "lucide-react";
import { useOnline } from "@/lib/connectivity";
import { useShowingStored } from "@/lib/offline-data";
import { useSnapshot } from "@/lib/snapshot";

const timeFormat = new Intl.DateTimeFormat("vi-VN", { timeStyle: "short" });
const dateTimeFormat = new Intl.DateTimeFormat("vi-VN", { dateStyle: "short", timeStyle: "short" });

function updatedAt(savedAt: string) {
  const at = new Date(savedAt);
  const sameDay = at.toDateString() === new Date().toDateString();
  return (sameDay ? timeFormat : dateTimeFormat).format(at);
}

export function OfflineBanner() {
  const online = useOnline();
  const showingStored = useShowingStored();
  const snapshot = useSnapshot();
  if (online && !showingStored) return null;

  const when = snapshot ? ` · Cập nhật lúc ${updatedAt(snapshot.savedAt)}` : "";
  return (
    <div role="status" className="flex items-center gap-2 border-b bg-muted px-4 py-2 text-sm text-muted-foreground">
      <WifiOff className="size-4 shrink-0" />
      <span>{online ? `Đang cập nhật…${when}` : `Đang offline${when}`}</span>
    </div>
  );
}
