import { useSyncExternalStore } from "react";
import { api, ApiError, type Partner } from "@/lib/api";
import type { Pick, Place, TagWithCount } from "@/lib/places";
import type { Today } from "@/lib/today";

export type Snapshot = {
  savedAt: string;
  partner: Partner;
  sessionExpiresAt: string;
  places: Place[];
  tags: TagWithCount[];
  todayPick: Pick | null;
  today?: Today;
};

const snapshotKey = "wuw.snapshot";
const signOutKey = "wuw.signout-pending";
const refreshEveryMs = 60_000;

let cached: Snapshot | null | undefined;
let lastRefresh = 0;
const listeners = new Set<() => void>();

function notify() {
  for (const fn of listeners) fn();
}

function storage() {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null;
  }
}

export function readSnapshot(): Snapshot | null {
  if (cached !== undefined) {
    if (cached && !(Date.parse(cached.sessionExpiresAt) > Date.now())) {
      storage()?.removeItem(snapshotKey);
      cached = null;
    }
    return cached;
  }
  const raw = storage()?.getItem(snapshotKey);
  let parsed: Snapshot | null = null;
  try {
    parsed = raw ? (JSON.parse(raw) as Snapshot) : null;
  } catch {
    parsed = null;
  }
  if (parsed && !(Date.parse(parsed.sessionExpiresAt) > Date.now())) {
    storage()?.removeItem(snapshotKey);
    parsed = null;
  }
  cached = parsed;
  return parsed;
}

function saveSnapshot(snapshot: Snapshot) {
  try {
    storage()?.setItem(snapshotKey, JSON.stringify(snapshot));
  } catch {}
  cached = snapshot;
  notify();
}

export function clearSnapshot() {
  storage()?.removeItem(snapshotKey);
  cached = null;
  lastRefresh = 0;
  notify();
}

export async function refreshSnapshot(force = false) {
  if (!force && Date.now() - lastRefresh < refreshEveryMs) return;
  lastRefresh = Date.now();
  try {
    const snapshot = await api<Snapshot>("/api/offline/snapshot");
    if (Array.isArray(snapshot?.places) && typeof snapshot.sessionExpiresAt === "string") saveSnapshot(snapshot);
    else lastRefresh = 0;
  } catch {
    lastRefresh = 0;
  }
}

function subscribe(fn: () => void) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

export function useSnapshot() {
  return useSyncExternalStore(subscribe, readSnapshot, () => null);
}

export function signOutPending() {
  return storage()?.getItem(signOutKey) === "1";
}

export function setSignOutPending(pending: boolean) {
  if (pending) storage()?.setItem(signOutKey, "1");
  else storage()?.removeItem(signOutKey);
}

export async function sendPendingSignOut() {
  if (!signOutPending()) return;
  try {
    await api("/api/auth/signout", { method: "POST" });
    setSignOutPending(false);
  } catch (e) {
    if (e instanceof ApiError && e.status === 401) setSignOutPending(false);
  }
}
