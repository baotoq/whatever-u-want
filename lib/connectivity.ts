import { useSyncExternalStore } from "react";
import { useT } from "@/lib/i18n";

const pingEveryMs = 5_000;

let offline = false;
let pingTimer: ReturnType<typeof setInterval> | undefined;
let started = false;
const listeners = new Set<() => void>();
const reconnectHandlers = new Set<() => void>();

function notify() {
  for (const fn of listeners) fn();
}

function setOffline(next: boolean) {
  if (offline === next) return;
  offline = next;
  if (offline) {
    pingTimer = setInterval(() => void ping(), pingEveryMs);
  } else {
    clearInterval(pingTimer);
    for (const fn of reconnectHandlers) fn();
  }
  notify();
}

async function ping() {
  try {
    const res = await fetch("/api/health", { cache: "no-store", signal: AbortSignal.timeout(pingEveryMs) });
    if (res.ok) setOffline(false);
  } catch {}
}

function start() {
  if (started || typeof window === "undefined") return;
  started = true;
  window.addEventListener("offline", () => setOffline(true));
  window.addEventListener("online", () => void ping());
  if (!navigator.onLine) setOffline(true);
}

export function markNetworkFailure() {
  setOffline(true);
}

export function markReachable() {
  setOffline(false);
}

export function isOffline() {
  return offline;
}

export function onReconnect(fn: () => void) {
  reconnectHandlers.add(fn);
  return () => {
    reconnectHandlers.delete(fn);
  };
}

function subscribe(fn: () => void) {
  start();
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

export function useOnline() {
  return useSyncExternalStore(
    subscribe,
    () => !offline,
    () => true,
  );
}

export function useCanWrite() {
  const online = useOnline();
  const t = useT();
  return { disabled: !online, reason: online ? undefined : t.offline.needsConnection };
}
