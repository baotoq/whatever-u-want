import type { QueryClient } from "@tanstack/react-query";
import { useSyncExternalStore } from "react";
import { api, ApiError } from "@/lib/api";
import { photoForm, shrinkPhoto, uploadTimeoutMs, type ShrunkPhoto } from "@/lib/photos";
import { queryKeys } from "@/lib/query-keys";
import { refreshSnapshot } from "@/lib/snapshot";

// Also in internal/photos/photos.go.
export const maxPictures = 20;

export type UploadProblem = "gone" | "tooMany" | "tooBig" | "unreadable" | "full";

type Unsent = ShrunkPhoto & { key: string };

export type Uploads = { unsent: Unsent[]; preparing: number; sending: boolean; failed: boolean };

const none: Uploads = { unsent: [], preparing: 0, sending: false, failed: false };
const places = new Map<string, Uploads>();
const listeners = new Set<() => void>();

const problems: Record<number, UploadProblem> = { 404: "gone", 409: "tooMany", 413: "tooBig", 422: "unreadable", 507: "full" };
const endsAll = new Set<UploadProblem>(["gone", "tooMany", "full"]);

function read(placeId: string) {
  return places.get(placeId) ?? none;
}

function update(placeId: string, change: (now: Uploads) => Partial<Uploads>) {
  const now = read(placeId);
  places.set(placeId, { ...now, ...change(now) });
  for (const fn of listeners) fn();
}

function subscribe(fn: () => void) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function useUploads(placeId: string) {
  return useSyncExternalStore(
    subscribe,
    () => read(placeId),
    () => none,
  );
}

function drop(placeId: string, dropped: Unsent[]) {
  for (const { preview } of dropped) URL.revokeObjectURL(preview);
  update(placeId, ({ unsent }) => ({ unsent: unsent.filter((u) => !dropped.includes(u)) }));
}

export function dropUnsentPictures(placeId: string) {
  drop(placeId, read(placeId).unsent);
  update(placeId, () => ({ failed: false }));
}

export function clearUnsentPictures() {
  for (const { unsent } of places.values()) for (const { preview } of unsent) URL.revokeObjectURL(preview);
  places.clear();
  for (const fn of listeners) fn();
}

export async function refreshPlaces(queryClient: QueryClient) {
  await Promise.all(["places", "place"].map((key) => queryClient.invalidateQueries({ queryKey: [key] })));
  void refreshSnapshot(true);
}

type OnProblem = (problem: UploadProblem) => void;

// Uploads go one at a time and do not depend on the page: they go on after the partner leaves it.
export async function sendUnsentPictures(placeId: string, queryClient: QueryClient, onProblem: OnProblem) {
  if (read(placeId).sending) return;
  update(placeId, () => ({ sending: true, failed: false }));
  for (let next = read(placeId).unsent[0]; next; next = read(placeId).unsent[0]) {
    try {
      await api(`/api/places/${placeId}/pictures`, { method: "POST", body: photoForm(next, next.key), timeoutMs: uploadTimeoutMs });
      await queryClient.invalidateQueries({ queryKey: queryKeys.place(placeId) });
    } catch (e) {
      const problem = e instanceof ApiError ? problems[e.status] : undefined;
      if (!problem) {
        update(placeId, ({ unsent }) => ({ failed: unsent.length > 0 }));
        break;
      }
      onProblem(problem);
      if (endsAll.has(problem)) {
        dropUnsentPictures(placeId);
        break;
      }
    }
    drop(placeId, [next]);
  }
  update(placeId, () => ({ sending: false }));
  await refreshPlaces(queryClient);
}

export async function addPictures(placeId: string, files: File[], queryClient: QueryClient, onProblem: OnProblem) {
  update(placeId, ({ preparing }) => ({ preparing: preparing + files.length, failed: false }));
  let unreadable = false;
  for (const file of files) {
    try {
      const photo = await shrinkPhoto(file);
      update(placeId, ({ unsent }) => ({ unsent: [...unsent, { ...photo, key: crypto.randomUUID() }] }));
      if (!read(placeId).failed) void sendUnsentPictures(placeId, queryClient, onProblem);
    } catch {
      unreadable = true;
    } finally {
      update(placeId, ({ preparing }) => ({ preparing: Math.max(0, preparing - 1) }));
    }
  }
  if (unreadable) onProblem("unreadable");
}
