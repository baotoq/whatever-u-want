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
import { queryKeys } from "@/lib/query-keys";
import { addProblem, suggestedReviewers, useReviewers, type Reviewer, type Reviewers } from "@/lib/reviewers";

const title = "Quán mới tuần này";
const panel = "rounded-4xl bg-card shadow-md ring-1 ring-foreground/5";

export default function NewPlacesPage() {
  return (
    <RequiresConnection title={title}>
      <NewPlaces />
    </RequiresConnection>
  );
}

function NewPlaces() {
  const reviewers = useReviewers();
  const [chosen, setChosen] = useState<string | null>(null);
  const items = reviewers.data?.items ?? [];
  const thisWeek = reviewers.data?.thisWeek;
  const current = items.find((r) => r.id === chosen) ?? items.find((r) => r.id === thisWeek);

  return (
    <div className="space-y-4 pb-20">
      <div className="flex items-center gap-2">
        <Button variant="ghost" size="icon" asChild>
          <Link href="/" aria-label="Quay lại">
            <ArrowLeft />
          </Link>
        </Button>
        <h1 className="text-xl font-semibold">{title}</h1>
      </div>

      {reviewers.isPending ? (
        <p className="text-muted-foreground">Đang tải...</p>
      ) : reviewers.data === undefined ? (
        <p>Không tải được, thử lại sau.</p>
      ) : (
        <>
          {current && (
            <section aria-label="Video mới" className={`${panel} space-y-3 p-5`}>
              <div className="space-y-1">
                <h2 className="truncate text-lg font-semibold">@{current.handle}</h2>
                <p className="text-sm text-muted-foreground">
                  Thấy quán nào hay thì chép link video, rồi bấm Dán link để lưu.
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
  const [text, setText] = useState("");
  const queryClient = useQueryClient();

  const add = useMutation({
    mutationFn: (value: string) => api<Reviewers>("/api/reviewers", { method: "POST", body: { text: value } }),
    onSuccess: (data, value) => {
      if (value === text) setText("");
      queryClient.setQueryData(queryKeys.reviewers, data);
    },
    onError: (e) => {
      toast.error(addProblem(e));
      void queryClient.invalidateQueries({ queryKey: queryKeys.reviewers });
    },
  });

  const remove = useMutation({
    mutationFn: (r: Reviewer) => api<void>(`/api/reviewers/${r.id}`, { method: "DELETE" }),
    onSuccess: (_, r) => {
      toast.success(`Đã bỏ @${r.handle}`, {
        action: { label: "Hoàn tác", onClick: () => add.mutate(`@${r.handle}`) },
      });
    },
    onError: (e) => {
      if (!(e instanceof ApiError && e.status === 404)) toast.error("Không bỏ được, thử lại sau.");
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: queryKeys.reviewers }),
  });

  const busy = add.isPending || remove.isPending;
  const suggestions = suggestedReviewers.filter((s) => !items.some((r) => r.handle === s.handle));

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (text.trim()) add.mutate(text);
  };

  return (
    <section aria-labelledby="reviewers-title" className="space-y-3">
      <div>
        <h2 id="reviewers-title" className="font-semibold">
          Reviewer đang theo dõi
        </h2>
        <p className="text-sm text-muted-foreground">Mỗi tuần tới lượt một người, hai máy thấy giống nhau.</p>
      </div>
      {items.length > 0 && (
        <ul aria-label="Reviewer" className={`${panel} divide-y overflow-hidden`}>
          {items.map((r) => (
            <li key={r.id} className="flex items-center gap-2 py-2 pr-2 pl-4">
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium">@{r.handle}</p>
                <p className="text-xs text-muted-foreground">
                  {r.id === thisWeek ? "Tuần này · " : ""}
                  {r.addedBy} thêm
                </p>
              </div>
              {r.id !== current?.id && (
                <Button
                  variant="outline"
                  className="h-10"
                  aria-label={`Xem @${r.handle}`}
                  onClick={() => {
                    onChoose(r.id);
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                >
                  <Play />
                  Xem
                </Button>
              )}
              <Button variant="ghost" size="icon" aria-label={`Bỏ @${r.handle}`} disabled={busy} onClick={() => remove.mutate(r)}>
                <Trash2 />
              </Button>
            </li>
          ))}
        </ul>
      )}
      <form className="flex gap-2" onSubmit={submit}>
        <Input
          value={text}
          placeholder="@tenkenh hoặc link TikTok"
          aria-label="Reviewer mới"
          autoCapitalize="none"
          autoCorrect="off"
          className="h-11 text-base"
          onChange={(e) => setText(e.target.value)}
        />
        <Button type="submit" className="h-11" disabled={busy || text.trim() === ""}>
          <Plus />
          Thêm
        </Button>
      </form>
      {suggestions.length > 0 && (
        <div className="space-y-2">
          <p className="text-sm text-muted-foreground">Chưa biết theo ai? Thử mấy người này:</p>
          <ul aria-label="Gợi ý reviewer" className={`${panel} divide-y overflow-hidden`}>
            {suggestions.map((s) => (
              <li key={s.handle} className="flex items-center gap-2 py-2 pr-2 pl-4">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">@{s.handle}</p>
                  <p className="text-xs text-muted-foreground">{s.about}</p>
                </div>
                <Button
                  variant="outline"
                  className="h-10"
                  aria-label={`Thêm @${s.handle}`}
                  disabled={busy}
                  onClick={() => add.mutate(`@${s.handle}`)}
                >
                  <Plus />
                  Thêm
                </Button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
