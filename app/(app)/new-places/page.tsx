"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Play, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { PasteButton } from "@/components/quick-add/paste-button";
import { RequiresConnection } from "@/components/requires-connection";
import { CreatorEmbed } from "@/components/reviewers/creator-embed";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { api, ApiError } from "@/lib/api";
import { useT } from "@/lib/i18n";
import { queryKeys } from "@/lib/query-keys";
import { addProblem, suggestedReviewers, useReviewers, type Reviewer, type Reviewers } from "@/lib/reviewers";

const panel = "rounded-4xl bg-card shadow-md ring-1 ring-foreground/5";

export default function NewPlacesPage() {
  const t = useT();
  return (
    <RequiresConnection title={t.reviewers.title}>
      <NewPlaces />
    </RequiresConnection>
  );
}

function NewPlaces() {
  const t = useT();
  const reviewers = useReviewers();
  const [chosen, setChosen] = useState<string | null>(null);
  const items = reviewers.data?.items ?? [];
  const thisWeek = reviewers.data?.thisWeek;
  const current = items.find((r) => r.id === chosen) ?? items.find((r) => r.id === thisWeek);

  return (
    <div className="space-y-4 pb-20">
      <div className="flex items-center gap-2">
        <Button variant="ghost" size="icon" asChild>
          <Link href="/" aria-label={t.common.back}>
            <ArrowLeft />
          </Link>
        </Button>
        <h1 className="text-xl font-semibold">{t.reviewers.title}</h1>
      </div>

      {reviewers.isPending ? (
        <p className="text-muted-foreground">{t.common.loading}</p>
      ) : reviewers.data === undefined ? (
        <p>{t.common.loadFailed}</p>
      ) : (
        <>
          {current && (
            <section aria-label={t.reviewers.newVideos} className={`${panel} space-y-3 p-5`}>
              <div className="space-y-1">
                <h2 className="truncate text-lg font-semibold">@{current.handle}</h2>
                <p className="text-sm text-muted-foreground">
                  {t.reviewers.saveHint}
                </p>
              </div>
              <CreatorEmbed key={current.handle} handle={current.handle} />
            </section>
          )}
          <ReviewerList items={items} thisWeek={thisWeek} current={current} onChoose={setChosen} />
        </>
      )}

      {current && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2">
          <PasteButton />
        </div>
      )}
    </div>
  );
}

type ListProps = {
  items: Reviewer[];
  thisWeek: string | null | undefined;
  current: Reviewer | undefined;
  onChoose: (id: string) => void;
};

function ReviewerList({ items, thisWeek, current, onChoose }: ListProps) {
  const t = useT();
  const [text, setText] = useState("");
  const queryClient = useQueryClient();

  const add = useMutation({
    mutationFn: (value: string) => api<Reviewers>("/api/reviewers", { method: "POST", body: { text: value } }),
    onSuccess: (data, value) => {
      if (value === text) setText("");
      queryClient.setQueryData(queryKeys.reviewers, data);
    },
    onError: (e) => {
      toast.error(addProblem(t, e));
      void queryClient.invalidateQueries({ queryKey: queryKeys.reviewers });
    },
  });

  const remove = useMutation({
    mutationFn: (r: Reviewer) => api<void>(`/api/reviewers/${r.id}`, { method: "DELETE" }),
    onSuccess: (_, r) => {
      toast.success(t.reviewers.removed(r.handle), {
        action: { label: t.common.undo, onClick: () => add.mutate(`@${r.handle}`) },
      });
    },
    onError: (e) => {
      if (!(e instanceof ApiError && e.status === 404)) toast.error(t.reviewers.removeFailed);
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: queryKeys.reviewers }),
  });

  const busy = add.isPending || remove.isPending;
  const suggestions = suggestedReviewers.filter((handle) => !items.some((r) => r.handle === handle));

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (text.trim()) add.mutate(text);
  };

  return (
    <section aria-labelledby="reviewers-title" className="space-y-3">
      <div>
        <h2 id="reviewers-title" className="font-semibold">
          {t.reviewers.following}
        </h2>
        <p className="text-sm text-muted-foreground">{t.reviewers.followingHint}</p>
      </div>
      {items.length > 0 && (
        <ul aria-label={t.reviewers.list} className={`${panel} divide-y overflow-hidden`}>
          {items.map((r) => (
            <li key={r.id} className="flex items-center gap-2 py-2 pr-2 pl-4">
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium">@{r.handle}</p>
                <p className="text-xs text-muted-foreground">
                  {r.id === thisWeek ? `${t.reviewers.thisWeek} · ` : ""}
                  {t.common.addedBy(r.addedBy)}
                </p>
              </div>
              {r.id !== current?.id && (
                <Button
                  variant="outline"
                  className="h-10"
                  aria-label={t.reviewers.showHandle(r.handle)}
                  onClick={() => {
                    onChoose(r.id);
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                >
                  <Play />
                  {t.reviewers.show}
                </Button>
              )}
              <Button variant="ghost" size="icon" aria-label={t.reviewers.removeHandle(r.handle)} disabled={busy} onClick={() => remove.mutate(r)}>
                <Trash2 />
              </Button>
            </li>
          ))}
        </ul>
      )}
      <form className="flex gap-2" onSubmit={submit}>
        <Input
          value={text}
          placeholder={t.reviewers.placeholder}
          aria-label={t.reviewers.input}
          autoCapitalize="none"
          autoCorrect="off"
          className="h-11 text-base"
          onChange={(e) => setText(e.target.value)}
        />
        <Button type="submit" className="h-11" disabled={busy || text.trim() === ""}>
          <Plus />
          {t.common.add}
        </Button>
      </form>
      {suggestions.length > 0 && (
        <div className="space-y-2">
          <p className="text-sm text-muted-foreground">{t.reviewers.suggestionsHint}</p>
          <ul aria-label={t.reviewers.suggestions} className={`${panel} divide-y overflow-hidden`}>
            {suggestions.map((handle) => (
              <li key={handle} className="flex items-center gap-2 py-2 pr-2 pl-4">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">@{handle}</p>
                  <p className="text-xs text-muted-foreground">{t.reviewers.about[handle]}</p>
                </div>
                <Button
                  variant="outline"
                  className="h-10"
                  aria-label={t.reviewers.addHandle(handle)}
                  disabled={busy}
                  onClick={() => add.mutate(`@${handle}`)}
                >
                  <Plus />
                  {t.common.add}
                </Button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
