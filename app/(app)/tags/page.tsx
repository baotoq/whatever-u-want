"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { Suspense, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { BackButton } from "@/components/back-button";
import { RequiresConnection } from "@/components/requires-connection";
import { TagTasteLine, type TagTaste } from "@/components/tags/tag-taste";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { api, ApiError } from "@/lib/api";
import { useT } from "@/lib/i18n";
import { kindFromParams, kindOptions, withKind, type Kind } from "@/lib/kinds";
import type { Messages } from "@/lib/messages";
import { limits, type TagWithCount } from "@/lib/places";
import { queryKeys } from "@/lib/query-keys";

function errorMessage(t: Messages, e: unknown): string {
  if (e instanceof ApiError && e.code === "validation_failed") {
    if (e.fields.name === "required") return t.tags.nameRequired;
    return e.fields.name === "too_long" ? t.common.maxCharacters(limits.tag) : t.tags.nameInvalid;
  }
  if (e instanceof ApiError && e.status === 404) {
    return t.tags.gone;
  }
  return t.common.somethingWrong;
}

function useInvalidateTags() {
  const queryClient = useQueryClient();
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: queryKeys.tags }),
      queryClient.invalidateQueries({ queryKey: ["places"] }),
      queryClient.invalidateQueries({ queryKey: ["place"] }),
    ]);
}

export default function TagsPage() {
  const t = useT();
  return (
    <Suspense fallback={<p className="text-muted-foreground">{t.common.loading}</p>}>
      <TagsOfKind />
    </Suspense>
  );
}

function TagsOfKind() {
  const kind = kindFromParams(useSearchParams());
  const t = useT(kind);
  return (
    <RequiresConnection title={t.tags.title}>
      <TagsPageOnline kind={kind} />
    </RequiresConnection>
  );
}

function TagsPageOnline({ kind }: { kind: Kind }) {
  const t = useT(kind);
  const tags = useQuery({
    queryKey: queryKeys.tagsOf(kind),
    queryFn: () => api<{ items: TagWithCount[] }>(withKind("/api/tags", kind)),
    select: (data) => data.items,
  });
  const taste = useQuery({
    queryKey: queryKeys.tagTaste,
    queryFn: () => api<{ items: TagTaste[] }>("/api/tags/taste"),
    select: (data) => new Map(data.items.map((item) => [item.tagId, item])),
    staleTime: 0,
    enabled: kindOptions[kind].meals,
  });

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <BackButton href={kindOptions[kind].list} />
        <h1 className="text-xl font-semibold">{t.tags.title}</h1>
      </div>
      <CreateTagForm kind={kind} />
      {tags.isPending ? (
        <p className="text-muted-foreground">{t.common.loading}</p>
      ) : tags.isError ? (
        <p>{t.common.loadFailed}</p>
      ) : (
        <ul className="divide-y overflow-hidden rounded-4xl bg-card shadow-md ring-1 ring-foreground/5">
          {tags.data.map((tag) => (
            <li key={tag.id} className="flex items-center gap-2 py-2 pr-2 pl-4">
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium">{tag.name}</p>
                <p className="text-xs text-muted-foreground">{t.tags.placeCount(tag.placeCount)}</p>
                {kindOptions[kind].meals && <TagTasteLine name={tag.name} taste={taste.data?.get(tag.id)} />}
              </div>
              <RenameDialog kind={kind} tag={tag} />
              <DeleteDialog kind={kind} tag={tag} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function CreateTagForm({ kind }: { kind: Kind }) {
  const t = useT();
  const [name, setName] = useState("");
  const invalidate = useInvalidateTags();
  const create = useMutation({
    mutationFn: (value: string) => api<TagWithCount>("/api/tags", { method: "POST", body: { name: value, kind } }),
    onSuccess: async (tag) => {
      setName("");
      toast.success(t.tags.created(tag.name));
      await invalidate();
    },
    onError: (e) => toast.error(errorMessage(t, e)),
  });

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (name.trim()) create.mutate(name);
  };

  return (
    <form className="flex gap-2" onSubmit={submit}>
      <Input
        value={name}
        maxLength={limits.tag}
        placeholder={t.tags.newTag}
        aria-label={t.tags.newName}
        className="h-11 text-base"
        onChange={(e) => setName(e.target.value)}
      />
      <Button type="submit" className="h-11" disabled={create.isPending || name.trim() === ""}>
        <Plus />
        {t.common.add}
      </Button>
    </form>
  );
}

function RenameDialog({ kind, tag }: { kind: Kind; tag: TagWithCount }) {
  const t = useT(kind);
  const [open, setOpen] = useState(false);
  const [name, setName] = useState(tag.name);
  const [error, setError] = useState<string | null>(null);
  const [mergeTarget, setMergeTarget] = useState<TagWithCount | null>(null);
  const invalidate = useInvalidateTags();

  const rename = useMutation({
    mutationFn: (merge: boolean) =>
      api<TagWithCount>(`/api/tags/${tag.id}`, { method: "PATCH", body: { name, merge } }),
    onSuccess: async (result) => {
      setOpen(false);
      toast.success(result.id === tag.id ? t.tags.renamed(result.name) : t.tags.merged(result.name));
      await invalidate();
    },
    onError: (e) => {
      if (e instanceof ApiError && e.status === 409) {
        setMergeTarget((e.body as { target: TagWithCount }).target);
        return;
      }
      setError(errorMessage(t, e));
    },
  });

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (next) {
          setName(tag.name);
          setError(null);
          setMergeTarget(null);
        }
        setOpen(next);
      }}
    >
      <Button variant="ghost" size="icon" aria-label={t.tags.rename(tag.name)} onClick={() => setOpen(true)}>
        <Pencil />
      </Button>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t.tags.renameTitle}</DialogTitle>
          <DialogDescription>
            {t.tags.renameHint(tag.placeCount, tag.name)}
          </DialogDescription>
        </DialogHeader>
        {mergeTarget ? (
          <p className="rounded-3xl bg-amber-50 p-4 text-sm text-amber-900">
            {t.tags.mergeHint(tag.name, mergeTarget.name, mergeTarget.placeCount)}
          </p>
        ) : (
          <form
            className="space-y-2"
            onSubmit={(e) => {
              e.preventDefault();
              rename.mutate(false);
            }}
          >
            <Input
              value={name}
              autoFocus
              onFocus={(e) => e.target.select()}
              maxLength={limits.tag}
              aria-label={t.tags.renameInput}
              className="h-11 text-base"
              onChange={(e) => {
                setName(e.target.value);
                setError(null);
              }}
            />
            {error && (
              <p role="alert" className="text-sm text-destructive">
                {error}
              </p>
            )}
          </form>
        )}
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline" className="h-11">
              {t.common.cancel}
            </Button>
          </DialogClose>
          {mergeTarget ? (
            <Button className="h-11" disabled={rename.isPending} onClick={() => rename.mutate(true)}>
              {t.tags.merge}
            </Button>
          ) : (
            <Button className="h-11" disabled={rename.isPending || name.trim() === ""} onClick={() => rename.mutate(false)}>
              {t.common.save}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function DeleteDialog({ kind, tag }: { kind: Kind; tag: TagWithCount }) {
  const t = useT(kind);
  const [open, setOpen] = useState(false);
  const invalidate = useInvalidateTags();
  const remove = useMutation({
    mutationFn: () => api(`/api/tags/${tag.id}`, { method: "DELETE" }),
    onSuccess: async () => {
      setOpen(false);
      toast.success(t.tags.removed(tag.name));
      await invalidate();
    },
    onError: (e) => toast.error(errorMessage(t, e)),
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <Button variant="ghost" size="icon" aria-label={t.tags.remove(tag.name)} onClick={() => setOpen(true)}>
        <Trash2 />
      </Button>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t.tags.removeTitle(tag.name)}</DialogTitle>
          <DialogDescription>
            {t.tags.removeHint(tag.placeCount)}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline" className="h-11">
              {t.common.cancel}
            </Button>
          </DialogClose>
          <Button variant="destructive" className="h-11" disabled={remove.isPending} onClick={() => remove.mutate()}>
            {t.common.remove}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
